import express from "express";
import dotenv from "dotenv";
import twitchAuthRouter from "./twitch/auth.js";
import { getValidAccessToken } from "./twitch/tokenManager.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Twitch authentication routes
app.use("/auth/twitch", twitchAuthRouter);

app.get("/", (req, res) => {
  res.json({
    message: "Twitch Reading Tracker API is running",
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(
    `Backend running at http://localhost:${PORT}`
  );
});

async function initializeTwitch() {
  try {
    await getValidAccessToken();

    console.log("Twitch authentication is ready");
  } catch (error) {
    console.error(
      "Twitch initialization failed:",
      error.message
    );
  }
}

app.listen(PORT, "127.0.0.1", async () => {
  console.log(
    `Backend running at http://localhost:${PORT}`
  );

  await initializeTwitch();

  setInterval(initializeTwitch, 60 * 60 * 1000);
});