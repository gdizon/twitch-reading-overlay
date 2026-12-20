export default function ProgressBar({ current, total }) {
  if (current == null || !total || total <= 0) {
    return null;
  }

  const percentage = Math.min(
    100,
    Math.max(0, Math.round((current / total) * 100))
  );

  return (
    <div className="w-full">
      <div className="mb-1 flex justify-end">
        <span className="text-xs text-stone-500">
          {percentage}%
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-[#859477] transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}