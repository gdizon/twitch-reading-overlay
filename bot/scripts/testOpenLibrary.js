import { searchBook } from "../src/services/openLibrary.js";

async function testOpenLibrary() {
  try {
    const book = await searchBook(
      "The Night Circus",
      "Erin Morgenstern"
    );

    console.log("Search result:");
    console.log(book);
  } catch (error) {
    console.error("Search failed:", error.message);
  }
}

testOpenLibrary();