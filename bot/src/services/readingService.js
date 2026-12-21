import { searchBook } from "./openLibrary.js";
import { formatProgress } from "./progressService.js";
import {
  createReader,
  getReader,
  finishReader,
  removeReader,
  getActiveReaders,
} from "../readers/readerStore.js";

export async function registerBook(userId, username, input) {
  const cleanInput = input.trim();

  if (!cleanInput) {
    return {
      success: false,
      message: `@${username}, usage: !reading <book title>`,
    };
  }

  const [title, author = ""] = cleanInput
    .split(" - ")
    .map((part) => part.trim());

  if (!title) {
    return {
      success: false,
      message: `@${username}, please provide a book title.`,
    };
  }

  const book = await searchBook(title, author);

  if (!book) {
  return {
    success: false,
    message: `@${username}, I couldn't find "${title}". Try including the author's name or use !readingmanual to register it manually.`,
  };
}

  const reader = createReader(userId, username, book);

  const authorText = reader.author
    ? ` by ${reader.author}`
    : "";

  return {
    success: true,
    message: `@${username}, you're now reading ${reader.bookTitle}${authorText}! 📚`,
    reader,
  };
}

export function registerManualBook(userId, username, input) {
  const cleanInput = input.trim();

  if (!cleanInput) {
    return {
      success: false,
      message: `@${username}, usage: !readingmanual <book title> - <author>`,
    };
  }

  const [title, author = ""] = cleanInput
    .split(" - ")
    .map((part) => part.trim());

  if (!title) {
    return {
      success: false,
      message: `@${username}, please provide a book title.`,
    };
  }

  const book = {
    bookTitle: title,
    author: author || null,
    coverUrl: null,
    openLibraryId: null,
  };

  const reader = createReader(userId, username, book);

  const authorText = reader.author
    ? ` by ${reader.author}`
    : "";

  return {
    success: true,
    message: `@${username}, you're now reading ${reader.bookTitle}${authorText}! 📚`,
    reader,
  };
}

export function getReadingProgress(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: `@${username}, register a book first using !reading or !readingmanual.`,
    };
  }

  const authorText = reader.author
    ? ` by ${reader.author}`
    : "";

  const bookText = `${reader.bookTitle}${authorText}`;

  const progressText = formatProgress(reader);

  if (reader.status === "finished") {
    return {
      success: true,
      message: `@${username}, you've finished reading ${bookText}! 🎉`,
      reader,
    };
  }

  return {
    success: true,
    message: `@${username}, you're reading ${bookText}. ${progressText} 📚`,
    reader,
  };
}

export function finishBook(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: `@${username}, you don't have a registered book to finish.`,
    };
  }

  if (reader.status === "finished") {
    return {
      success: false,
      message: `@${username}, you've already finished ${reader.bookTitle}!`,
    };
  }

  const updatedReader = finishReader(userId);

  return {
    success: true,
    message: `🎉 Congratulations @${username} on finishing ${updatedReader.bookTitle}!`,
    reader: updatedReader,
  };
}

export function removeBook(userId, username) {
  const reader = getReader(userId);

  if (!reader) {
    return {
      success: false,
      message: `@${username}, you don't have a registered book to remove.`,
    };
  }

  removeReader(userId);

  return {
    success: true,
    message: `@${username}, ${reader.bookTitle} has been removed from your reading tracker.`,
  };
}

export function getReadingCount() {
  const readers = getActiveReaders();
  const count = readers.length;

  let message;

  if (count === 0) {
    message =
      "Nobody is currently reading with us. Use !reading to join! 📚";
  } else if (count === 1) {
    message =
      "There is currently 1 reader reading with us! 📚";
  } else {
    message =
      `There are currently ${count} readers reading with us! 📚`;
  }

  return {
    success: true,
    message,
    count,
  };
}