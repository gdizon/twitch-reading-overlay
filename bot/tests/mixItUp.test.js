import test, {
  before,
  after,
  beforeEach,
} from "node:test";

import assert from "node:assert/strict";
import { once } from "node:events";

import { createApp } from "../src/app.js";

import {
  getAllReaders,
  removeReader,
} from "../src/readers/readerStore.js";

const TEST_API_KEY = "test-mixitup-api-key";
const originalFetch = globalThis.fetch;

const USER_ID = "test-user-1";
const USERNAME = "cozyreader";

const SECOND_USER_ID = "test-user-2";
const SECOND_USERNAME = "bookishbee";

let server;
let baseUrl;
let originalApiKey;

before(async () => {
  originalApiKey = process.env.MIXITUP_API_KEY;

  process.env.MIXITUP_API_KEY = TEST_API_KEY;

  const app = createApp();

  server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  const address = server.address();

  baseUrl = `http://127.0.0.1:${address.port}`;
});

beforeEach(() => {
  for (const reader of getAllReaders()) {
    removeReader(reader.id);
  }
});

after(async () => {
  try {
    for (const reader of getAllReaders()) {
      removeReader(reader.id);
    }

    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }
  } finally {
    if (originalApiKey === undefined) {
      delete process.env.MIXITUP_API_KEY;
    } else {
      process.env.MIXITUP_API_KEY = originalApiKey;
    }
  }
});

async function sendCommand(
  command,
  args = "",
  options = {}
) {
  const headers = new Headers({
    "Content-Type": "text/plain",
    "X-API-Key": TEST_API_KEY,
    "X-Twitch-User-Id": USER_ID,
    "X-Twitch-Username": USERNAME,
    ...options.headers,
  });

  for (const header of options.omitHeaders ?? []) {
    headers.delete(header);
  }

  const response = await fetch(
    `${baseUrl}/api/mixitup/${command}`,
    {
      method: "POST",
      headers,
      body: args,
      signal: AbortSignal.timeout(5000),
    }
  );

  const data = await response.json();

  return {
    status: response.status,
    data,
  };
}

function sendSecondUserCommand(command, args = "") {
  return sendCommand(command, args, {
    headers: {
      "X-Twitch-User-Id": SECOND_USER_ID,
      "X-Twitch-Username": SECOND_USERNAME,
    },
  });
}

function mockOpenLibrary(t, handler) {
  return t.mock.method(
    globalThis,
    "fetch",
    async (input, options) => {
      const url = new URL(
        input instanceof Request ? input.url : input
      );

      if (
        url.origin === "https://openlibrary.org" &&
        url.pathname === "/search.json"
      ) {
        return handler(url, options);
      }

      return originalFetch(input, options);
    }
  );
}

const MOCK_BOOK = {
  key: "/works/OL123456W",
  title: "The Night Circus",
  author_name: ["Erin Morgenstern"],
  cover_i: 123456,
};

test("returns the API status from the root endpoint", async () => {
  const response = await fetch(`${baseUrl}/`);
  const data = await response.json();

  assert.equal(response.status, 200);

  assert.deepEqual(data, {
    message: "Twitch Reading Tracker API is running",
  });
});

test("returns a successful health check", async () => {
  const response = await fetch(`${baseUrl}/health`);
  const data = await response.json();

  assert.equal(response.status, 200);

  assert.deepEqual(data, {
    status: "ok",
  });
});

test("returns an empty reader list when no readers exist", async () => {
  const response = await fetch(`${baseUrl}/api/readers`);
  const data = await response.json();

  assert.equal(response.status, 200);

  assert.deepEqual(data, {
    readers: [],
  });
});

test("returns 404 for an unknown endpoint", async () => {
  const response = await fetch(
    `${baseUrl}/api/unknown`
  );

  assert.equal(response.status, 404);

  await response.text();
});

test("accepts requests with a valid API key", async () => {
  const result = await sendCommand("readers");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
});

test("rejects requests without an API key", async () => {
  const result = await sendCommand("readers", "", {
    omitHeaders: ["X-API-Key"],
  });

  assert.equal(result.status, 401);
  assert.equal(result.data.success, false);
  assert.equal(result.data.message, "Unauthorized request.");
});

test("rejects requests with an incorrect API key", async () => {
  const result = await sendCommand("readers", "", {
    headers: {
      "X-API-Key": "incorrect-key",
    },
  });

  assert.equal(result.status, 401);
  assert.equal(result.data.success, false);
});

test("rejects requests with an empty API key", async () => {
  const result = await sendCommand("readers", "", {
    headers: {
      "X-API-Key": "",
    },
  });

  assert.equal(result.status, 401);
  assert.equal(result.data.success, false);
});

test("returns 500 when API key authentication is not configured", async () => {
  const previousKey = process.env.MIXITUP_API_KEY;

  delete process.env.MIXITUP_API_KEY;

  try {
    const result = await sendCommand("readers");

    assert.equal(result.status, 500);
    assert.equal(result.data.success, false);

    assert.equal(
      result.data.message,
      "Mix It Up authentication is not configured."
    );
  } finally {
    process.env.MIXITUP_API_KEY = previousKey;
  }
});

const protectedCommands = [
  ["reading", "The Night Circus"],
  ["readingmanual", "The Night Circus"],
  ["page", "128"],
  ["chapter", "12"],
  ["total", "387"],
  ["progress", ""],
  ["finished", ""],
  ["removebook", ""],
  ["readers", ""],
];

for (const [command, args] of protectedCommands) {
  test(`requires authentication for !${command}`, async () => {
    const result = await sendCommand(command, args, {
      omitHeaders: ["X-API-Key"],
    });

    assert.equal(result.status, 401);
    assert.equal(result.data.success, false);
  });
}

test("prevents unauthorized book registration", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      headers: {
        "X-API-Key": "incorrect-key",
      },
    }
  );

  assert.equal(result.status, 401);
  assert.equal(getAllReaders().length, 0);
});

test("prevents unauthorized progress updates", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");

  const originalReaders = getAllReaders();

  const result = await sendCommand("page", "200", {
    headers: {
      "X-API-Key": "incorrect-key",
    },
  });

  assert.equal(result.status, 401);
  assert.deepEqual(getAllReaders(), originalReaders);
});

test("prevents unauthorized book removal", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const originalReaders = getAllReaders();

  const result = await sendCommand("removebook", "", {
    omitHeaders: ["X-API-Key"],
  });

  assert.equal(result.status, 401);
  assert.deepEqual(getAllReaders(), originalReaders);
});

test("rejects requests without a Twitch user ID", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      omitHeaders: ["X-Twitch-User-Id"],
    }
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);

  assert.equal(
    result.data.message,
    "Missing Twitch user information."
  );

  assert.equal(getAllReaders().length, 0);
});

test("rejects requests without a Twitch username", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      omitHeaders: ["X-Twitch-Username"],
    }
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
  assert.equal(getAllReaders().length, 0);
});

test("rejects requests with an empty Twitch user ID", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      headers: {
        "X-Twitch-User-Id": "",
      },
    }
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

test("rejects requests with an empty Twitch username", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      headers: {
        "X-Twitch-Username": "",
      },
    }
  );

  assert.equal(result.status, 400);
  assert.equal(result.data.success, false);
});

for (const [command, args] of protectedCommands) {
  test(`requires Twitch user information for !${command}`, async () => {
    const result = await sendCommand(command, args, {
      omitHeaders: [
        "X-Twitch-User-Id",
        "X-Twitch-Username",
      ],
    });

    assert.equal(result.status, 400);
    assert.equal(result.data.success, false);
  });
}

test("validates authentication before Twitch user information", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus",
    {
      omitHeaders: [
        "X-API-Key",
        "X-Twitch-User-Id",
        "X-Twitch-Username",
      ],
    }
  );

  assert.equal(result.status, 401);
  assert.equal(result.data.success, false);

  assert.equal(
    result.data.message,
    "Unauthorized request."
  );
});

test("accepts plain-text arguments with a text content type", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.reader.bookTitle,
    "The Night Circus"
  );
});

test("accepts plain-text arguments with a JSON content type", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern",
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.reader.bookTitle,
    "The Night Circus"
  );
});

test("rejects empty book registration arguments", async () => {
  const result = await sendCommand("readingmanual");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);
  assert.match(result.data.message, /usage:/i);
  assert.equal(getAllReaders().length, 0);
});

test("rejects whitespace-only book registration arguments", async () => {
  const result = await sendCommand("readingmanual", "   ");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);
  assert.equal(getAllReaders().length, 0);
});

test("rejects empty page arguments", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const result = await sendCommand("page");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);
  assert.match(result.data.message, /!page <number>/);
});

test("rejects empty total arguments", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");

  const result = await sendCommand("total");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);
  assert.match(result.data.message, /!total <number>/);
});

test("rejects oversized request bodies with a JSON response", async () => {
  const oversizedBody = "a".repeat(5000);

  const result = await sendCommand(
    "readingmanual",
    oversizedBody
  );

  assert.equal(result.status, 413);
  assert.equal(result.data.success, false);

  assert.equal(
    result.data.message,
    "Request body is too large."
  );

  assert.equal(getAllReaders().length, 0);
});

test("accepts a request body at the configured size limit", async () => {
  const body = "a".repeat(4096);

  const result = await sendCommand(
    "readingmanual",
    body
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.reader.bookTitle.length,
    4096
  );

  assert.ok(result.data.message.length <= 500);
});

test("returns a JSON error response for malformed JSON", async () => {
  const response = await fetch(`${baseUrl}/api/readers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: '{"invalid":',
    signal: AbortSignal.timeout(5000),
  });

  const data = await response.json();

  assert.equal(response.status, 400);
  assert.equal(data.success, false);
  assert.equal(data.message, "Invalid request body.");
});

test("registers a book using Open Library through HTTP", async (t) => {
  mockOpenLibrary(t, (url) => {
    assert.equal(
      url.searchParams.get("title"),
      "The Night Circus"
    );

    return Response.json({
      docs: [MOCK_BOOK],
    });
  });

  const result = await sendCommand(
    "reading",
    "The Night Circus"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  const reader = result.data.reader;

  assert.equal(reader.id, USER_ID);
  assert.equal(reader.username, USERNAME);
  assert.equal(reader.bookTitle, "The Night Circus");
  assert.equal(reader.author, "Erin Morgenstern");

  assert.equal(
    reader.openLibraryId,
    "/works/OL123456W"
  );

  assert.equal(
    reader.coverUrl,
    "https://covers.openlibrary.org/b/id/123456-M.jpg?default=false"
  );

  assert.equal(reader.status, "reading");
  assert.equal(reader.progressType, null);

  assert.equal(getAllReaders().length, 1);
});

test("includes the author when searching through HTTP", async (t) => {
  mockOpenLibrary(t, (url) => {
    assert.equal(
      url.searchParams.get("title"),
      "The Night Circus"
    );

    assert.equal(
      url.searchParams.get("author"),
      "Erin Morgenstern"
    );

    return Response.json({
      docs: [MOCK_BOOK],
    });
  });

  const result = await sendCommand(
    "reading",
    "The Night Circus - Erin Morgenstern"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.reader.author,
    "Erin Morgenstern"
  );
});

test("returns a helpful response when a book cannot be found", async (t) => {
  mockOpenLibrary(t, () => {
    return Response.json({
      docs: [],
    });
  });

  const result = await sendCommand(
    "reading",
    "Unknown Book"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.match(
    result.data.message,
    /couldn't find/i
  );

  assert.match(
    result.data.message,
    /!readingmanual/
  );

  assert.equal(getAllReaders().length, 0);
});

test("handles an unsuccessful Open Library response", async (t) => {
  mockOpenLibrary(t, () => {
    return new Response(null, {
      status: 503,
    });
  });

  const result = await sendCommand(
    "reading",
    "The Night Circus"
  );

  assert.equal(result.status, 503);
  assert.equal(result.data.success, false);

  assert.match(
    result.data.message,
    /currently unavailable/i
  );

  assert.equal(getAllReaders().length, 0);
});

test("handles an Open Library network failure", async (t) => {
  mockOpenLibrary(t, () => {
    throw new TypeError("Simulated network failure");
  });

  const result = await sendCommand(
    "reading",
    "The Night Circus"
  );

  assert.equal(result.status, 503);
  assert.equal(result.data.success, false);

  assert.match(
    result.data.message,
    /currently unavailable/i
  );

  assert.equal(getAllReaders().length, 0);
});

test("preserves the existing book when automatic registration fails", async (t) => {
  const registration = await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  assert.equal(registration.data.success, true);

  const originalReaders = getAllReaders();

  mockOpenLibrary(t, () => {
    return new Response(null, {
      status: 503,
    });
  });

  const result = await sendCommand(
    "reading",
    "Fourth Wing"
  );

  assert.equal(result.status, 503);
  assert.equal(result.data.success, false);

  assert.deepEqual(
    getAllReaders(),
    originalReaders
  );
});

test("registers a manual book through HTTP", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  const reader = result.data.reader;

  assert.equal(reader.id, USER_ID);
  assert.equal(reader.username, USERNAME);
  assert.equal(reader.bookTitle, "The Night Circus");
  assert.equal(reader.author, "Erin Morgenstern");
  assert.equal(reader.coverUrl, null);
  assert.equal(reader.openLibraryId, null);
  assert.equal(reader.status, "reading");
});

test("registers a manual book without an author", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.author, null);
});

test("replaces an existing book and resets reading progress", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");
  await sendCommand("total", "387");

  const result = await sendCommand(
    "readingmanual",
    "Fourth Wing - Rebecca Yarros"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  const reader = result.data.reader;

  assert.equal(reader.bookTitle, "Fourth Wing");
  assert.equal(reader.author, "Rebecca Yarros");
  assert.equal(reader.progressType, null);
  assert.equal(reader.currentPage, null);
  assert.equal(reader.totalPages, null);
  assert.equal(reader.currentChapter, null);
  assert.equal(reader.totalChapters, null);
  assert.equal(reader.finishedAt, null);

  assert.equal(getAllReaders().length, 1);
});

test("updates page progress through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const result = await sendCommand("page", "128");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.progressType, "page");
  assert.equal(result.data.reader.currentPage, 128);
});

test("sets total pages through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");

  const result = await sendCommand("total", "387");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.totalPages, 387);

  assert.match(result.data.message, /33%/);
});

test("rejects page progress above the total", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");
  await sendCommand("total", "387");

  const originalReaders = getAllReaders();

  const result = await sendCommand("page", "500");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.deepEqual(
    getAllReaders(),
    originalReaders
  );
});

test("rejects a total below the current page", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "128");

  const originalReaders = getAllReaders();

  const result = await sendCommand("total", "100");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.deepEqual(
    getAllReaders(),
    originalReaders
  );
});

test("updates chapter progress through HTTP", async () => {
  await sendCommand("readingmanual", "Fourth Wing");

  const result = await sendCommand("chapter", "12");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.reader.progressType,
    "chapter"
  );

  assert.equal(
    result.data.reader.currentChapter,
    12
  );
});

test("sets total chapters through HTTP", async () => {
  await sendCommand("readingmanual", "Fourth Wing");
  await sendCommand("chapter", "12");

  const result = await sendCommand("total", "30");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.totalChapters, 30);

  assert.match(result.data.message, /40%/);
});

test("preserves previous progress when switching progress types", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  await sendCommand("page", "128");
  await sendCommand("total", "387");

  await sendCommand("chapter", "12");

  const result = await sendCommand("total", "30");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  const reader = result.data.reader;

  assert.equal(reader.progressType, "chapter");
  assert.equal(reader.currentPage, 128);
  assert.equal(reader.totalPages, 387);
  assert.equal(reader.currentChapter, 12);
  assert.equal(reader.totalChapters, 30);
});

const invalidProgressArguments = [
  "-1",
  "1.5",
  "abc",
  "1e3",
  "9007199254740992",
];

for (const argument of invalidProgressArguments) {
  test(`rejects invalid page argument: ${argument}`, async () => {
    await sendCommand(
      "readingmanual",
      "The Night Circus"
    );

    const originalReaders = getAllReaders();

    const result = await sendCommand(
      "page",
      argument
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.success, false);

    assert.deepEqual(
      getAllReaders(),
      originalReaders
    );
  });
}

test("retrieves current reading progress through HTTP", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  await sendCommand("page", "128");
  await sendCommand("total", "387");

  const result = await sendCommand("progress");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.match(
    result.data.message,
    /The Night Circus/
  );

  assert.match(
    result.data.message,
    /128\/387/
  );

  assert.match(result.data.message, /33%/);
});

test("rejects progress retrieval without a registered book", async () => {
  const result = await sendCommand("progress");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.match(
    result.data.message,
    /register a book first/i
  );
});

test("finishes a registered book through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const result = await sendCommand("finished");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.status, "finished");

  assert.ok(result.data.reader.finishedAt);

  assert.match(
    result.data.message,
    /congratulations/i
  );
});

test("does not automatically finish a book at 100 percent", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("page", "387");

  const result = await sendCommand("total", "387");

  assert.equal(result.data.success, true);
  assert.equal(result.data.reader.status, "reading");
  assert.equal(result.data.reader.finishedAt, null);

  assert.match(result.data.message, /100%/);
});

test("rejects repeated book completion", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("finished");

  const originalReaders = getAllReaders();

  const result = await sendCommand("finished");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.deepEqual(
    getAllReaders(),
    originalReaders
  );
});

test("rejects progress updates for finished books", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("finished");

  const originalReaders = getAllReaders();

  const result = await sendCommand("page", "200");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);

  assert.deepEqual(
    getAllReaders(),
    originalReaders
  );
});

test("removes an active book through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const result = await sendCommand("removebook");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(getAllReaders().length, 0);
});

test("removes a finished book through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("finished");

  const result = await sendCommand("removebook");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(getAllReaders().length, 0);
});

test("rejects book removal without a registered book", async () => {
  const result = await sendCommand("removebook");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, false);
});

test("returns zero active readers through HTTP", async () => {
  const result = await sendCommand("readers");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.count, 0);
});

test("counts registered active readers through HTTP", async () => {
  await sendCommand("readingmanual", "The Night Circus");

  const result = await sendCommand("readers");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.count, 1);
});

test("excludes finished books from the active reader count", async () => {
  await sendCommand("readingmanual", "The Night Circus");
  await sendCommand("finished");

  const result = await sendCommand("readers");

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);
  assert.equal(result.data.count, 0);

  assert.equal(getAllReaders().length, 1);
});

test("supports a complete reading lifecycle through HTTP", async () => {
  const registration = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  assert.equal(registration.data.success, true);

  const page = await sendCommand("page", "128");

  assert.equal(page.data.success, true);

  const total = await sendCommand("total", "387");

  assert.equal(total.data.success, true);

  const progress = await sendCommand("progress");

  assert.equal(progress.data.success, true);
  assert.match(progress.data.message, /33%/);

  const activeReaders = await sendCommand("readers");

  assert.equal(activeReaders.data.count, 1);

  const finished = await sendCommand("finished");

  assert.equal(finished.data.success, true);
  assert.equal(finished.data.reader.status, "finished");

  const finishedProgress = await sendCommand("progress");

  assert.equal(finishedProgress.data.success, true);
  assert.match(finishedProgress.data.message, /finished/i);

  const remainingReaders = await sendCommand("readers");

  assert.equal(remainingReaders.data.count, 0);

  const removed = await sendCommand("removebook");

  assert.equal(removed.data.success, true);
  assert.equal(getAllReaders().length, 0);
});

test("registers independent books for multiple viewers", async () => {
  const first = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  const second = await sendSecondUserCommand(
    "readingmanual",
    "Fourth Wing - Rebecca Yarros"
  );

  assert.equal(first.data.success, true);
  assert.equal(second.data.success, true);

  const readers = getAllReaders();

  assert.equal(readers.length, 2);

  const firstReader = readers.find(
    (reader) => reader.id === USER_ID
  );

  const secondReader = readers.find(
    (reader) => reader.id === SECOND_USER_ID
  );

  assert.equal(
    firstReader.bookTitle,
    "The Night Circus"
  );

  assert.equal(
    secondReader.bookTitle,
    "Fourth Wing"
  );
});

test("keeps reading progress isolated between viewers", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  await sendSecondUserCommand(
    "readingmanual",
    "Fourth Wing"
  );

  await sendCommand("page", "128");
  await sendCommand("total", "387");

  await sendSecondUserCommand("chapter", "12");
  await sendSecondUserCommand("total", "30");

  const readers = getAllReaders();

  const firstReader = readers.find(
    (reader) => reader.id === USER_ID
  );

  const secondReader = readers.find(
    (reader) => reader.id === SECOND_USER_ID
  );

  assert.equal(firstReader.progressType, "page");
  assert.equal(firstReader.currentPage, 128);
  assert.equal(firstReader.totalPages, 387);
  assert.equal(firstReader.currentChapter, null);

  assert.equal(secondReader.progressType, "chapter");
  assert.equal(secondReader.currentChapter, 12);
  assert.equal(secondReader.totalChapters, 30);
  assert.equal(secondReader.currentPage, null);
});

test("finishing one viewer's book does not affect another viewer", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  await sendSecondUserCommand(
    "readingmanual",
    "Fourth Wing"
  );

  await sendCommand("finished");

  const readers = getAllReaders();

  const firstReader = readers.find(
    (reader) => reader.id === USER_ID
  );

  const secondReader = readers.find(
    (reader) => reader.id === SECOND_USER_ID
  );

  assert.equal(firstReader.status, "finished");
  assert.equal(secondReader.status, "reading");

  const count = await sendCommand("readers");

  assert.equal(count.data.count, 1);
});

test("removing one viewer's book preserves other viewers", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  await sendSecondUserCommand(
    "readingmanual",
    "Fourth Wing"
  );

  const secondReaderBefore = getAllReaders().find(
    (reader) => reader.id === SECOND_USER_ID
  );

  const result = await sendCommand("removebook");

  assert.equal(result.data.success, true);

  const readers = getAllReaders();

  assert.equal(readers.length, 1);

  assert.deepEqual(
    readers[0],
    secondReaderBefore
  );
});

test("identifies viewers by Twitch user ID rather than username", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  const second = await sendCommand(
    "readingmanual",
    "Fourth Wing",
    {
      headers: {
        "X-Twitch-User-Id": SECOND_USER_ID,
        "X-Twitch-Username": USERNAME,
      },
    }
  );

  assert.equal(second.data.success, true);

  const readers = getAllReaders();

  assert.equal(readers.length, 2);

  assert.notEqual(
    readers[0].id,
    readers[1].id
  );

  assert.equal(
    readers[0].username,
    readers[1].username
  );
});

test("returns multiple registered readers through the reader API", async () => {
  await sendCommand(
    "readingmanual",
    "The Night Circus"
  );

  await sendSecondUserCommand(
    "readingmanual",
    "Fourth Wing"
  );

  const response = await fetch(
    `${baseUrl}/api/readers`
  );

  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.readers.length, 2);

  assert.deepEqual(
    data.readers,
    getAllReaders()
  );
});

test("limits long registration messages without truncating stored book titles", async () => {
  const longTitle = "A Very Long Book Title "
    .repeat(30)
    .trim();

  const result = await sendCommand(
    "readingmanual",
    longTitle
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.ok(result.data.message.length <= 500);
  assert.ok(result.data.message.endsWith("…"));

  assert.equal(
    result.data.reader.bookTitle,
    longTitle
  );

  assert.equal(
    getAllReaders()[0].bookTitle,
    longTitle
  );
});

test("limits long progress and completion messages", async () => {
  const longTitle = "A".repeat(1000);

  await sendCommand(
    "readingmanual",
    longTitle
  );

  const page = await sendCommand("page", "128");
  const progress = await sendCommand("progress");
  const finished = await sendCommand("finished");
  const finishedProgress = await sendCommand("progress");
  const removed = await sendCommand("removebook");

  const responses = [
    page,
    progress,
    finished,
    finishedProgress,
    removed,
  ];

  for (const result of responses) {
    assert.equal(result.status, 200);
    assert.equal(result.data.success, true);

    assert.ok(
      result.data.message.length <= 500
    );

    assert.ok(
      result.data.message.endsWith("…")
    );
  }
});

test("preserves short chat messages without truncation", async () => {
  const result = await sendCommand(
    "readingmanual",
    "The Night Circus - Erin Morgenstern"
  );

  assert.equal(result.status, 200);
  assert.equal(result.data.success, true);

  assert.equal(
    result.data.message,
    `@${USERNAME}, you're now reading The Night Circus by Erin Morgenstern! 📚`
  );
});