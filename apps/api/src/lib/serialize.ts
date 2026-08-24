import type {
  Application,
  ApplicationStatus,
  Candidate,
  PreferredContact,
  Priority,
} from "@prisma/client";

type CandidateRow = Candidate;
type ApplicationRow = Application & {
  candidate?: Pick<Candidate, "id" | "name" | "email" | "location"> | null;
};

export function serializeCandidate(c: CandidateRow) {
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    location: c.location,
    linkedin_url: c.linkedin_url,
    notes: c.notes,
    preferred_contact: c.preferred_contact as PreferredContact,
    created_at: c.created_at.toISOString(),
    updated_at: c.updated_at.toISOString(),
    deleted_at: c.deleted_at ? c.deleted_at.toISOString() : null,
  };
}

export function serializeApplication(a: ApplicationRow) {
  return {
    id: a.id,
    candidate_id: a.candidate_id,
    job_title: a.job_title,
    company: a.company,
    status: a.status as ApplicationStatus,
    applied_at: a.applied_at.toISOString().slice(0, 10),
    salary_expectation: a.salary_expectation,
    source: a.source,
    notes: a.notes,
    priority: a.priority as Priority,
    created_at: a.created_at.toISOString(),
    updated_at: a.updated_at.toISOString(),
    ...(a.candidate
      ? {
          candidate: {
            id: a.candidate.id,
            name: a.candidate.name,
            email: a.candidate.email,
            location: a.candidate.location,
          },
        }
      : {}),
  };
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  total: number,
) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
