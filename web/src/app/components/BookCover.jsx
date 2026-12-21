
"use client";

import { useState } from "react";

export default function BookCover({
  coverUrl,
  bookTitle,
}) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[var(--widget-cover)]">
      {coverUrl && !imageError ? (
        <img
          src={coverUrl}
          alt={`Cover of ${bookTitle}`}
          className="h-full w-full object-contain"
          onError={() => setImageError(true)}
        />
      ) : (
        <span
          className="text-xl"
          aria-hidden="true"
        >
          📖
        </span>
      )}
    </div>
  );
}
