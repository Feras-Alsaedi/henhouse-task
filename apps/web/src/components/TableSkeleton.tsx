type Props = {
  rows?: number;
};

export function TableSkeleton({ rows = 5 }: Props) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 animate-pulse rounded-xl bg-line/50"
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="h-28 animate-pulse rounded-2xl bg-line/40" aria-busy="true" />
  );
}
