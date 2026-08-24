import {
  APPLICATION_STATUSES,
  type ApplicationCreate,
} from "@candidate-tracker/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorState } from "../components/ErrorState";
import { StatusBadge } from "../components/StatusBadge";
import { TableSkeleton } from "../components/TableSkeleton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useToast } from "../components/ToastProvider";
import { api } from "../lib/api";
import { errorMessage } from "../lib/toast";

type FormState = {
  candidate_id: string;
  job_title: string;
  company: string;
  status: ApplicationCreate["status"];
  applied_at: string;
  salary_expectation: string;
  source: string;
  notes: string;
  priority: NonNullable<ApplicationCreate["priority"]>;
};

const today = () => new Date().toISOString().slice(0, 10);

function emptyForm(candidateId = ""): FormState {
  return {
    candidate_id: candidateId,
    job_title: "",
    company: "",
    status: "applied",
    applied_at: today(),
    salary_expectation: "",
    source: "",
    notes: "",
    priority: "medium",
  };
}

export function ApplicationFormPage({ mode }: { mode: "create" | "edit" }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const preselected = searchParams.get("candidateId") ?? "";
  const [form, setForm] = useState<FormState>(emptyForm(preselected));
  const [formError, setFormError] = useState<string | null>(null);
  const [candidateSearch, setCandidateSearch] = useState("");
  const debouncedCandidateSearch = useDebouncedValue(candidateSearch, 300);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const existing = useQuery({
    queryKey: ["application", id],
    queryFn: () => api.getApplication(id!),
    enabled: mode === "edit" && Boolean(id),
  });

  const candidates = useQuery({
    queryKey: ["candidates-picker", debouncedCandidateSearch],
    queryFn: () =>
      api.listCandidates({
        page: 1,
        pageSize: 20,
        search: debouncedCandidateSearch,
      }),
  });

  useEffect(() => {
    if (existing.data) {
      setForm({
        candidate_id: existing.data.candidate_id,
        job_title: existing.data.job_title,
        company: existing.data.company,
        status: existing.data.status,
        applied_at: existing.data.applied_at,
        salary_expectation:
          existing.data.salary_expectation !== null
            ? String(existing.data.salary_expectation)
            : "",
        source: existing.data.source ?? "",
        notes: existing.data.notes ?? "",
        priority: existing.data.priority,
      });
    }
  }, [existing.data]);

  const selectedCandidateLabel = useMemo(() => {
    if (existing.data?.candidate) {
      return `${existing.data.candidate.name} · ${existing.data.candidate.email}`;
    }
    const match = candidates.data?.data.find((c) => c.id === form.candidate_id);
    return match ? `${match.name} · ${match.email}` : null;
  }, [candidates.data, existing.data, form.candidate_id]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: ApplicationCreate = {
        candidate_id: form.candidate_id,
        job_title: form.job_title,
        company: form.company,
        status: form.status,
        applied_at: form.applied_at,
        salary_expectation: form.salary_expectation
          ? Number(form.salary_expectation)
          : null,
        source: form.source || undefined,
        notes: form.notes || undefined,
        priority: form.priority,
      };
      if (mode === "edit" && id) {
        return api.updateApplication(id, payload);
      }
      return api.createApplication(payload);
    },
    onSuccess: async (app) => {
      toast.success(mode === "edit" ? "Application updated" : "Application created");
      await queryClient.invalidateQueries({ queryKey: ["applications"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({
        queryKey: ["candidate-applications", app.candidate_id],
      });
      if (mode === "edit") {
        await queryClient.invalidateQueries({ queryKey: ["application", id] });
      }
      void navigate(`/applications/${app.id}`);
    },
    onError: (err: unknown) => {
      const message = errorMessage(err, "Could not save application");
      setFormError(message);
      toast.error(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteApplication(id!),
    onSuccess: async () => {
      toast.success("Application deleted");
      await queryClient.invalidateQueries({ queryKey: ["applications"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void navigate("/applications");
    },
    onError: (err: unknown) => {
      toast.error(errorMessage(err, "Could not delete application"));
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!form.candidate_id) {
      setFormError("Please select a candidate");
      return;
    }
    saveMutation.mutate();
  }

  if (mode === "edit" && existing.isLoading) return <TableSkeleton rows={5} />;
  if (mode === "edit" && existing.isError) {
    return (
      <ErrorState
        message={
          existing.error instanceof Error
            ? existing.error.message
            : "Application not found"
        }
        onRetry={() => void existing.refetch()}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/applications"
            className="text-sm text-teal-deep hover:underline"
          >
            ← Applications
          </Link>
          <h1 className="mt-2 font-display text-4xl text-ink">
            {mode === "edit" ? "Application detail" : "New application"}
          </h1>
          {existing.data?.candidate ? (
            <p className="mt-2 text-sm text-slate">
              Parent candidate:{" "}
              <Link
                to={`/candidates/${existing.data.candidate.id}`}
                className="font-semibold text-teal-deep hover:underline"
              >
                {existing.data.candidate.name} ({existing.data.candidate.email})
              </Link>
            </p>
          ) : null}
        </div>
        {mode === "edit" && existing.data ? (
          <div className="flex items-center gap-2">
            <StatusBadge status={existing.data.status} />
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-xl border border-coral/40 px-3 py-1.5 text-xs font-semibold text-coral"
            >
              Delete
            </button>
          </div>
        ) : null}
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-sm"
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate">
            Candidate *
          </span>
          <input
            value={candidateSearch}
            onChange={(e) => setCandidateSearch(e.target.value)}
            placeholder="Search candidates by name or email…"
            className={inputClass}
          />
          <select
            required
            value={form.candidate_id}
            onChange={(e) => setForm({ ...form, candidate_id: e.target.value })}
            className={`${inputClass} mt-2`}
          >
            <option value="">Select a candidate…</option>
            {candidates.data?.data.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.email}
              </option>
            ))}
            {form.candidate_id &&
            !candidates.data?.data.some((c) => c.id === form.candidate_id) &&
            selectedCandidateLabel ? (
              <option value={form.candidate_id}>{selectedCandidateLabel}</option>
            ) : null}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" required>
            <input
              required
              value={form.job_title}
              onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Company" required>
            <input
              required
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as FormState["status"],
                })
              }
              className={inputClass}
            >
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Applied at" required>
            <input
              required
              type="date"
              value={form.applied_at}
              onChange={(e) => setForm({ ...form, applied_at: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Salary expectation">
            <input
              type="number"
              min={0}
              value={form.salary_expectation}
              onChange={(e) =>
                setForm({ ...form, salary_expectation: e.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Source">
            <input
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Priority">
            <select
              value={form.priority}
              onChange={(e) =>
                setForm({
                  ...form,
                  priority: e.target.value as FormState["priority"],
                })
              }
              className={inputClass}
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </Field>
        </div>

        <Field label="Notes">
          <textarea
            rows={4}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={inputClass}
          />
        </Field>

        {formError ? <ErrorState message={formError} /> : null}

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-deep disabled:opacity-60"
        >
          {saveMutation.isPending
            ? "Saving…"
            : mode === "edit"
              ? "Save changes"
              : "Create application"}
        </button>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete application?"
        description="This cannot be undone."
        loading={deleteMutation.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-line bg-mist/30 px-3 py-2.5 text-sm outline-none ring-teal/30 focus:ring-2";
