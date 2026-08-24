import { APPLICATION_STATUSES } from "@candidate-tracker/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { PriorityDot, StatusBadge } from "../components/StatusBadge";
import { TableSkeleton } from "../components/TableSkeleton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useToast } from "../components/ToastProvider";
import { api } from "../lib/api";
import { errorMessage } from "../lib/toast";

export function ApplicationsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: [
      "applications",
      { page, search: debouncedSearch, status, appliedFrom, appliedTo },
    ],
    queryFn: () =>
      api.listApplications({
        page,
        pageSize: 10,
        search: debouncedSearch,
        status: status || undefined,
        applied_from: appliedFrom || undefined,
        applied_to: appliedTo || undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteApplication(id),
    onSuccess: async () => {
      setDeleteId(null);
      toast.success("Application deleted");
      await queryClient.invalidateQueries({ queryKey: ["applications"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["candidate-applications"] });
    },
    onError: (err: unknown) => {
      toast.error(errorMessage(err, "Could not delete application"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            Pipeline
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Applications</h1>
          <p className="mt-1 max-w-lg text-sm text-slate">
            Search spans job title, company, source, notes — and parent candidate
            name, email, and location — in one server-side join.
          </p>
        </div>
        <Link
          to="/applications/new"
          className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-mist hover:bg-ink-soft"
        >
          Add application
        </Link>
      </div>

      <div className="grid gap-3 rounded-2xl border border-line bg-mist/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search apps + candidates…"
          className="rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none ring-teal/30 focus:ring-2 sm:col-span-2 lg:col-span-2"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-line bg-paper px-3 py-2.5 text-sm"
        >
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            type="date"
            value={appliedFrom}
            onChange={(e) => {
              setAppliedFrom(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-line bg-paper px-2 py-2.5 text-sm"
            aria-label="Applied from"
          />
          <input
            type="date"
            value={appliedTo}
            onChange={(e) => {
              setAppliedTo(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-line bg-paper px-2 py-2.5 text-sm"
            aria-label="Applied to"
          />
        </div>
      </div>

      {query.isLoading ? <TableSkeleton /> : null}
      {query.isError ? (
        <ErrorState
          message={
            query.error instanceof Error
              ? query.error.message
              : "Failed to load applications"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.data && query.data.data.length === 0 ? (
        <EmptyState
          title="No matching applications"
          description="Adjust search or filters, or create a new application."
        />
      ) : null}

      {query.data && query.data.data.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line bg-paper shadow-sm">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-mist/70 text-xs uppercase tracking-wider text-slate">
                <tr>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((app) => (
                  <tr key={app.id} className="border-t border-line/80">
                    <td className="px-4 py-3">
                      <Link
                        to={`/applications/${app.id}`}
                        className="font-medium text-teal-deep hover:underline"
                      >
                        {app.job_title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {app.candidate ? (
                        <Link
                          to={`/candidates/${app.candidate.id}`}
                          className="text-ink hover:underline"
                        >
                          {app.candidate.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate">{app.company}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityDot priority={app.priority} />
                    </td>
                    <td className="px-4 py-3 text-slate">{app.applied_at}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setDeleteId(app.id)}
                        className="text-xs font-semibold text-coral hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm text-slate">
            <span>
              {query.data.meta.total} total · page {query.data.meta.page} of{" "}
              {query.data.meta.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= query.data.meta.totalPages}
                onClick={() => setPage(page + 1)}
                className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this application?"
        description="This permanently removes the application record."
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
      />

    </div>
  );
}
