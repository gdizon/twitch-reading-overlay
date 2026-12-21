import test from "node:test";
import assert from "node:assert/strict";

import {
  createReader,
  getReader,
  hasReader,
  getAllReaders,
  getActiveReaders,
  updateReader,
  removeReader,
  finishReader,
  getReaderCount,
} from "../src/readers/readerStore.js";

test("Reader data management", async (t) => {
  const userId = "123456789";

  await t.test("Register a reader", () => {
    const reader = createReader(userId, "cozyreader", {
      bookTitle: "The Night Circus",
      author: "Erin Morgenstern",
    });

    assert.equal(reader.bookTitle, "The Night Circus");
    assert.equal(reader.status, "reading");
    assert.equal(reader.currentPage, null);
    assert.equal(hasReader(userId), true);
    assert.equal(getReaderCount(), 1);
  });

  await t.test("Retrieve a reader", () => {
    const reader = getReader(userId);

    assert.equal(reader.username, "cozyreader");
    assert.equal(reader.author, "Erin Morgenstern");
  });

  await t.test("Update reading progress", () => {
    const reader = updateReader(userId, {
      progressType: "page",
      currentPage: 128,
      totalPages: 387,
    });

    assert.equal(reader.currentPage, 128);
    assert.equal(reader.totalPages, 387);
    assert.equal(reader.progressType, "page");
    assert.equal(reader.bookTitle, "The Night Circus");
  });

  await t.test("Retrieve active readers", () => {
    assert.equal(getActiveReaders().length, 1);
  });

  await t.test("Finish a book", () => {
    const reader = finishReader(userId);

    assert.equal(reader.status, "finished");
    assert.ok(reader.finishedAt);
    assert.equal(getActiveReaders().length, 0);
    assert.equal(getAllReaders().length, 1);
  });

  await t.test("Remove a reader", () => {
    assert.equal(removeReader(userId), true);
    assert.equal(getReader(userId), null);
    assert.equal(getReaderCount(), 0);
  });

  await t.test("Handle an unregistered reader", () => {
    assert.equal(getReader("unknown"), null);
    assert.equal(hasReader("unknown"), false);
    assert.equal(updateReader("unknown", {}), null);
    assert.equal(finishReader("unknown"), null);
    assert.equal(removeReader("unknown"), false);
  });
});