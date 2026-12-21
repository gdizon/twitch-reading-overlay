import {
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
  getAllReaders,
} from "../src/readers/readerStore.js";

const userId = "123456789";
const username = "cozyreader";

const secondUserId = "987654321";
const secondUsername = "bookishbee";

console.log("\n--- Initial reader count ---");

console.log(getReadingCount().message);

console.log("\n--- Progress without a book ---");

console.log(
  getReadingProgress(userId, username).message
);

console.log("\n--- Register first book ---");

console.log(
  registerManualBook(
    userId,
    username,
    "The Night Circus - Erin Morgenstern"
  ).message
);

console.log("\n--- Progress before updating ---");

console.log(
  getReadingProgress(userId, username).message
);

console.log("\n--- Update reading progress ---");

updateProgress(userId, username, "page", "128");
updateTotal(userId, username, "387");

console.log(
  getReadingProgress(userId, username).message
);

console.log("\n--- Register second reader ---");

console.log(
  registerManualBook(
    secondUserId,
    secondUsername,
    "Fourth Wing - Rebecca Yarros"
  ).message
);

console.log("\n--- Active reader count ---");

console.log(getReadingCount().message);

console.log("\n--- Finish first book ---");

console.log(
  finishBook(userId, username).message
);

console.log("\n--- Attempt to finish again ---");

console.log(
  finishBook(userId, username).message
);

console.log("\n--- Finished book progress ---");

console.log(
  getReadingProgress(userId, username).message
);

console.log("\n--- Active reader count after finishing ---");

console.log(getReadingCount().message);

console.log("\n--- Remove second book ---");

console.log(
  removeBook(secondUserId, secondUsername).message
);

console.log("\n--- Final active reader count ---");

console.log(getReadingCount().message);

console.log("\n--- Final reader store ---");

console.log(getAllReaders());