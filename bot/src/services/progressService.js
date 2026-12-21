import {
  getReader,
  updateReader,
} from "../readers/readerStore.js";

import {
  errorMessages,
  successMessages,
} from "../utils/chatMessages.js";

function parseWholeNumber(input, minimum = 0) {
  const cleanInput = input.trim();

  if (!/^\d+$/.test(cleanInput)) {
    return null;
  }

  const value = Number(cleanInput);

  if (!Number.isSafeInteger(value) || value < minimum) {
    return null;
  }

  return value;
}

export function updateProgress(
  userId,
  username,
  progressType,
  input
) {
  const reader = getReader(userId);

  if (!reader || reader.status !== "reading") {
    return {
      success: false,
      message: errorMessages.noBook(username),
    };
  }

  if (!["page", "chapter"].includes(progressType)) {
    return {
      success: false,
      message: errorMessages.invalidProgressType(username),
    };
  }

  const current = parseWholeNumber(input);

  if (current === null) {
    return {
      success: false,
      message: errorMessages.invalidProgress(
        username,
        progressType
      ),
    };
  }

  const currentField = progressType === "page"
    ? "currentPage"
    : "currentChapter";

  const totalField = progressType === "page"
    ? "totalPages"
    : "totalChapters";

  const total = reader[totalField];

  if (total != null && current > total) {
    return {
      success: false,
      message: errorMessages.progressExceedsTotal(
        username,
        progressType,
        total
      ),
    };
  }

  const updatedReader = updateReader(userId, {
    progressType,
    [currentField]: current,
  });

  const percentage = calculateProgress(current, total);

  const progressText = total != null
    ? `${current}/${total} (${percentage}%)`
    : `${current}`;

  const progressLabel = progressType === "page"
    ? "Page"
    : "Chapter";

  return {
    success: true,
    message: successMessages.progressUpdated(
      username,
      updatedReader,
      `${progressLabel} ${progressText}`
    ),
    reader: updatedReader,
  };
}

export function calculateProgress(current, total) {
  if (
    !Number.isSafeInteger(current) ||
    !Number.isSafeInteger(total) ||
    current < 0 ||
    total <= 0
  ) {
    return null;
  }

  return Math.min(
    100,
    Math.round((current / total) * 100)
  );
}

export function updateTotal(userId, username, input) {
  const reader = getReader(userId);

  if (!reader || reader.status !== "reading") {
    return {
      success: false,
      message: errorMessages.noBook(username),
    };
  }

  if (!reader.progressType) {
    return {
      success: false,
      message: errorMessages.missingProgressType(username),
    };
  }

  const total = parseWholeNumber(input, 1);

  if (total === null) {
    return {
      success: false,
      message: errorMessages.invalidTotal(username),
    };
  }

  const progressType = reader.progressType;

  const currentField = progressType === "page"
    ? "currentPage"
    : "currentChapter";

  const totalField = progressType === "page"
    ? "totalPages"
    : "totalChapters";

  const current = reader[currentField];

  if (current != null && total < current) {
    return {
      success: false,
      message: errorMessages.totalBelowProgress(
        username,
        progressType,
        current
      ),
    };
  }

  const updatedReader = updateReader(userId, {
    [totalField]: total,
  });

  const percentage = calculateProgress(current, total);

  return {
    success: true,
    message: successMessages.totalUpdated(
      username,
      progressType,
      total,
      percentage
    ),
    reader: updatedReader,
  };
}

export function formatProgress(reader) {
  if (!reader.progressType) {
    return "No reading progress recorded yet.";
  }

  const isPage = reader.progressType === "page";

  const label = isPage ? "Page" : "Chapter";

  const current = isPage
    ? reader.currentPage
    : reader.currentChapter;

  const total = isPage
    ? reader.totalPages
    : reader.totalChapters;

  if (current == null) {
    return "No reading progress recorded yet.";
  }

  if (total == null) {
    return `${label} ${current}.`;
  }

  const percentage = calculateProgress(current, total);

  return `${label} ${current}/${total} (${percentage}%).`;
}