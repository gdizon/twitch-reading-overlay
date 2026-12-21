import { notifyReadersChanged } from "./readerEvents.js";

const readers = new Map();

export function createReader(userId, username, book) {
  const now = new Date().toISOString();

  const reader = {
    id: userId,
    username,

    bookTitle: book.bookTitle,
    author: book.author ?? null,
    coverUrl: book.coverUrl ?? null,
    openLibraryId: book.openLibraryId ?? null,

    progressType: null,

    currentPage: null,
    totalPages: null,

    currentChapter: null,
    totalChapters: null,

    status: "reading",

    createdAt: now,
    updatedAt: now,
    finishedAt: null,
  };

  readers.set(userId, reader);

  notifyReadersChanged();

  return { ...reader };
}

export function getReader(userId) {
  const reader = readers.get(userId);

  return reader ? { ...reader } : null;
}

export function hasReader(userId) {
  return readers.has(userId);
}

export function getAllReaders() {
  return Array.from(readers.values(), (reader) => ({
    ...reader,
  }));
}

export function getActiveReaders() {
  return getAllReaders().filter(
    (reader) => reader.status === "reading"
  );
}

export function updateReader(userId, updates) {
  const reader = readers.get(userId);

  if (!reader) {
    return null;
  }

  const updatedReader = {
    ...reader,
    ...updates,
    id: reader.id,
    createdAt: reader.createdAt,
    updatedAt: new Date().toISOString(),
  };

  readers.set(userId, updatedReader);

  notifyReadersChanged();

  return { ...updatedReader };
}

export function removeReader(userId) {
  const removed = readers.delete(userId);

  if (removed) {
    notifyReadersChanged();
  }

  return removed;
}

export function finishReader(userId) {
  const reader = readers.get(userId);

  if (!reader) {
    return null;
  }

  if (reader.status === "finished") {
    return { ...reader };
  }

  return updateReader(userId, {
    status: "finished",
    finishedAt: new Date().toISOString(),
  });
}

export function getReaderCount() {
  return readers.size;
}