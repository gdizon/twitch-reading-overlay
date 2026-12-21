import dotenv from "dotenv";

import { createApp } from "./app.js";

import { getValidAccessToken } from "./twitch/tokenManager.js";
import { getTwitchIdentity } from "./twitch/twitchApi.js";

// import { connectEventSub } from "./twitch/eventSub.js";

dotenv.config();

const app = createApp();
const PORT = process.env.PORT || 3001;

async function initializeTwitch() {
  try {
    const identity = await getTwitchIdentity();

    console.log("Twitch authentication is ready");
    console.log("Authenticated user:", identity.username);
    console.log("User ID:", identity.userId);
    console.log("Broadcaster:", identity.broadcasterUsername);
    console.log("Broadcaster ID:", identity.broadcasterId);

    console.log("Twitch identity successfully retrieved");

    // connectEventSub(identity);
  } catch (error) {
    console.error(
      "Twitch initialization failed:",
      error.message
    );
  }
}

async function checkTwitchAuthentication() {
  try {
    await getValidAccessToken();
  } catch (error) {
    console.error(
      "Twitch authentication check failed:",
      error.message
    );
  }
}

app.listen(PORT, "127.0.0.1", async () => {
  console.log(`Backend running at http://localhost:${PORT}`);

  await initializeTwitch();

  setInterval(
    checkTwitchAuthentication,
    60 * 60 * 1000
  );
});