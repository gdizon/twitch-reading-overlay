import test from "node:test";
import assert from "node:assert/strict";
import { searchBook } from "../src/services/openLibrary.js";

test("returns book metadata when a book is found", async (t) => {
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

  const book = await searchBook("The Night Circus");

  assert.deepEqual(book, {
    bookTitle: "The Night Circus",
    author: "Erin Morgenstern",
    coverUrl:
      "https://covers.openlibrary.org/b/id/12345-M.jpg?default=false",
    openLibraryId: "/works/OL123W",
  });
});

test("returns null when no book is found", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      docs: [],
    }),
  }));

  const book = await searchBook("Unknown Book");

  assert.equal(book, null);
});

test("handles missing author and cover", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({
      docs: [
        {
          key: "/works/OL456W",
          title: "Example Book",
        },
      ],
    }),
  }));

  const book = await searchBook("Example Book");

  assert.deepEqual(book, {
    bookTitle: "Example Book",
    author: null,
    coverUrl: null,
    openLibraryId: "/works/OL456W",
  });
});

test("returns null for an empty title", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new Error("Fetch should not be called");
    }
  );

  const book = await searchBook("   ");

  assert.equal(book, null);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("throws an error when the API request fails", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: false,
    status: 503,
  }));

  await assert.rejects(
    () => searchBook("The Night Circus"),
    /Open Library request failed: 503/
  );
});

test("includes the author in the search query", async (t) => {
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () => ({
      ok: true,
      json: async () => ({
        docs: [],
      }),
    })
  );

  await searchBook("The Night Circus", "Erin Morgenstern");

  const requestUrl = new URL(
    fetchMock.mock.calls[0].arguments[0]
  );

  assert.equal(
    requestUrl.searchParams.get("title"),
    "The Night Circus"
  );

  assert.equal(
    requestUrl.searchParams.get("author"),
    "Erin Morgenstern"
  );
});

test("propagates network errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error("Network unavailable");
  });

  await assert.rejects(
    () => searchBook("The Night Circus"),
    /Network unavailable/
  );
});