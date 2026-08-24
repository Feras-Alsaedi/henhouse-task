import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { CandidateCreate } from "@candidate-tracker/shared";
import { ErrorState } from "../components/ErrorState";
import { TableSkeleton } from "../components/TableSkeleton";
import { useToast } from "../components/ToastProvider";
import { api } from "../lib/api";
import { errorMessage } from "../lib/toast";

const emptyForm: CandidateCreate = {
  name: "",
  email: "",
  phone: "",
  location: "",
  linkedin_url: "",
  notes: "",
  preferred_contact: "email",
};

export function CandidateFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<CandidateCreate>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const existing = useQuery({
    queryKey: ["candidate", id],
    queryFn: () => api.getCandidate(id!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing.data) {
      setForm({
        name: existing.data.name,
        email: existing.data.email,
        phone: existing.data.phone ?? "",
        location: existing.data.location ?? "",
        linkedin_url: existing.data.linkedin_url ?? "",
        notes: existing.data.notes ?? "",
        preferred_contact: existing.data.preferred_contact,
      });
    }
  }, [existing.data]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit && id) {
        return api.updateCandidate(id, form);
      }
      return api.createCandidate(form);
    },
    onSuccess: async (candidate) => {
      toast.success(isEdit ? "Candidate updated" : "Candidate created");
      await queryClient.invalidateQueries({ queryKey: ["candidates"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      if (isEdit) {
        await queryClient.invalidateQueries({ queryKey: ["candidate", id] });
      }
      void navigate(`/candidates/${candidate.id}`);
    },
    onError: (err: unknown) => {
      const message = errorMessage(err, "Could not save candidate");
      setFormError(message);
      toast.error(message);
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    mutation.mutate();
  }

  if (isEdit && existing.isLoading) return <TableSkeleton rows={4} />;
  if (isEdit && existing.isError) {
    return (
      <ErrorState
        message={
          existing.error instanceof Error
            ? existing.error.message
            : "Failed to load candidate"
        }
        onRetry={() => void existing.refetch()}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/candidates" className="text-sm text-teal-deep hover:underline">
          ← Back to candidates
        </Link>
        <h1 className="mt-2 font-display text-4xl text-ink">
          {isEdit ? "Edit candidate" : "New candidate"}
        </h1>
      </div>

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-2xl border border-line bg-paper p-6 shadow-sm"
      >
        <Field label="Full name" required>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Email" required>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <input
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Location">
            <input
              value={form.location ?? ""}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="LinkedIn URL">
          <input
            value={form.linkedin_url ?? ""}
            onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
            placeholder="https://linkedin.com/in/…"
            className={inputClass}
          />
        </Field>
        <Field label="Preferred contact">
          <select
            value={form.preferred_contact}
            onChange={(e) =>
              setForm({
                ...form,
                preferred_contact: e.target.value as CandidateCreate["preferred_contact"],
              })
            }
            className={inputClass}
          >
            <option value="email">Email</option>
            <option value="phone">Phone</option>
            <option value="linkedin">LinkedIn</option>
          </select>
        </Field>
        <Field label="Notes">
          <textarea
            rows={4}
            value={form.notes ?? ""}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className={inputClass}
          />
        </Field>

        {formError ? <ErrorState message={formError} /> : null}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-deep disabled:opacity-60"
        >
          {mutation.isPending ? "Saving…" : isEdit ? "Save changes" : "Create candidate"}
        </button>
      </form>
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
