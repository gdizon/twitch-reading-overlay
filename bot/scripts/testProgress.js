import {
  registerManualBook,
} from "../src/services/readingService.js";

import {
  updateProgress,
  updateTotal,
} from "../src/services/progressService.js";

import {
  getReader,
} from "../src/readers/readerStore.js";

const userId = "123456789";
const username = "cozyreader";

console.log("\n--- Register book ---");

console.log(
  registerManualBook(
    userId,
    username,
    "The Night Circus - Erin Morgenstern"
  ).message
);

console.log("\n--- Update page ---");

console.log(
  updateProgress(userId, username, "page", "128").message
);

console.log("\n--- Set total pages ---");

console.log(
  updateTotal(userId, username, "387").message
);

console.log("\n--- Invalid page ---");

console.log(
  updateProgress(userId, username, "page", "500").message
);

console.log("\n--- Switch to chapters ---");

console.log(
  updateProgress(userId, username, "chapter", "12").message
);

console.log("\n--- Set total chapters ---");

console.log(
  updateTotal(userId, username, "30").message
);

console.log("\n--- Final reader object ---");

console.log(getReader(userId));