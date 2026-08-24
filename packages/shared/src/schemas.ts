import { z } from "zod";

export const ApplicationStatusEnum = z.enum([
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
]);

export type ApplicationStatus = z.infer<typeof ApplicationStatusEnum>;

export const APPLICATION_STATUSES = ApplicationStatusEnum.options;

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v));

const optionalUrl = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.string().trim().url("Must be a valid URL").optional(),
);

export const CandidateCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  email: z.string().trim().email("Valid email is required").max(255),
  phone: optionalText,
  location: optionalText,
  linkedin_url: optionalUrl,
  notes: optionalText,
  /** Preferred contact channel for outreach coordination */
  preferred_contact: z
    .enum(["email", "phone", "linkedin"])
    .optional()
    .default("email"),
});

export const CandidateUpdateSchema = CandidateCreateSchema.partial();

export const CandidateSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  linkedin_url: z.string().nullable(),
  notes: z.string().nullable(),
  preferred_contact: z.enum(["email", "phone", "linkedin"]),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  deleted_at: z.string().datetime().nullable(),
});

export type Candidate = z.infer<typeof CandidateSchema>;
export type CandidateCreate = z.infer<typeof CandidateCreateSchema>;
export type CandidateUpdate = z.infer<typeof CandidateUpdateSchema>;

export const ApplicationCreateSchema = z.object({
  candidate_id: z.string().uuid("Candidate is required"),
  job_title: z.string().trim().min(1, "Job title is required").max(200),
  company: z.string().trim().min(1, "Company is required").max(200),
  status: ApplicationStatusEnum.default("applied"),
  applied_at: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "applied_at must be YYYY-MM-DD"),
  salary_expectation: z
    .number()
    .int("Salary must be a whole number")
    .nonnegative("Salary cannot be negative")
    .optional()
    .nullable(),
  source: optionalText,
  notes: optionalText,
  /** Internal priority for recruiter triage */
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
});

export const ApplicationUpdateSchema = ApplicationCreateSchema.partial();

export const ApplicationSchema = z.object({
  id: z.string().uuid(),
  candidate_id: z.string().uuid(),
  job_title: z.string(),
  company: z.string(),
  status: ApplicationStatusEnum,
  applied_at: z.string(),
  salary_expectation: z.number().int().nullable(),
  source: z.string().nullable(),
  notes: z.string().nullable(),
  priority: z.enum(["low", "medium", "high"]),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
  candidate: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      email: z.string().email(),
      location: z.string().nullable().optional(),
    })
    .optional(),
});

export type Application = z.infer<typeof ApplicationSchema>;
export type ApplicationCreate = z.infer<typeof ApplicationCreateSchema>;
export type ApplicationUpdate = z.infer<typeof ApplicationUpdateSchema>;

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional().default(""),
});

export const CandidateListQuerySchema = PaginationQuerySchema;

export const ApplicationListQuerySchema = PaginationQuerySchema.extend({
  status: ApplicationStatusEnum.optional(),
  applied_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  applied_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const PaginatedMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const CandidateListResponseSchema = z.object({
  data: z.array(CandidateSchema),
  meta: PaginatedMetaSchema,
});

export const ApplicationListResponseSchema = z.object({
  data: z.array(ApplicationSchema),
  meta: PaginatedMetaSchema,
});

export const StatusCountSchema = z.object({
  status: ApplicationStatusEnum,
  count: z.number().int(),
});

export const WeeklyCountSchema = z.object({
  week_start: z.string(),
  count: z.number().int(),
});

export const DashboardResponseSchema = z.object({
  total_candidates: z.number().int(),
  total_applications: z.number().int(),
  applications_by_status: z.array(StatusCountSchema),
  hired_this_month: z.number().int(),
  rejection_rate: z.number(),
  latest_applications: z.array(ApplicationSchema),
  applications_per_week: z.array(WeeklyCountSchema),
});

export type DashboardResponse = z.infer<typeof DashboardResponseSchema>;

export const ErrorResponseSchema = z.object({
  error: z.string(),
  details: z.unknown().optional(),
});

export const IdParamsSchema = z.object({
  id: z.string().uuid(),
});
