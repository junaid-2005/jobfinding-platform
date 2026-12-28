import { z } from "zod";

export const uuid = z.string().uuid("must be a valid id");
export const numericId = z.coerce.number().int().positive("must be a positive number");

export const jobListQuery = z.object({
  page: z.coerce.number().int().min(0).max(10000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(9),
  search: z.string().trim().max(100).optional(),
  type: z.string().trim().max(30).optional(),
  location: z.string().trim().max(100).optional(),
});

export const jobBody = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  company: z.string().trim().min(1, "Company is required.").max(120),
  location: z.string().trim().max(120).default(""),
  description: z.string().trim().max(10000).default(""),
  type: z.string().trim().min(1).max(30).default("Full Time"),
});

export const STATUSES = ["Pending", "Reviewed", "Accepted", "Rejected"];

export const statusBody = z.object({
  status: z.enum(STATUSES, { message: `status must be one of: ${STATUSES.join(", ")}` }),
  admin_note: z.string().trim().max(2000).default(""),
});

export const applyBody = z.object({
  job_id: uuid,
  name: z.string().trim().min(1, "Name is required.").max(100),
  resume_path: z.string().max(200),
  message: z.string().trim().max(5000).default(""),
});

export const adminCheckBody = z.object({ adminSecret: z.string().min(1).max(200) });

export const adminListQuery = z.object({
  page: z.coerce.number().int().min(0).max(10000).default(0),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const coverLetterBody = z.object({
  jobTitle: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(120),
  location: z.string().trim().max(120).optional(),
  jobDescription: z.string().max(5000).optional(),
  userName: z.string().trim().max(100).optional(),
});
