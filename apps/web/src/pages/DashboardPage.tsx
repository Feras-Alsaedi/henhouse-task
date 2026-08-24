import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CardSkeleton } from "../components/TableSkeleton";
import { ErrorState } from "../components/ErrorState";
import { StatusBadge } from "../components/StatusBadge";
import { useChartPalette } from "../hooks/useChartPalette";
import { api } from "../lib/api";

export function DashboardPage() {
  const chart = useChartPalette();
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: api.getDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-6">
        <PageHeader />
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load dashboard"
          }
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const metrics = [
    {
      label: "Total candidates",
      value: data.total_candidates,
      hint: "Active profiles",
    },
    {
      label: "Total applications",
      value: data.total_applications,
      hint: "Across the pipeline",
    },
    {
      label: "Hired this month",
      value: data.hired_this_month,
      hint: "Status → hired",
    },
    {
      label: "Rejection rate",
      value: `${data.rejection_rate}%`,
      hint: "Rejected / all apps",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader />
        <div className="flex gap-2">
          <Link
            to="/candidates"
            className="rounded-xl border border-line bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-mist"
          >
            View candidates
          </Link>
          <Link
            to="/applications"
            className="rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-deep"
          >
            View applications
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-line bg-paper/90 p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate">
              {m.label}
            </p>
            <p className="mt-3 font-display text-4xl text-ink">{m.value}</p>
            <p className="mt-1 text-xs text-slate">{m.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-line bg-paper p-5 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">
              Applications by status
            </h2>
            {isFetching ? (
              <span className="text-xs text-slate">Refreshing…</span>
            ) : null}
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.applications_by_status}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis
                  dataKey="status"
                  tick={{ fill: chart.tick, fontSize: 12 }}
                  tickFormatter={(v: string) =>
                    v.charAt(0).toUpperCase() + v.slice(1)
                  }
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: chart.tick, fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: `1px solid ${chart.tooltipBorder}`,
                    background: chart.tooltipBg,
                    color: chart.tooltipText,
                  }}
                />
                <Bar dataKey="count" fill={chart.bar} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-paper p-5 text-ink shadow-sm lg:col-span-2">
          <h2 className="font-display text-2xl text-ink">Status mix</h2>
          <ul className="mt-5 space-y-3">
            {data.applications_by_status.map((row) => {
              const pct =
                data.total_applications === 0
                  ? 0
                  : Math.round((row.count / data.total_applications) * 100);
              return (
                <li key={row.status}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="capitalize text-ink">{row.status}</span>
                    <span className="text-slate">
                      {row.count} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-teal"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-paper p-5 shadow-sm">
        <h2 className="font-display text-2xl text-ink">Latest applications</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-slate">
                <th className="pb-3 font-semibold">Role</th>
                <th className="pb-3 font-semibold">Candidate</th>
                <th className="pb-3 font-semibold">Company</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Applied</th>
              </tr>
            </thead>
            <tbody>
              {data.latest_applications.map((app) => (
                <tr key={app.id} className="border-b border-line/70">
                  <td className="py-3">
                    <Link
                      to={`/applications/${app.id}`}
                      className="font-medium text-teal-deep hover:underline"
                    >
                      {app.job_title}
                    </Link>
                  </td>
                  <td className="py-3">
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
                  <td className="py-3 text-slate">{app.company}</td>
                  <td className="py-3">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="py-3 text-slate">{app.applied_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function PageHeader() {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
        Overview
      </p>
      <h1 className="mt-1 font-display text-4xl text-ink sm:text-5xl">
        Hiring Analytics
      </h1>
    </div>
  );
}
