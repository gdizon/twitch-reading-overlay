
export function getReaderProgress(reader) {
  if (reader.progressType === "page") {
    return {
      type: "page",
      label: "Page",
      current: reader.currentPage ?? null,
      total: reader.totalPages ?? null,
    };
  }

  if (reader.progressType === "chapter") {
    return {
      type: "chapter",
      label: "Chapter",
      current: reader.currentChapter ?? null,
      total: reader.totalChapters ?? null,
    };
  }

  return null;
}

export function formatReaderProgress(progress) {
  if (!progress || progress.current == null) {
    return "Just started reading!";
  }

  if (progress.total == null) {
    return `${progress.label} ${progress.current}`;
  }

  return `${progress.label} ${progress.current} / ${progress.total}`;
}
