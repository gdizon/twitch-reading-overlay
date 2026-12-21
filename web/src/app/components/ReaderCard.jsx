
import BookCover from "./BookCover";
import ProgressBar from "./ProgressBar";

import {
  getReaderProgress,
  formatReaderProgress,
} from "../lib/readingProgress";

export default function ReaderCard({ reader }) {
  const progress = getReaderProgress(reader);

  const progressText = formatReaderProgress(progress);

  return (
    <div className="flex items-center gap-3">
      {/* Book cover */}
      <BookCover
        key={reader.coverUrl || "no-cover"}
        coverUrl={reader.coverUrl}
        bookTitle={reader.bookTitle}
      />

      {/* Reading information */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-[var(--widget-muted)]">
          @{reader.username}
        </p>

        <h2 className="truncate text-sm font-semibold text-[var(--widget-title)]">
          {reader.bookTitle}
        </h2>

        {reader.author && (
          <p className="truncate text-[10px] text-[var(--widget-muted)]">
            {reader.author}
          </p>
        )}

        <p className="text-xs text-[var(--widget-heading)]">
          {progressText}
        </p>

        {progress &&
          progress.current != null &&
          progress.total != null && (
            <ProgressBar
              current={progress.current}
              total={progress.total}
            />
          )}
      </div>
    </div>
  );
}
