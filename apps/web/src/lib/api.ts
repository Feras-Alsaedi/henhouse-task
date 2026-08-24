import type {
  Application,
  ApplicationCreate,
  ApplicationUpdate,
  Candidate,
  CandidateCreate,
  CandidateUpdate,
  DashboardResponse,
} from "@candidate-tracker/shared";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  readonly status: number;
  readonly details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });

  const text = await res.text();
  const data: unknown = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

export type Paginated<T> = {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type CandidateListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
};

export type ApplicationListParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  applied_from?: string;
  applied_to?: string;
};

function toQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      qs.set(key, String(value));
    }
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const api = {
  getDashboard: () => request<DashboardResponse>("/api/dashboard"),

  listCandidates: (params: CandidateListParams) =>
    request<Paginated<Candidate>>(
      `/api/candidates${toQuery(params)}`,
    ),

  getCandidate: (id: string) =>
    request<Candidate>(`/api/candidates/${id}`),

  createCandidate: (body: CandidateCreate) =>
    request<Candidate>("/api/candidates", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCandidate: (id: string, body: CandidateUpdate) =>
    request<Candidate>(`/api/candidates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteCandidate: (id: string) =>
    request<{ success: true }>(`/api/candidates/${id}`, {
      method: "DELETE",
    }),

  listCandidateApplications: (id: string) =>
    request<{ data: Application[] }>(`/api/candidates/${id}/applications`),

  listApplications: (params: ApplicationListParams) =>
    request<Paginated<Application>>(
      `/api/applications${toQuery(params)}`,
    ),

  getApplication: (id: string) =>
    request<Application>(`/api/applications/${id}`),

  createApplication: (body: ApplicationCreate) =>
    request<Application>("/api/applications", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateApplication: (id: string, body: ApplicationUpdate) =>
    request<Application>(`/api/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  deleteApplication: (id: string) =>
    request<{ success: true }>(`/api/applications/${id}`, {
      method: "DELETE",
    }),
};
