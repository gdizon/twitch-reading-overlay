import express from "express";

import twitchAuthRouter from "./twitch/auth.js";
import mixItUpRouter from "./routes/mixItUp.js";

import { errorHandler } from "./middleware/errorHandler.js";
import { getAllReaders } from "./readers/readerStore.js";

export function createApp() {
  const app = express();

  app.use("/api/mixitup", mixItUpRouter);

  app.use(express.json());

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

  app.get("/api/readers", (req, res) => {
    res.json({
      readers: getAllReaders(),
    });
  });

  app.use(errorHandler);

  return app;
}