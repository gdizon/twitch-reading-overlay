import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  registerBook,
  registerManualBook,
  getReadingProgress,
  finishBook,
  removeBook,
  getReadingCount,
} from "../src/services/readingService.js";

import {
  updateProgress,
  updateTotal,
} from "../src/services/progressService.js";

import {
  getReader,
  getAllReaders,
  removeReader,
  updateReader,
  getActiveReaders
} from "../src/readers/readerStore.js";

const USER_ID = "123456789";
const USERNAME = "cozyreader";

const COMMAND_USER_ID = "command-user-1";
const COMMAND_USERNAME = "cozyreader";

const SECOND_COMMAND_USER_ID = "command-user-2";
const SECOND_COMMAND_USERNAME = "bookishbee";

function registerCommandTestBook() {
  return registerManualBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "The Night Circus - Erin Morgenstern"
  );
}

function registerSecondCommandTestBook() {
  return registerManualBook(
    SECOND_COMMAND_USER_ID,
    SECOND_COMMAND_USERNAME,
    "Fourth Wing - Rebecca Yarros"
  );
}

beforeEach(() => {
  for (const reader of getAllReaders()) {
    removeReader(reader.id);
  }
});

test("registers a book using Open Library", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      docs: [
        {
          key: "/works/OL123W",
          title: "The Night Circus",
          author_name: ["Erin Morgenstern"],
          cover_i: 12345,
        },
      ],
    }),
  }));

  const result = await registerBook(
    USER_ID,
    USERNAME,
    "The Night Circus"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.bookTitle, "The Night Circus");
  assert.equal(result.reader.author, "Erin Morgenstern");

  const reader = getReader(USER_ID);

  assert.deepEqual(reader, result.reader);
});

test("searches using the provided title and author", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => ({
      ok: true,
      json: async () => ({
        docs: [
          {
            title: "The Night Circus",
            author_name: ["Erin Morgenstern"],
          },
        ],
      }),
    })
  );

  const result = await registerBook(
    USER_ID,
    USERNAME,
    "The Night Circus - Erin Morgenstern"
  );

  const requestUrl = new URL(
    fetchMock.mock.calls[0].arguments[0]
  );

  assert.equal(result.success, true);

  assert.equal(
    requestUrl.searchParams.get("title"),
    "The Night Circus"
  );

  assert.equal(
    requestUrl.searchParams.get("author"),
    "Erin Morgenstern"
  );
});

test("rejects an empty book title", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Fetch should not be called");
    }
  );

  const result = await registerBook(
    USER_ID,
    USERNAME,
    ""
  );

  assert.equal(result.success, false);
  assert.equal(getReader(USER_ID), null);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("handles books that Open Library cannot find", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      docs: [],
    }),
  }));

  const result = await registerBook(
    USER_ID,
    USERNAME,
    "Unknown Book"
  );

  assert.equal(result.success, false);
  assert.match(result.message, /!readingmanual/);
  assert.equal(getReader(USER_ID), null);
});

test("handles Open Library request failures", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: false,
    status: 503,
  }));

  await assert.rejects(
    () => registerBook(
      USER_ID,
      USERNAME,
      "The Night Circus"
    ),
    /Open Library request failed: 503/
  );

  assert.equal(getReader(USER_ID), null);
});

test("preserves hyphens inside book titles", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => ({
      ok: true,
      json: async () => ({
        docs: [
          {
            title: "Catch-22",
            author_name: ["Joseph Heller"],
          },
        ],
      }),
    })
  );

  const result = await registerBook(
    USER_ID,
    USERNAME,
    "Catch-22 - Joseph Heller"
  );

  const requestUrl = new URL(
    fetchMock.mock.calls[0].arguments[0]
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.bookTitle, "Catch-22");

  assert.equal(
    requestUrl.searchParams.get("title"),
    "Catch-22"
  );

  assert.equal(
    requestUrl.searchParams.get("author"),
    "Joseph Heller"
  );
});

test("registers a book manually without Open Library", (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Fetch should not be called");
    }
  );

  const result = registerManualBook(
    USER_ID,
    USERNAME,
    "The Forgotten Library - Jane Smith"
  );

  assert.equal(result.success, true);
  assert.equal(
    result.reader.bookTitle,
    "The Forgotten Library"
  );
  assert.equal(result.reader.author, "Jane Smith");
  assert.equal(result.reader.coverUrl, null);
  assert.equal(result.reader.openLibraryId, null);
  assert.equal(result.reader.status, "reading");

  assert.equal(fetchMock.mock.callCount(), 0);
  assert.deepEqual(getReader(USER_ID), result.reader);
});

test("registers a manual book without an author", () => {
  const result = registerManualBook(
    USER_ID,
    USERNAME,
    "The Forgotten Library"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.author, null);
});

test("rejects an empty manual book title", () => {
  const result = registerManualBook(
    USER_ID,
    USERNAME,
    "   "
  );

  assert.equal(result.success, false);
  assert.equal(getReader(USER_ID), null);
});

test("preserves hyphenated titles during manual registration", () => {
  const result = registerManualBook(
    USER_ID,
    USERNAME,
    "Catch-22 - Joseph Heller"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.bookTitle, "Catch-22");
  assert.equal(result.reader.author, "Joseph Heller");
});

test("replaces an existing book and resets progress", () => {
  registerManualBook(
    USER_ID,
    USERNAME,
    "First Book - First Author"
  );

  updateReader(USER_ID, {
    progressType: "page",
    currentPage: 100,
    totalPages: 300,
  });

  const result = registerManualBook(
    USER_ID,
    USERNAME,
    "Second Book - Second Author"
  );

  assert.equal(result.success, true);
  assert.equal(getAllReaders().length, 1);
  assert.equal(result.reader.bookTitle, "Second Book");
  assert.equal(result.reader.progressType, null);
  assert.equal(result.reader.currentPage, null);
  assert.equal(result.reader.totalPages, null);
});

test("allows multiple viewers to register different books", () => {
  registerManualBook(
    "111",
    "readerone",
    "First Book - First Author"
  );

  registerManualBook(
    "222",
    "readertwo",
    "Second Book - Second Author"
  );

  assert.equal(getAllReaders().length, 2);

  assert.equal(
    getReader("111").bookTitle,
    "First Book"
  );

  assert.equal(
    getReader("222").bookTitle,
    "Second Book"
  );
});

test("rejects progress retrieval without a registered book", () => {
  const result = getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, false);
  assert.match(result.message, /register a book first/i);
});

test("retrieves a registered book without recorded progress", () => {
  registerCommandTestBook();

  const result = getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.match(result.message, /The Night Circus/);
  assert.match(result.message, /Erin Morgenstern/);
  assert.match(result.message, /No reading progress recorded yet/);
});

test("retrieves page progress with a percentage", () => {
  registerCommandTestBook();

  updateProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "page",
    "128"
  );

  updateTotal(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "387"
  );

  const result = getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.match(result.message, /Page 128\/387 \(33%\)/);
  assert.equal(result.reader.currentPage, 128);
});

test("retrieves chapter progress with a percentage", () => {
  registerCommandTestBook();

  updateProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "chapter",
    "12"
  );

  updateTotal(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "30"
  );

  const result = getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.match(result.message, /Chapter 12\/30 \(40%\)/);
  assert.equal(result.reader.currentChapter, 12);
});

test("retrieves the completion message for a finished book", () => {
  registerCommandTestBook();

  finishBook(COMMAND_USER_ID, COMMAND_USERNAME);

  const result = getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.match(result.message, /finished reading/i);
  assert.match(result.message, /The Night Circus/);
  assert.equal(result.reader.status, "finished");
});

test("does not modify the reader when retrieving progress", () => {
  registerCommandTestBook();

  const originalReader = getReader(COMMAND_USER_ID);

  getReadingProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.deepEqual(
    getReader(COMMAND_USER_ID),
    originalReader
  );
});

test("successfully marks a book as finished", () => {
  registerCommandTestBook();

  const result = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.status, "finished");
  assert.match(result.message, /Congratulations/);
  assert.match(result.message, /The Night Circus/);

  assert.ok(result.reader.finishedAt);

  assert.ok(
    !Number.isNaN(Date.parse(result.reader.finishedAt))
  );

  assert.equal(
    getReader(COMMAND_USER_ID).status,
    "finished"
  );
});

test("rejects finishing without a registered book", () => {
  const result = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, false);
  assert.match(result.message, /don't have a registered book/i);
  assert.equal(getReader(COMMAND_USER_ID), null);
});

test("rejects finishing the same book twice", () => {
  registerCommandTestBook();

  const firstResult = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  const originalReader = getReader(COMMAND_USER_ID);

  const secondResult = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(firstResult.success, true);
  assert.equal(secondResult.success, false);
  assert.match(secondResult.message, /already finished/i);

  assert.deepEqual(
    getReader(COMMAND_USER_ID),
    originalReader
  );
});

test("allows finishing a book without a known total", () => {
  registerCommandTestBook();

  updateProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "page",
    "128"
  );

  const result = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.status, "finished");
  assert.equal(result.reader.currentPage, 128);
  assert.equal(result.reader.totalPages, null);
});

test("preserves recorded reading progress when finishing", () => {
  registerCommandTestBook();

  updateProgress(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "page",
    "128"
  );

  updateTotal(
    COMMAND_USER_ID,
    COMMAND_USERNAME,
    "387"
  );

  const result = finishBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.currentPage, 128);
  assert.equal(result.reader.totalPages, 387);
  assert.equal(result.reader.progressType, "page");
  assert.equal(result.reader.status, "finished");
});

test("successfully removes an active book", () => {
  registerCommandTestBook();

  const result = removeBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.match(result.message, /The Night Circus/);
  assert.match(result.message, /removed/i);

  assert.equal(getReader(COMMAND_USER_ID), null);
  assert.equal(getAllReaders().length, 0);
});

test("rejects removal without a registered book", () => {
  const result = removeBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, false);
  assert.match(result.message, /don't have a registered book/i);
});

test("allows removing a finished book", () => {
  registerCommandTestBook();

  finishBook(COMMAND_USER_ID, COMMAND_USERNAME);

  const result = removeBook(
    COMMAND_USER_ID,
    COMMAND_USERNAME
  );

  assert.equal(result.success, true);
  assert.equal(getReader(COMMAND_USER_ID), null);
});

test("removing a book does not affect another viewer", () => {
  registerCommandTestBook();
  registerSecondCommandTestBook();

  const secondReader = getReader(
    SECOND_COMMAND_USER_ID
  );

  removeBook(COMMAND_USER_ID, COMMAND_USERNAME);

  assert.equal(getReader(COMMAND_USER_ID), null);

  assert.deepEqual(
    getReader(SECOND_COMMAND_USER_ID),
    secondReader
  );

  assert.equal(getAllReaders().length, 1);
});

test("returns zero when nobody is reading", () => {
  const result = getReadingCount();

  assert.equal(result.success, true);
  assert.equal(result.count, 0);
  assert.match(result.message, /Nobody is currently reading/i);
});

test("returns the singular message for one active reader", () => {
  registerCommandTestBook();

  const result = getReadingCount();

  assert.equal(result.success, true);
  assert.equal(result.count, 1);

  assert.match(
    result.message,
    /There is currently 1 reader reading/
  );
});

test("returns the plural message for multiple active readers", () => {
  registerCommandTestBook();
  registerSecondCommandTestBook();

  const result = getReadingCount();

  assert.equal(result.success, true);
  assert.equal(result.count, 2);

  assert.match(
    result.message,
    /There are currently 2 readers reading/
  );
});

test("excludes finished books from the active reader count", () => {
  registerCommandTestBook();
  registerSecondCommandTestBook();

  finishBook(COMMAND_USER_ID, COMMAND_USERNAME);

  const result = getReadingCount();

  assert.equal(result.success, true);
  assert.equal(result.count, 1);
  assert.equal(getAllReaders().length, 2);
  assert.equal(getActiveReaders().length, 1);
});

test("updates the active reader count after removing a book", () => {
  registerCommandTestBook();
  registerSecondCommandTestBook();

  assert.equal(getReadingCount().count, 2);

  removeBook(COMMAND_USER_ID, COMMAND_USERNAME);

  assert.equal(getReadingCount().count, 1);

  removeBook(
    SECOND_COMMAND_USER_ID,
    SECOND_COMMAND_USERNAME
  );

  assert.equal(getReadingCount().count, 0);
});