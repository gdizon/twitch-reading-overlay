import express from "express";

import {
  registerBook,
  registerManualBook,
  getReadingProgress,
  finishBook,
  removeBook,
  getReadingCount,
} from "../services/readingService.js";

import {
  updateProgress,
  updateTotal,
} from "../services/progressService.js";

import {
  errorMessages,
  limitChatMessage,
} from "../utils/chatMessages.js";

import { authenticateMixItUp } from "../middleware/authenticateMixItUp.js";

function sendChatResponse(res, result, statusCode = 200) {
  return res.status(statusCode).json({
    ...result,
    message: limitChatMessage(result.message),
  });
}

const router = express.Router();

function handleReadingRequest(handler) {
  return (req, res) => {
    const userId = req.get("X-Twitch-User-Id");
    const username = req.get("X-Twitch-Username");
    const args = req.body ?? "";

    if (!userId || !username) {
      return res.status(400).json({
        success: false,
        message: "Missing Twitch user information.",
      });
    }

    try {
      const result = handler(userId, username, args);

      console.log("[Progress]", result);

      return sendChatResponse(res, result);
    } catch (error) {
      console.error("[Progress] Update failed:", error.message);

      return sendChatResponse(
        res,
          {
            success: false,
            message: errorMessages.unexpectedError(username),
          },
        500
);
    }
  };
}

router.post("/test", express.text({
  type: "*/*",
  limit: "4kb",
}), (req, res) => {
  const userId = req.get("X-Twitch-User-Id");
  const username = req.get("X-Twitch-Username");
  const args = req.body;

  if (!userId || !username) {
    return res.status(400).json({
      message: "Missing Twitch user information",
    });
  }

  console.log("[Mix It Up] Request received");
  console.log("User ID:", userId);
  console.log("Username:", username);
  console.log("Arguments:", args);

  return res.json({
    success: true,
    message: `@${username}, Mix It Up is connected!`,
  });
});

router.post(
  "/reading",
  authenticateMixItUp,
  express.text({
    type: "*/*",
    limit: "4kb",
  }),
  async (req, res) => {
    const userId = req.get("X-Twitch-User-Id");
    const username = req.get("X-Twitch-Username");
    const args = req.body ?? "";

    if (!userId || !username) {
      return res.status(400).json({
        success: false,
        message: "Missing Twitch user information.",
      });
    }

    try {
      const result = await registerBook(
        userId,
        username,
        args
      );

      console.log("[Reading]", result);

      return sendChatResponse(res, result);
    } catch (error) {
      console.error(
        "[Reading] Registration failed:",
        error.message
      );

      return sendChatResponse(
        res,
          {
            success: false,
            message: errorMessages.bookServiceUnavailable(username),
          },
        503);
    }
  }
);

router.post(
  "/readingmanual",
  authenticateMixItUp,
  express.text({
    type: "*/*",
    limit: "4kb",
  }),
  (req, res) => {
    const userId = req.get("X-Twitch-User-Id");
    const username = req.get("X-Twitch-Username");
    const args = req.body ?? "";

    if (!userId || !username) {
      return res.status(400).json({
        success: false,
        message: "Missing Twitch user information.",
      });
    }

    try {
      const result = registerManualBook(
        userId,
        username,
        args
      );

      console.log("[Manual Reading]", result);

      return sendChatResponse(res, result);
    } catch (error) {
      console.error(
        "[Manual Reading] Registration failed:",
        error.message
      );

      return sendChatResponse(
        res,
          {
            success: false,
            message: errorMessages.unexpectedError(username),
          },
        500);
    }
  }
);

router.post(
  "/page",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest((userId, username, args) =>
    updateProgress(userId, username, "page", args)
  )
);

router.post(
  "/chapter",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest((userId, username, args) =>
    updateProgress(userId, username, "chapter", args)
  )
);

router.post(
  "/total",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest(updateTotal)
);

router.post(
  "/progress",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest(getReadingProgress)
);

router.post(
  "/finished",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest(finishBook)
);

router.post(
  "/removebook",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest(removeBook)
);

router.post(
  "/readers",
  authenticateMixItUp,
  express.text({ type: "*/*", limit: "4kb" }),
  handleReadingRequest(getReadingCount)
);

export default router;