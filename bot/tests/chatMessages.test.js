import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_CHAT_MESSAGE_LENGTH,
  limitChatMessage,
  mentionUser,
  formatBookTitle,
  pluralize,
  commandUsage,
  usageMessage,
  errorMessages,
  successMessages,
} from "../src/utils/chatMessages.js";

const USERNAME = "cozyreader";

const TEST_BOOK = Object.freeze({
  bookTitle: "The Night Circus",
  author: "Erin Morgenstern",
});

test("leaves short chat messages unchanged", () => {
  const message = "Happy reading! 📚";

  assert.equal(limitChatMessage(message), message);
});

test("leaves an empty message unchanged", () => {
  assert.equal(limitChatMessage(""), "");
});

test("leaves a message at the maximum length unchanged", () => {
  const message = "a".repeat(MAX_CHAT_MESSAGE_LENGTH);

  assert.equal(limitChatMessage(message), message);
});

test("truncates messages exceeding the maximum length", () => {
  const message = "a".repeat(501);

  const result = limitChatMessage(message);

  assert.equal(result.length, MAX_CHAT_MESSAGE_LENGTH);
  assert.equal(result, `${"a".repeat(499)}…`);
});

test("does not split an emoji at the truncation boundary", () => {
  const message = `${"a".repeat(498)}📚abc`;

  const result = limitChatMessage(message);

  assert.equal(result, `${"a".repeat(498)}…`);
  assert.ok(result.length <= MAX_CHAT_MESSAGE_LENGTH);
});

test("removes trailing whitespace before the ellipsis", () => {
  const message = `${"a".repeat(495)}    additional text`;

  const result = limitChatMessage(message);

  assert.equal(result, `${"a".repeat(495)}…`);
});

test("formats a username mention correctly", () => {
  assert.equal(
    mentionUser(USERNAME, "welcome!"),
    "@cozyreader, welcome!"
  );
});

test("formats a book title with its author", () => {
  assert.equal(
    formatBookTitle(TEST_BOOK),
    "The Night Circus by Erin Morgenstern"
  );
});

test("formats a book title without an author", () => {
  const book = {
    bookTitle: "The Night Circus",
    author: null,
  };

  assert.equal(
    formatBookTitle(book),
    "The Night Circus"
  );
});

test("uses singular wording for a count of one", () => {
  assert.equal(pluralize(1, "reader"), "reader");
});

test("uses plural wording for multiple items", () => {
  assert.equal(pluralize(5, "reader"), "readers");
});

test("uses plural wording for a count of zero", () => {
  assert.equal(pluralize(0, "reader"), "readers");
});

test("supports custom irregular plural forms", () => {
  assert.equal(
    pluralize(2, "person", "people"),
    "people"
  );
});

test("contains usage instructions for all nine commands", () => {
  const commands = [
    "reading",
    "readingmanual",
    "page",
    "chapter",
    "total",
    "progress",
    "finished",
    "removebook",
    "readers",
  ];

  assert.equal(Object.keys(commandUsage).length, 9);

  for (const command of commands) {
    assert.ok(commandUsage[command]);
    assert.ok(commandUsage[command].startsWith(`!${command}`));
  }
});

test("formats command usage with a username mention", () => {
  assert.equal(
    usageMessage(USERNAME, "page"),
    "@cozyreader, usage: !page <number>"
  );
});

test("prevents modification of command usage instructions", () => {
  assert.ok(Object.isFrozen(commandUsage));

  assert.throws(() => {
    commandUsage.page = "!invalid";
  }, TypeError);

  assert.equal(commandUsage.page, "!page <number>");
});

test("provides registration instructions when no book exists", () => {
  assert.equal(
    errorMessages.noBook(USERNAME),
    "@cozyreader, register a book first using !reading or !readingmanual."
  );
});

test("provides manual registration as a book lookup fallback", () => {
  const result = errorMessages.bookNotFound(
    USERNAME,
    "Unknown Book"
  );

  assert.match(result, /Unknown Book/);
  assert.match(result, /!readingmanual/);
});

test("provides the correct usage for invalid page progress", () => {
  const result = errorMessages.invalidProgress(
    USERNAME,
    "page"
  );

  assert.match(result, /!page <number>/);
  assert.match(result, /non-negative whole number/);
});

test("provides the correct usage for invalid chapter progress", () => {
  const result = errorMessages.invalidProgress(
    USERNAME,
    "chapter"
  );

  assert.match(result, /!chapter <number>/);
  assert.match(result, /non-negative whole number/);
});

test("includes the maximum allowed progress in the error", () => {
  assert.equal(
    errorMessages.progressExceedsTotal(
      USERNAME,
      "page",
      387
    ),
    "@cozyreader, your current page cannot exceed 387."
  );
});

test("provides a friendly message when the book service is unavailable", () => {
  assert.equal(
    errorMessages.bookServiceUnavailable(USERNAME),
    "@cozyreader, the book service is currently unavailable. Please try again later."
  );
});

test("formats a successful book registration message", () => {
  assert.equal(
    successMessages.bookRegistered(USERNAME, TEST_BOOK),
    "@cozyreader, you're now reading The Night Circus by Erin Morgenstern! 📚"
  );
});

test("formats a successful progress update", () => {
  assert.equal(
    successMessages.progressUpdated(
      USERNAME,
      TEST_BOOK,
      "Page 128/387 (33%)"
    ),
    "@cozyreader, reading progress updated! Page 128/387 (33%) of The Night Circus. 📚"
  );
});

test("uses singular wording for a total of one page", () => {
  assert.equal(
    successMessages.totalUpdated(
      USERNAME,
      "page",
      1,
      100
    ),
    "@cozyreader, total page set to 1. You're 100% through your book! 📚"
  );
});

test("uses plural wording for multiple pages", () => {
  assert.equal(
    successMessages.totalUpdated(
      USERNAME,
      "page",
      387,
      33
    ),
    "@cozyreader, total pages set to 387. You're 33% through your book! 📚"
  );
});

test("uses plural wording for multiple chapters", () => {
  assert.equal(
    successMessages.totalUpdated(
      USERNAME,
      "chapter",
      30,
      40
    ),
    "@cozyreader, total chapters set to 30. You're 40% through your book! 📚"
  );
});

test("omits the percentage when progress is unknown", () => {
  assert.equal(
    successMessages.totalUpdated(
      USERNAME,
      "page",
      300,
      null
    ),
    "@cozyreader, total pages set to 300. 📚"
  );
});

test("includes a percentage of zero when progress is zero", () => {
  assert.equal(
    successMessages.totalUpdated(
      USERNAME,
      "page",
      300,
      0
    ),
    "@cozyreader, total pages set to 300. You're 0% through your book! 📚"
  );
});

test("formats the reader count when nobody is reading", () => {
  assert.equal(
    successMessages.readerCount(0),
    "Nobody is currently reading with us. Use !reading to join! 📚"
  );
});

test("formats the reader count using singular grammar", () => {
  assert.equal(
    successMessages.readerCount(1),
    "There is currently 1 reader reading with us! 📚"
  );
});

test("formats the reader count using plural grammar", () => {
  assert.equal(
    successMessages.readerCount(3),
    "There are currently 3 readers reading with us! 📚"
  );
});