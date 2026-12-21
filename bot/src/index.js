import express from "express";
import dotenv from "dotenv";
import twitchAuthRouter from "./twitch/auth.js";
import { getValidAccessToken } from "./twitch/tokenManager.js";
import { getTwitchIdentity } from "./twitch/twitchApi.js";
import mixItUpRouter from "./routes/mixItUp.js";
import { getAllReaders } from "./readers/readerStore.js";
//import { connectEventSub } from "./twitch/eventSub.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

//app.use(express.json());

app.use((req, res, next) => {
  if (req.path.startsWith("/api/mixitup/")) {
    return next();
  }

  express.json()(req, res, next);
});

app.use("/api/mixitup", mixItUpRouter);
app.use("/auth/twitch", twitchAuthRouter);

app.get("/", (req, res) => {
  res.json({
    message: "Twitch Reading Tracker API is running",
  });
});

app.get("/api/readers", (req, res) => {
  res.json({
    readers: getAllReaders(),
  });
});

// app.get("/api/readers", (req, res) => {
//   const readers = getAllReaders();

//   console.log("[Debug] API readers:", readers);

//   res.json({
//     readers,
//   });
// });

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
  });
});

async function initializeTwitch() {
  try {
    const identity = await getTwitchIdentity();

    console.log("Twitch authentication is ready");

    console.log("Authenticated user:", identity.username);
    console.log("User ID:", identity.userId);

    console.log("Broadcaster:", identity.broadcasterUsername);
    console.log("Broadcaster ID:", identity.broadcasterId);

    console.log("Twitch identity successfully retrieved");

    // Connect to Twitch EventSub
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
  console.log(
    `Backend running at http://localhost:${PORT}`
  );

  await initializeTwitch();

  setInterval(
    checkTwitchAuthentication,
    60 * 60 * 1000
  );
});