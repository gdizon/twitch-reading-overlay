import { loadTokens, saveTokens } from "./tokenStore.js";

export async function validateToken(accessToken) {
  const response = await fetch(
    "https://id.twitch.tv/oauth2/validate",
    {
      headers: {
        Authorization: `OAuth ${accessToken}`,
      },
    }
  );

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      `Token validation failed: ${response.status}`
    );
  }

  return response.json();
}

export async function refreshAccessToken(refreshToken) {
  const params = new URLSearchParams({
    client_id: process.env.TWITCH_CLIENT_ID,
    client_secret: process.env.TWITCH_CLIENT_SECRET,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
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
      `Token refresh failed: ${response.status}`
    );
  }

  const tokens = await response.json();

  const updatedTokens = {
    ...tokens,
    refresh_token: tokens.refresh_token || refreshToken,
    expires_at: Date.now() + tokens.expires_in * 1000,
  };

  await saveTokens(updatedTokens);

  console.log("Twitch access token refreshed");

  return updatedTokens;
}

async function ensureValidToken() {
  const tokens = await loadTokens();

  if (!tokens) {
    throw new Error(
      "No Twitch tokens found. Visit /auth/twitch first."
    );
  }

  const validation = await validateToken(
    tokens.access_token
  );

  if (validation) {
    if (
      validation.client_id !== process.env.TWITCH_CLIENT_ID ||
      !validation.scopes?.includes("user:read:chat")
    ) {
      throw new Error("Incorrect Twitch token permissions");
    }

    console.log("Twitch access token is valid");

    return tokens.access_token;
  }

  console.log("Access token is invalid. Attempting refresh...");

  const updatedTokens = await refreshAccessToken(
    tokens.refresh_token
  );

  return updatedTokens.access_token;
}

let pendingTokenRequest = null;

export async function getValidAccessToken() {
  if (!pendingTokenRequest) {
    pendingTokenRequest = ensureValidToken().finally(() => {
      pendingTokenRequest = null;
    });
  }

  return pendingTokenRequest;
}