export const MAX_CHAT_MESSAGE_LENGTH = 500;

export function limitChatMessage(message) {
  if (message.length <= MAX_CHAT_MESSAGE_LENGTH) {
    return message;
  }

  let truncated = "";

  for (const character of message) {
    if (
      truncated.length + character.length >
      MAX_CHAT_MESSAGE_LENGTH - 1
    ) {
      break;
    }

    truncated += character;
  }

  return `${truncated.trimEnd()}…`;
}

export function mentionUser(username, message) {
  return `@${username}, ${message}`;
}

export function formatBookTitle(book) {
  const authorText = book.author
    ? ` by ${book.author}`
    : "";

  return `${book.bookTitle}${authorText}`;
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

export const commandUsage = Object.freeze({
  reading: "!reading <book title> or !reading <book title> - <author>",
  readingmanual: "!readingmanual <book title> - <author>",
  page: "!page <number>",
  chapter: "!chapter <number>",
  total: "!total <number>",
  progress: "!progress",
  finished: "!finished",
  removebook: "!removebook",
  readers: "!readers",
});

export function usageMessage(username, command) {
  return mentionUser(
    username,
    `usage: ${commandUsage[command]}`
  );
}

export const errorMessages = {
  noBook(username) {
    return mentionUser(
      username,
      "register a book first using !reading or !readingmanual."
    );
  },

  missingTitle(username) {
    return mentionUser(
      username,
      "please provide a book title."
    );
  },

  bookNotFound(username, title) {
    return mentionUser(
      username,
      `I couldn't find "${title}". Try including the author's name or use !readingmanual to register it manually.`
    );
  },

  invalidProgressType(username) {
    return mentionUser(
      username,
      "invalid progress type."
    );
  },

  missingProgressType(username) {
    return mentionUser(
      username,
      "use !page or !chapter first to choose your progress type."
    );
  },

  invalidProgress(username, progressType) {
    return mentionUser(
      username,
      `usage: ${commandUsage[progressType]}. Please enter a non-negative whole number.`
    );
  },

  invalidTotal(username) {
    return mentionUser(
      username,
      `usage: ${commandUsage.total}. Please enter a positive whole number.`
    );
  },

  progressExceedsTotal(username, progressType, total) {
    return mentionUser(
      username,
      `your current ${progressType} cannot exceed ${total}.`
    );
  },

  totalBelowProgress(username, progressType, current) {
    return mentionUser(
      username,
      `the total cannot be less than your current ${progressType} (${current}).`
    );
  },

  noBookToFinish(username) {
    return mentionUser(
      username,
      "you don't have a registered book to finish."
    );
  },

  alreadyFinished(username, bookTitle) {
    return mentionUser(
      username,
      `you've already finished ${bookTitle}!`
    );
  },

  noBookToRemove(username) {
    return mentionUser(
      username,
      "you don't have a registered book to remove."
    );
  },

  bookServiceUnavailable(username) {
    return mentionUser(
      username,
      "the book service is currently unavailable. Please try again later."
    );
  },

  unexpectedError(username) {
    return mentionUser(
      username,
      "something went wrong. Please try again."
    );
  },
};

export const successMessages = {
  bookRegistered(username, reader) {
    return mentionUser(
      username,
      `you're now reading ${formatBookTitle(reader)}! 📚`
    );
  },

  progressUpdated(username, reader, progressText) {
    return mentionUser(
      username,
      `reading progress updated! ${progressText} of ${reader.bookTitle}. 📚`
    );
  },

  totalUpdated(username, progressType, total, percentage) {
    const unit = pluralize(total, progressType);

    const percentageText = percentage !== null
      ? ` You're ${percentage}% through your book!`
      : "";

    return mentionUser(
      username,
      `total ${unit} set to ${total}.${percentageText} 📚`
    );
  },

  readingProgress(username, reader, progressText) {
    return mentionUser(
      username,
      `you're reading ${formatBookTitle(reader)}. ${progressText} 📚`
    );
  },

  finishedProgress(username, reader) {
    return mentionUser(
      username,
      `you've finished reading ${formatBookTitle(reader)}! 🎉`
    );
  },

  bookFinished(username, reader) {
    return `🎉 Congratulations @${username} on finishing ${reader.bookTitle}!`;
  },

  bookRemoved(username, reader) {
    return mentionUser(
      username,
      `${reader.bookTitle} has been removed from your reading tracker.`
    );
  },

  readerCount(count) {
    if (count === 0) {
      return "Nobody is currently reading with us. Use !reading to join! 📚";
    }

    const verb = count === 1 ? "is" : "are";
    const noun = pluralize(count, "reader");

    return `There ${verb} currently ${count} ${noun} reading with us! 📚`;
  },
};

