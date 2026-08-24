import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { PriorityDot, StatusBadge } from "../components/StatusBadge";
import { TableSkeleton } from "../components/TableSkeleton";
import { useToast } from "../components/ToastProvider";
import { api } from "../lib/api";
import { errorMessage } from "../lib/toast";

export function CandidateDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const candidateQuery = useQuery({
    queryKey: ["candidate", id],
    queryFn: () => api.getCandidate(id!),
    enabled: Boolean(id),
  });

  const appsQuery = useQuery({
    queryKey: ["candidate-applications", id],
    queryFn: () => api.listCandidateApplications(id!),
    enabled: Boolean(id),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteCandidate(id!),
    onSuccess: async () => {
      toast.success("Candidate deleted");
      await queryClient.invalidateQueries({ queryKey: ["candidates"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void navigate("/candidates");
    },
    onError: (err: unknown) => {
      toast.error(errorMessage(err, "Could not delete candidate"));
    },
  });

  if (candidateQuery.isLoading) return <TableSkeleton rows={6} />;
  if (candidateQuery.isError || !candidateQuery.data) {
    return (
      <ErrorState
        message={
          candidateQuery.error instanceof Error
            ? candidateQuery.error.message
            : "Candidate not found"
        }
        onRetry={() => void candidateQuery.refetch()}
      />
    );
  }

  const c = candidateQuery.data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/candidates" className="text-sm text-teal-deep hover:underline">
            ← Candidates
          </Link>
          <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">{c.name}</h1>
          <p className="mt-1 text-slate">{c.email}</p>
        </div>
        <div className="flex gap-2">
          <Link
            to={`/applications/new?candidateId=${c.id}`}
            className="rounded-xl border border-line px-4 py-2 text-sm font-medium hover:bg-mist"
          >
            Add application
          </Link>
          <Link
            to={`/candidates/${c.id}/edit`}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-mist"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="rounded-xl border border-coral/40 px-4 py-2 text-sm font-semibold text-coral"
          >
            Delete
          </button>
        </div>
      </div>

      <section className="grid gap-4 rounded-2xl border border-line bg-paper p-6 shadow-sm sm:grid-cols-2">
        <Info label="Phone" value={c.phone} />
        <Info label="Location" value={c.location} />
        <Info
          label="LinkedIn"
          value={
            c.linkedin_url ? (
              <a
                href={c.linkedin_url}
                target="_blank"
                rel="noreferrer"
                className="text-teal-deep hover:underline"
              >
                {c.linkedin_url}
              </a>
            ) : null
          }
        />
        <Info label="Preferred contact" value={c.preferred_contact} />
        <div className="sm:col-span-2">
          <Info label="Notes" value={c.notes} />
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink">Applications</h2>
        {appsQuery.isLoading ? <TableSkeleton rows={3} /> : null}
        {appsQuery.isError ? (
          <ErrorState
            message="Failed to load applications"
            onRetry={() => void appsQuery.refetch()}
          />
        ) : null}
        {appsQuery.data && appsQuery.data.data.length === 0 ? (
          <EmptyState
            title="No applications yet"
            description="Create an application for this candidate to start tracking."
          />
        ) : null}
        {appsQuery.data && appsQuery.data.data.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-paper">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist/70 text-xs uppercase tracking-wider text-slate">
                <tr>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Applied</th>
                </tr>
              </thead>
              <tbody>
                {appsQuery.data.data.map((app) => (
                  <tr key={app.id} className="border-t border-line/80">
                    <td className="px-4 py-3">
                      <Link
                        to={`/applications/${app.id}`}
                        className="font-medium text-teal-deep hover:underline"
                      >
                        {app.job_title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate">{app.company}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityDot priority={app.priority} />
                    </td>
                    <td className="px-4 py-3 text-slate">{app.applied_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title="Soft-delete candidate?"
        description="This candidate will be hidden from all lists and searches."
        loading={deleteMutation.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate">
        {label}
      </p>
      <div className="mt-1 text-sm text-ink">{value || "—"}</div>
    </div>
  );
}
