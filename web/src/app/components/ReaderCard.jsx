"use client";

import { useState } from "react";
import ProgressBar from "./ProgressBar";

export default function ReaderCard({ reader }) {
  const [imageError, setImageError] = useState(false);

  const isPage = reader.progressType === "page";

  const current = isPage
    ? reader.currentPage
    : reader.currentChapter;

  const total = isPage
    ? reader.totalPages
    : reader.totalChapters;

  const progressLabel = isPage ? "Page" : "Chapter";

  return (
    <div className="flex items-center gap-3">
      {/* Book cover */}
      <div className="flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[var(--widget-cover)]">
        {reader.coverUrl && !imageError ? (
          <img
            src={reader.coverUrl}
            alt={`Cover of ${reader.bookTitle}`}
            className="h-full w-full object-contain"
            onError={() => setImageError(true)}
          />
        ) : (
          <span className="text-xl">📖</span>
        )}
      </div>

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
            by {reader.author}
          </p>
        )}

        <p className="mt-1 text-xs text-[var(--widget-muted)]">
          {progressLabel} {current ?? "—"}
          {total ? ` of ${total}` : ""}
        </p>

        <ProgressBar current={current} total={total} />
      </div>
    </div>
  );
}