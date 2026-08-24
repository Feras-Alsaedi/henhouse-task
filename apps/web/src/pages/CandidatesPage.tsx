import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { TableSkeleton } from "../components/TableSkeleton";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { api } from "../lib/api";
import { errorMessage } from "../lib/toast";
import { useToast } from "../components/ToastProvider";

export function CandidatesPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: ["candidates", { page, search: debouncedSearch }],
    queryFn: () =>
      api.listCandidates({ page, pageSize: 10, search: debouncedSearch }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteCandidate(id),
    onSuccess: async () => {
      setDeleteId(null);
      toast.success("Candidate deleted");
      await queryClient.invalidateQueries({ queryKey: ["candidates"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: unknown) => {
      toast.error(errorMessage(err, "Could not delete candidate"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            People
          </p>
          <h1 className="mt-1 font-display text-4xl text-ink">Candidates</h1>
        </div>
        <Link
          to="/candidates/new"
          className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-mist hover:bg-ink-soft"
        >
          Add candidate
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search name, email, location, phone…"
          className="w-full max-w-md rounded-xl border border-line bg-paper px-4 py-2.5 text-sm outline-none ring-teal/30 focus:ring-2"
        />
      </div>

      {query.isLoading ? <TableSkeleton /> : null}
      {query.isError ? (
        <ErrorState
          message={
            query.error instanceof Error
              ? query.error.message
              : "Failed to load candidates"
          }
          onRetry={() => void query.refetch()}
        />
      ) : null}

      {query.data && query.data.data.length === 0 ? (
        <EmptyState
          title="No candidates found"
          description="Try a different search, or add your first candidate."
          action={
            <Link
              to="/candidates/new"
              className="rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-white"
            >
              Add candidate
            </Link>
          }
        />
      ) : null}

      {query.data && query.data.data.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-line bg-paper shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist/70 text-xs uppercase tracking-wider text-slate">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {query.data.data.map((c) => (
                  <tr key={c.id} className="border-t border-line/80">
                    <td className="px-4 py-3">
                      <Link
                        to={`/candidates/${c.id}`}
                        className="font-medium text-teal-deep hover:underline"
                      >
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate">{c.email}</td>
                    <td className="px-4 py-3 text-slate">{c.location ?? "—"}</td>
                    <td className="px-4 py-3 text-slate">{c.phone ?? "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link
                          to={`/candidates/${c.id}/edit`}
                          className="text-xs font-semibold text-ink hover:underline"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteId(c.id)}
                          className="text-xs font-semibold text-coral hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={query.data.meta.page}
            totalPages={query.data.meta.totalPages}
            total={query.data.meta.total}
            onChange={setPage}
          />
        </>
      ) : null}

      <ConfirmDialog
        open={deleteId !== null}
        title="Soft-delete this candidate?"
        description="They will disappear from lists and search. Applications remain linked in the database."
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
      />

    </div>
  );
}

function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between text-sm text-slate">
      <span>
        {total} total · page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
