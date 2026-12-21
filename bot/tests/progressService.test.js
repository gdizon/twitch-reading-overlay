import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  calculateProgress,
  updateProgress,
  updateTotal,
  formatProgress,
} from "../src/services/progressService.js";

import {
  registerManualBook,
} from "../src/services/readingService.js";

import {
  getReader,
  getAllReaders,
  removeReader,
  finishReader,
} from "../src/readers/readerStore.js";

const USER_ID = "123456789";
const USERNAME = "cozyreader";

beforeEach(() => {
  for (const reader of getAllReaders()) {
    removeReader(reader.id);
  }
});

function registerTestBook() {
  return registerManualBook(
    USER_ID,
    USERNAME,
    "The Night Circus - Erin Morgenstern"
  );
}

test("calculates and rounds reading progress", () => {
  assert.equal(calculateProgress(128, 387), 33);
  assert.equal(calculateProgress(150, 387), 39);
  assert.equal(calculateProgress(12, 30), 40);
});

test("returns zero percent for zero progress", () => {
  assert.equal(calculateProgress(0, 300), 0);
});

test("returns 100 percent for completed progress", () => {
  assert.equal(calculateProgress(300, 300), 100);
});

test("caps calculated progress at 100 percent", () => {
  assert.equal(calculateProgress(350, 300), 100);
});

test("returns null when progress or total is unknown", () => {
  assert.equal(calculateProgress(null, 300), null);
  assert.equal(calculateProgress(128, null), null);
  assert.equal(calculateProgress(null, null), null);
});

test("returns null for invalid calculation values", () => {
  assert.equal(calculateProgress(128, 0), null);
  assert.equal(calculateProgress(-5, 300), null);
  assert.equal(calculateProgress(128, -300), null);
  assert.equal(calculateProgress(12.5, 300), null);
  assert.equal(calculateProgress("128", 300), null);
  assert.equal(calculateProgress(NaN, 300), null);
});

test("updates the current page", () => {
  registerTestBook();

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "128"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.progressType, "page");
  assert.equal(result.reader.currentPage, 128);
  assert.equal(getReader(USER_ID).currentPage, 128);
});

test("updates the current chapter", () => {
  registerTestBook();

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "chapter",
    "12"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.progressType, "chapter");
  assert.equal(result.reader.currentChapter, 12);
  assert.equal(getReader(USER_ID).currentChapter, 12);
});

test("rejects progress updates without a registered book", () => {
  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "128"
  );

  assert.equal(result.success, false);
  assert.match(result.message, /register a book first/i);
  assert.equal(getReader(USER_ID), null);
});

test("rejects unsupported progress types", () => {
  registerTestBook();

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "percentage",
    "50"
  );

  assert.equal(result.success, false);
  assert.equal(getReader(USER_ID).progressType, null);
});

test("rejects invalid progress inputs", () => {
  registerTestBook();

  const invalidInputs = [
    "",
    "   ",
    "-5",
    "12.5",
    "abc",
    "128abc",
    "1e3",
    "9007199254740992",
  ];

  const originalReader = getReader(USER_ID);

  for (const input of invalidInputs) {
    const result = updateProgress(
      USER_ID,
      USERNAME,
      "page",
      input
    );

    assert.equal(
      result.success,
      false,
      `Expected "${input}" to be rejected`
    );

    assert.deepEqual(
      getReader(USER_ID),
      originalReader
    );
  }
});

test("accepts zero as current progress", () => {
  registerTestBook();

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "0"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.currentPage, 0);
});

test("rejects progress exceeding the known total", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "500"
  );

  assert.equal(result.success, false);
  assert.equal(getReader(USER_ID).currentPage, 128);
  assert.equal(getReader(USER_ID).totalPages, 387);
});

test("accepts progress when the total is unknown", () => {
  registerTestBook();

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "chapter",
    "12"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.currentChapter, 12);
  assert.equal(result.reader.totalChapters, null);
  assert.doesNotMatch(result.message, /%/);
});

test("sets total pages when tracking pages", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");

  const result = updateTotal(
    USER_ID,
    USERNAME,
    "387"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.totalPages, 387);
  assert.equal(result.reader.totalChapters, null);
  assert.match(result.message, /33%/);
});

test("sets total chapters when tracking chapters", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "chapter", "12");

  const result = updateTotal(
    USER_ID,
    USERNAME,
    "30"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.totalChapters, 30);
  assert.equal(result.reader.totalPages, null);
  assert.match(result.message, /40%/);
});

test("rejects total updates without a registered book", () => {
  const result = updateTotal(
    USER_ID,
    USERNAME,
    "300"
  );

  assert.equal(result.success, false);
  assert.match(result.message, /register a book first/i);
});

test("requires a progress type before setting a total", () => {
  registerTestBook();

  const result = updateTotal(
    USER_ID,
    USERNAME,
    "300"
  );

  assert.equal(result.success, false);
  assert.match(result.message, /!page or !chapter/);
  assert.equal(getReader(USER_ID).totalPages, null);
  assert.equal(getReader(USER_ID).totalChapters, null);
});

test("rejects invalid total values", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");

  const invalidTotals = [
    "",
    "   ",
    "0",
    "-10",
    "12.5",
    "abc",
    "300abc",
    "1e3",
    "9007199254740992",
  ];

  const originalReader = getReader(USER_ID);

  for (const input of invalidTotals) {
    const result = updateTotal(
      USER_ID,
      USERNAME,
      input
    );

    assert.equal(
      result.success,
      false,
      `Expected total "${input}" to be rejected`
    );

    assert.deepEqual(
      getReader(USER_ID),
      originalReader
    );
  }
});

test("rejects totals below current progress", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  const result = updateTotal(
    USER_ID,
    USERNAME,
    "100"
  );

  assert.equal(result.success, false);
  assert.equal(getReader(USER_ID).totalPages, 387);
  assert.equal(getReader(USER_ID).currentPage, 128);
});

test("accepts a total equal to current progress", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");

  const result = updateTotal(
    USER_ID,
    USERNAME,
    "128"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.totalPages, 128);
  assert.match(result.message, /100%/);
});

test("preserves progress when switching between pages and chapters", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "150");
  updateTotal(USER_ID, USERNAME, "387");

  updateProgress(USER_ID, USERNAME, "chapter", "12");
  updateTotal(USER_ID, USERNAME, "30");

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "150"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.progressType, "page");
  assert.equal(result.reader.currentPage, 150);
  assert.equal(result.reader.totalPages, 387);
  assert.equal(result.reader.currentChapter, 12);
  assert.equal(result.reader.totalChapters, 30);
});

test("does not automatically finish a book at 100 percent", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  const result = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "387"
  );

  assert.equal(result.success, true);
  assert.equal(result.reader.status, "reading");
  assert.equal(result.reader.finishedAt, null);
  assert.match(result.message, /100%/);
});

test("rejects progress and total updates for finished books", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  finishReader(USER_ID);

  const originalReader = getReader(USER_ID);

  const progressResult = updateProgress(
    USER_ID,
    USERNAME,
    "page",
    "200"
  );

  const totalResult = updateTotal(
    USER_ID,
    USERNAME,
    "400"
  );

  assert.equal(progressResult.success, false);
  assert.equal(totalResult.success, false);
  assert.deepEqual(getReader(USER_ID), originalReader);
  assert.equal(getReader(USER_ID).status, "finished");
});

test("keeps reading progress separate between viewers", () => {
  registerTestBook();

  registerManualBook(
    "987654321",
    "bookishbee",
    "Fourth Wing - Rebecca Yarros"
  );

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  updateProgress(
    "987654321",
    "bookishbee",
    "chapter",
    "12"
  );

  updateTotal("987654321", "bookishbee", "30");

  const firstReader = getReader(USER_ID);
  const secondReader = getReader("987654321");

  assert.equal(firstReader.currentPage, 128);
  assert.equal(firstReader.totalPages, 387);
  assert.equal(firstReader.currentChapter, null);

  assert.equal(secondReader.currentChapter, 12);
  assert.equal(secondReader.totalChapters, 30);
  assert.equal(secondReader.currentPage, null);

  assert.equal(getAllReaders().length, 2);
});

test("formats a reader with no recorded progress", () => {
  registerTestBook();

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "No reading progress recorded yet."
  );
});

test("formats page progress without a known total", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Page 128."
  );
});

test("formats page progress with a known total", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "128");
  updateTotal(USER_ID, USERNAME, "387");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Page 128/387 (33%)."
  );
});

test("formats chapter progress without a known total", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "chapter", "12");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Chapter 12."
  );
});

test("formats chapter progress with a known total", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "chapter", "12");
  updateTotal(USER_ID, USERNAME, "30");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Chapter 12/30 (40%)."
  );
});

test("formats zero progress correctly", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "0");
  updateTotal(USER_ID, USERNAME, "300");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Page 0/300 (0%)."
  );
});

test("formats completed progress as 100 percent", () => {
  registerTestBook();

  updateProgress(USER_ID, USERNAME, "page", "387");
  updateTotal(USER_ID, USERNAME, "387");

  const reader = getReader(USER_ID);

  assert.equal(
    formatProgress(reader),
    "Page 387/387 (100%)."
  );
});