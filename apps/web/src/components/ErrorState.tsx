type Props = {
  message: string;
  onRetry?: () => void;
};

export function ErrorState({ message, onRetry }: Props) {
  return (
    <div
      className="rounded-2xl border border-coral/30 bg-coral/10 px-5 py-4 text-coral"
      role="alert"
    >
      <p className="text-sm font-medium">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg bg-coral px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
