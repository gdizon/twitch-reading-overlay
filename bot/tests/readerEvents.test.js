import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  readerEvents,
  READER_EVENTS,
} from "../src/readers/readerEvents.js";

import {
  createReader,
  getReader,
  getAllReaders,
  updateReader,
  removeReader,
  finishReader,
} from "../src/readers/readerStore.js";

const USER_ID = "test-user-1";
const USERNAME = "cozyreader";

const TEST_BOOK = {
  bookTitle: "The Night Circus",
  author: "Erin Morgenstern",
  coverUrl: null,
  openLibraryId: null,
};

beforeEach(() => {
  for (const reader of getAllReaders()) {
    removeReader(reader.id);
  }
});

function observeReaderChanges(t) {
  const events = [];

  function listener() {
    events.push(getAllReaders());
  }

  readerEvents.on(
    READER_EVENTS.CHANGED,
    listener
  );

  t.after(() => {
    readerEvents.off(
      READER_EVENTS.CHANGED,
      listener
    );
  });

  return events;
}

test("emits a change event when a reader is created", (t) => {
  const events = observeReaderChanges(t);

  createReader(USER_ID, USERNAME, TEST_BOOK);

  assert.equal(events.length, 1);
  assert.equal(events[0].length, 1);

  assert.equal(
    events[0][0].bookTitle,
    "The Night Circus"
  );
});

test("emits a change event when an existing book is replaced", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  const events = observeReaderChanges(t);

  createReader(USER_ID, USERNAME, {
    bookTitle: "Fourth Wing",
    author: "Rebecca Yarros",
  });

  assert.equal(events.length, 1);
  assert.equal(events[0].length, 1);

  assert.equal(
    events[0][0].bookTitle,
    "Fourth Wing"
  );
});

test("emits a change event after updating a reader", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  const events = observeReaderChanges(t);

  updateReader(USER_ID, {
    progressType: "page",
    currentPage: 128,
  });

  assert.equal(events.length, 1);

  assert.equal(
    events[0][0].currentPage,
    128
  );
});

test("does not emit an event when updating an unknown reader", (t) => {
  const events = observeReaderChanges(t);

  const result = updateReader("unknown-user", {
    currentPage: 128,
  });

  assert.equal(result, null);
  assert.equal(events.length, 0);
});

test("emits a change event after removing a reader", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  const events = observeReaderChanges(t);

  const result = removeReader(USER_ID);

  assert.equal(result, true);
  assert.equal(events.length, 1);

  assert.deepEqual(events[0], []);
});

test("does not emit an event when removing an unknown reader", (t) => {
  const events = observeReaderChanges(t);

  const result = removeReader("unknown-user");

  assert.equal(result, false);
  assert.equal(events.length, 0);
});

test("emits exactly one change event when finishing a book", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  const events = observeReaderChanges(t);

  finishReader(USER_ID);

  assert.equal(events.length, 1);

  assert.equal(
    events[0][0].status,
    "finished"
  );

  assert.ok(events[0][0].finishedAt);
});

test("does not emit another event for an already finished book", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  finishReader(USER_ID);

  const events = observeReaderChanges(t);

  finishReader(USER_ID);

  assert.equal(events.length, 0);
});

test("does not emit an event when finishing an unknown reader", (t) => {
  const events = observeReaderChanges(t);

  const result = finishReader("unknown-user");

  assert.equal(result, null);
  assert.equal(events.length, 0);
});

test("does not emit events when retrieving reader data", (t) => {
  createReader(USER_ID, USERNAME, TEST_BOOK);

  const events = observeReaderChanges(t);

  getReader(USER_ID);
  getAllReaders();

  assert.equal(events.length, 0);
});

test("notifies multiple subscribers of a reader change", (t) => {
  const firstSubscriber = observeReaderChanges(t);
  const secondSubscriber = observeReaderChanges(t);

  createReader(USER_ID, USERNAME, TEST_BOOK);

  assert.equal(firstSubscriber.length, 1);
  assert.equal(secondSubscriber.length, 1);

  assert.deepEqual(
    firstSubscriber[0],
    secondSubscriber[0]
  );
});