import express from "express";
import dotenv from "dotenv";
import twitchAuthRouter from "./twitch/auth.js";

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