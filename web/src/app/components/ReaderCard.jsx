import ProgressBar from "./ProgressBar";

export default function ReaderCard({ reader }) {
  const isPage = reader.progressType === "page";

  const current = isPage
    ? reader.currentPage
    : reader.currentChapter;

  const total = isPage
    ? reader.totalPages
    : reader.totalChapters;

  const progressLabel = isPage ? "Page" : "Chapter";

  return (
    <div className="flex gap-3 rounded-xl bg-[#faf6ef] p-4 shadow-sm">
      {/* Book cover placeholder */}
      <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md bg-[#e8ded0]">
        <span className="text-2xl">📖</span>
      </div>

      {/* Reading information */}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#967459]">
          @{reader.username}
        </p>

        <h2 className="break-words font-semibold text-[#49392f]">
          {reader.bookTitle}
        </h2>

        <p className="mt-1 text-sm text-[#826c59]">
          {progressLabel} {current ?? "—"}
          {total ? ` of ${total}` : ""}
        </p>

        <ProgressBar current={current} total={total} />
      </div>
    </div>
  );
}