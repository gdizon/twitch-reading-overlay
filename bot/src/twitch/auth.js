import express from "express";
import crypto from "node:crypto";
import { saveTokens } from "./tokenStore.js";

const router = express.Router();

const SCOPES = ["user:read:chat"];

router.get("/", (req, res) => {
  const state = crypto.randomBytes(32).toString("hex");

  res.cookie("twitch_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/auth/twitch",
  });

  const params = new URLSearchParams({
    client_id: process.env.TWITCH_CLIENT_ID,
    redirect_uri: process.env.TWITCH_REDIRECT_URI,
    response_type: "code",
    scope: SCOPES.join(" "),
    state,
  });

  res.redirect(
    `https://id.twitch.tv/oauth2/authorize?${params}`
  );
});

router.get("/callback", async (req, res) => {
  const { code, state, error } = req.query;

  const cookies = req.headers.cookie || "";

  const savedState = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) =>
      cookie.startsWith("twitch_oauth_state=")
    )
    ?.split("=")[1];

  res.clearCookie("twitch_oauth_state", {
    path: "/auth/twitch",
  });

  if (
    typeof state !== "string" ||
    !savedState ||
    state !== savedState
  ) {
    return res.status(400).send("Invalid OAuth state");
  }

  if (error) {
    return res.status(400).send("Authorization denied");
  }

  if (typeof code !== "string" || !code) {
    return res.status(400).send("Missing authorization code");
  }

  try {
    const params = new URLSearchParams({
      client_id: process.env.TWITCH_CLIENT_ID,
      client_secret: process.env.TWITCH_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: process.env.TWITCH_REDIRECT_URI,
    });

    const response = await fetch(
      "https://id.twitch.tv/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",
        },
        body: params,
      }
    );

    if (!response.ok) {
      throw new Error(
        `Token request failed: ${response.status}`
      );
    }

    const tokens = await response.json();

    await saveTokens({
      ...tokens,
      expires_at: Date.now() + tokens.expires_in * 1000,
    });

    console.log("Twitch authentication successful");

    res.send(
      "Twitch authentication successful! You can close this tab."
    );
  } catch (error) {
    console.error("Twitch authentication error:", error.message);

    res.status(500).send("Twitch authentication failed");
  }
});

export default router;