-- =====================================================================
-- JobFinding migration 001  (run FIRST; safe while the old app is live)
-- Supabase -> SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Browser write access removed. Only the backend (service role) writes.
--    Before this:
--    * applications had INSERT with `check: true`  -> anyone with the public
--      anon key could insert fake applications straight into the table.
--    * applications had UPDATE with no column limit -> an applicant could set
--      their own status to "Accepted" from the browser console.
-- ---------------------------------------------------------------------
drop policy if exists "users_can_apply"              on public.applications;
drop policy if exists "users_insert_own_email_only"  on public.applications;
drop policy if exists "users_update_own"             on public.applications;
drop policy if exists "ai_usage_insert"              on public.ai_usage;
drop policy if exists "public_read_jobs"             on public.jobs;  -- duplicate of "Allow public read"

revoke insert, update, delete on public.applications from anon, authenticated;
revoke insert, update, delete on public.ai_usage     from anon, authenticated;
revoke insert, update, delete on public.jobs         from anon, authenticated;
revoke insert, update, delete on public.profiles     from anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. The "Admin can view all profiles" policy queried profiles from inside
--    a profiles policy (infinite-recursion risk). Use a definer function.
-- ---------------------------------------------------------------------
create or replace function public.is_admin_user()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;
revoke all on function public.is_admin_user() from public, anon;
grant execute on function public.is_admin_user() to authenticated, service_role;

drop policy if exists "Admin can view all profiles" on public.profiles;
create policy "Admin can view all profiles"
  on public.profiles for select
  using (public.is_admin_user());

alter function public.handle_new_user() set search_path = public;

-- ---------------------------------------------------------------------
-- 3. ai_usage: make sure ids and timestamps default, because the new
--    atomic function inserts without them.
-- ---------------------------------------------------------------------
alter table public.ai_usage alter column id set default gen_random_uuid();
alter table public.ai_usage alter column created_at set default now();

-- ---------------------------------------------------------------------
-- 4. Atomic AI usage (fixes read-then-write race and the fail-open bug)
--    Rolling 24-hour window. Returns new count, or NULL when at the limit.
-- ---------------------------------------------------------------------
create or replace function public.consume_ai_usage(p_user uuid, p_feature text, p_limit int)
returns int
language plpgsql security definer
set search_path = public
as $$
declare
  v_count int;
begin
  -- one request per user+feature at a time, so parallel calls cannot both pass
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || ':' || p_feature, 0));

  select count(*) into v_count
    from ai_usage
   where user_id = p_user and feature = p_feature
     and created_at > now() - interval '24 hours';

  if v_count >= p_limit then
    return null;
  end if;

  insert into ai_usage (user_id, feature) values (p_user, p_feature);
  return v_count + 1;
end;
$$;

create or replace function public.refund_ai_usage(p_user uuid, p_feature text)
returns void
language sql security definer
set search_path = public
as $$
  delete from ai_usage
   where id = (
     select id from ai_usage
      where user_id = p_user and feature = p_feature
      order by created_at desc
      limit 1
   );
$$;

-- ---------------------------------------------------------------------
-- 5. Aggregates in SQL instead of loading every row into Node
-- ---------------------------------------------------------------------
create or replace function public.job_applicant_counts(p_job_ids text[])
returns table (job_id text, applicants bigint)
language sql stable security definer
set search_path = public
as $$
  select a.job_id, count(*)::bigint
    from applications a
   where a.job_id = any(p_job_ids)
   group by a.job_id
$$;

create or replace function public.admin_analytics()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'totalApplications', (select count(*) from applications),
    'statusData', (
      select jsonb_agg(jsonb_build_object('name', s.name, 'value', coalesce(c.n, 0)) order by s.ord)
        from (values ('Pending', 1), ('Reviewed', 2), ('Accepted', 3), ('Rejected', 4)) as s(name, ord)
        left join (
          select coalesce(status, 'Pending') as st, count(*) as n from applications group by 1
        ) c on c.st = s.name
    ),
    'topJobs', coalesce((
      select jsonb_agg(t)
        from (
          select case when length(job_title) > 20 then left(job_title, 20) || '...' else job_title end as title,
                 count(*) as count
            from applications
           group by job_title
           order by count(*) desc
           limit 8
        ) t
    ), '[]'::jsonb)
  )
$$;

-- ---------------------------------------------------------------------
-- 6. These functions must only be callable by the backend, never from a browser.
--    (get_ai_usage_today let ANYONE read any user's usage count.)
-- ---------------------------------------------------------------------
revoke execute on function public.consume_ai_usage(uuid, text, int)   from public, anon, authenticated;
revoke execute on function public.refund_ai_usage(uuid, text)         from public, anon, authenticated;
revoke execute on function public.job_applicant_counts(text[])        from public, anon, authenticated;
revoke execute on function public.admin_analytics()                   from public, anon, authenticated;
revoke execute on function public.get_ai_usage_today(uuid, text)      from public, anon, authenticated;

grant execute on function public.consume_ai_usage(uuid, text, int)    to service_role;
grant execute on function public.refund_ai_usage(uuid, text)          to service_role;
grant execute on function public.job_applicant_counts(text[])         to service_role;
grant execute on function public.admin_analytics()                    to service_role;
grant execute on function public.get_ai_usage_today(uuid, text)       to service_role;

-- ---------------------------------------------------------------------
-- 7. Indexes. applications only had its primary key, so every dashboard,
--    count and admin list was a full table scan.
-- ---------------------------------------------------------------------
create index if not exists applications_user_idx     on public.applications (user_id);
create index if not exists applications_job_idx      on public.applications (job_id);
create index if not exists applications_created_idx  on public.applications (created_at desc);
create index if not exists applications_status_idx   on public.applications (status);
create index if not exists jobs_status_created_idx   on public.jobs (status, created_at desc);
create index if not exists ai_usage_lookup_idx       on public.ai_usage (user_id, feature, created_at desc);

-- One application per user per job, enforced by the database (the old
-- check-then-insert in code could be raced). If duplicates already exist the
-- index cannot be created; the notice tells you instead of failing the script.
do $$
begin
  create unique index if not exists applications_job_user_unique on public.applications (job_id, user_id);
exception when unique_violation then
  raise notice 'Skipped applications_job_user_unique: duplicate (job_id, user_id) rows exist. Delete the duplicates and re-run.';
end $$;
