export default function OverlayStatus({
  icon,
  message,
  description,
}) {
  return (
    <div className="flex min-h-[100px] flex-col items-center justify-center gap-1 text-center">
      <span
        className="text-2xl"
        aria-hidden="true"
      >
        {icon}
      </span>

      <p className="text-xs font-medium text-[var(--widget-heading)]">
        {message}
      </p>

      {description && (
        <p className="text-[10px] text-[var(--widget-muted)]">
          {description}
        </p>
      )}
    </div>
  );
}