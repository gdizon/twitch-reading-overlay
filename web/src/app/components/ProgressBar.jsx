export default function ProgressBar({ current, total }) {
  if (current == null || !total || total <= 0) {
    return null;
  }

  const percentage = Math.min(
    100,
    Math.max(0, Math.round((current / total) * 100))
  );

  return (
    <div className="mt-1 flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--widget-track)]">
        <div
          className="h-full rounded-full bg-[var(--widget-progress)] transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <span className="text-[10px] text-[var(--widget-muted)]">
        {percentage}%
      </span>
    </div>
  );
}