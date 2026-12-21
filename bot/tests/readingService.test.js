import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  registerBook,
  registerManualBook,
} from "../src/services/readingService.js";

import {
  getReader,
  getAllReaders,
  removeReader,
  updateReader,
} from "../src/readers/readerStore.js";

const USER_ID = "123456789";
const USERNAME = "cozyreader";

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

