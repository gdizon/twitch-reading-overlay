import { searchBook } from "./openLibrary.js";
import { formatProgress } from "./progressService.js";

import {
  createReader,
  getReader,
  finishReader,
  removeReader,
  getActiveReaders,
} from "../readers/readerStore.js";

import {
  usageMessage,
  errorMessages,
  successMessages,
} from "../utils/chatMessages.js";

export async function registerBook(userId, username, input) {
  const cleanInput = input.trim();

  if (!cleanInput) {
    return {
      success: false,
      message: usageMessage(username, "reading"),
    };
  }

  const [title, author = ""] = cleanInput
    .split(" - ")
    .map((part) => part.trim());

  if (!title) {
    return {
      success: false,
      message: errorMessages.missingTitle(username),
    };
  }

  const book = await searchBook(title, author);

  if (!book) {
    return {
      success: false,
      message: errorMessages.bookNotFound(username, title),
    };
  }

  const reader = createReader(userId, username, book);

  return {
    success: true,
    message: successMessages.bookRegistered(username, reader),
    reader,
  };
}

export function registerManualBook(userId, username, input) {
  const cleanInput = input.trim();

  if (!cleanInput) {
    return {
      success: false,
      message: usageMessage(username, "readingmanual"),
    };
  }

  const [title, author = ""] = cleanInput
    .split(" - ")
    .map((part) => part.trim());

  if (!title) {
    return {
      success: false,
      message: errorMessages.missingTitle(username),
    };
  }

  const book = {
    bookTitle: title,
    author: author || null,
    coverUrl: null,
    openLibraryId: null,
  };

  const reader = createReader(userId, username, book);

  return {
    success: true,
    message: successMessages.bookRegistered(username, reader),
    reader,
  };
}

export function getReadingProgress(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: errorMessages.noBook(username),
    };
  }

  if (reader.status === "finished") {
    return {
      success: true,
      message: successMessages.finishedProgress(username, reader),
      reader,
    };
  }

  const progressText = formatProgress(reader);

  return {
    success: true,
    message: successMessages.readingProgress(
      username,
      reader,
      progressText
    ),
    reader,
  };
}

export function finishBook(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: errorMessages.noBookToFinish(username),
    };
  }

  if (reader.status === "finished") {
    return {
      success: false,
      message: errorMessages.alreadyFinished(
        username,
        reader.bookTitle
      ),
    };
  }

  const updatedReader = finishReader(userId);

  return {
    success: true,
    message: successMessages.bookFinished(
      username,
      updatedReader
    ),
    reader: updatedReader,
  };
}

export function removeBook(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: errorMessages.noBookToRemove(username),
    };
  }

  removeReader(userId);

  return {
    success: true,
    message: successMessages.bookRemoved(username, reader),
  };
}

export function getReadingCount() {
  const readers = getActiveReaders();
  const count = readers.length;

  return {
    success: true,
    message: successMessages.readerCount(count),
    count,
  };
}