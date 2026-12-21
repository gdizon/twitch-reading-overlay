import fs from "node:fs/promises";

const TOKEN_PATH = new URL(
  "../../tokens.json",
  import.meta.url
);

export async function saveTokens(tokens) {
  await fs.writeFile(
    TOKEN_PATH,
    JSON.stringify(tokens, null, 2),
    { mode: 0o600 }
  );
}

export async function loadTokens() {
  try {
    const data = await fs.readFile(TOKEN_PATH, "utf8");

    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}