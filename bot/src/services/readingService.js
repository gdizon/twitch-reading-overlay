import { searchBook } from "./openLibrary.js";
import { createReader } from "../readers/readerStore.js";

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