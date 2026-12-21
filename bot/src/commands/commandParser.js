const COMMAND_PREFIX = "!";

const SUPPORTED_COMMANDS = new Set([
  "reading",
  "page",
  "chapter",
  "total",
  "progress",
  "finished",
  "removebook",
  "readers",
]);

export function parseCommand(message) {
  if (typeof message !== "string") {
    return null;
  }

  const text = message.trim();

  if (!text.startsWith(COMMAND_PREFIX)) {
    return null;
  }

  const content = text.slice(COMMAND_PREFIX.length);

  const match = content.match(/^(\S+)(?:\s+([\s\S]*))?$/);

  if (!match) {
    return null;
  }

  const command = match[1].toLowerCase();
  const rawArgs = match[2]?.trim() ?? "";

  if (!SUPPORTED_COMMANDS.has(command)) {
    return null;
  }

  const args = rawArgs
    ? rawArgs.split(/\s+/)
    : [];

  return {
    command,
    args,
    rawArgs,
  };
}