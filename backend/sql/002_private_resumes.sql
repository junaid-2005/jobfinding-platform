-- =====================================================================
-- JobFinding migration 002: PRIVATE RESUMES
-- Run this ONLY AFTER the new backend and frontend are deployed and working.
-- Until then, the old app still reads resumes through public links.
-- =====================================================================

-- Before this: the bucket was public AND a policy let anyone (even logged-out
-- visitors) read and list every applicant's resume.
update storage.buckets
   set public = false,
       file_size_limit = 5242880,                       -- 5 MB
       allowed_mime_types = array['application/pdf']
 where id = 'resumes';

drop policy if exists "resume_read_public" on storage.objects;
drop policy if exists "resume_read_own"    on storage.objects;

create policy "resume_read_own"
  on storage.objects for select
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- Owners read their own file through a signed link made in the browser.
-- Admins read applicants' files through GET /api/applications/:id/resume,
-- which makes a 60-second signed link on the server.
