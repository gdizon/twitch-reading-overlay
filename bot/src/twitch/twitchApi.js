import { getValidAccessToken } from "./tokenManager.js";

const BASE_URL = "https://api.twitch.tv/helix";

export async function twitchRequest(endpoint, options = {}) {
  const accessToken = await getValidAccessToken();

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${accessToken}`,
      "Client-Id": process.env.TWITCH_CLIENT_ID,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Twitch API request failed: ${response.status}`
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function getAuthenticatedUser() {
  const response = await twitchRequest("/users");

  const user = response.data?.[0];

  if (!user) {
    throw new Error("Authenticated Twitch user not found");
  }

  return user;
}

export async function getUserByLogin(username) {
  const params = new URLSearchParams({
    login: username.toLowerCase(),
  });

  const response = await twitchRequest(`/users?${params}`);

  const user = response.data?.[0];

  if (!user) {
    throw new Error(`Twitch user not found: ${username}`);
  }

  return user;
}

export async function getTwitchIdentity() {
  const channel = process.env.TWITCH_CHANNEL;

  if (!channel) {
    throw new Error("TWITCH_CHANNEL is not configured");
  }

  const authenticatedUser = await getAuthenticatedUser();
  const broadcaster = await getUserByLogin(channel);

  return {
    userId: authenticatedUser.id,
    username: authenticatedUser.login,
    broadcasterId: broadcaster.id,
    broadcasterUsername: broadcaster.login,
  };
}