import type { ApplicationStatus } from "@candidate-tracker/shared";

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  applied: "bg-slate/10 text-slate",
  screening: "bg-amber/15 text-amber",
  interview: "bg-teal/15 text-teal-deep",
  offer: "bg-teal/25 text-teal-deep",
  hired: "bg-teal text-white",
  rejected: "bg-coral/15 text-coral",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize tracking-wide ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function PriorityDot({
  priority,
}: {
  priority: "low" | "medium" | "high";
}) {
  const color =
    priority === "high"
      ? "bg-coral"
      : priority === "medium"
        ? "bg-amber"
        : "bg-slate/40";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate capitalize">
      <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
      {priority}
    </span>
  );
}
