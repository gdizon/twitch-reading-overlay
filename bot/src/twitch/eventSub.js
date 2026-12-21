import WebSocket from "ws";
import { twitchRequest } from "./twitchApi.js";

const EVENTSUB_URL =
  "wss://eventsub.wss.twitch.tv/ws";

let activeSocket = null;

async function subscribeToChat(sessionId, identity) {
  await twitchRequest("/eventsub/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      type: "channel.chat.message",
      version: "1",
      condition: {
        broadcaster_user_id: identity.broadcasterId,
        user_id: identity.userId,
      },
      transport: {
        method: "websocket",
        session_id: sessionId,
      },
    }),
  });

  console.log("Successfully subscribed to Twitch chat");
}

export function connectEventSub(
  identity,
  url = EVENTSUB_URL,
  reconnecting = false
) {
  const previousSocket = activeSocket;
  const socket = new WebSocket(url);

  if (!reconnecting) {
    activeSocket = socket;
  }

  socket.on("open", () => {
    console.log("Connected to Twitch EventSub");
  });

  socket.on("message", async (data) => {
    try {
      const message = JSON.parse(data.toString());

      const messageType =
        message.metadata.message_type;

      switch (messageType) {
        case "session_welcome": {
          const sessionId = message.payload.session.id;

          console.log("EventSub session established");
          console.log("Session ID:", sessionId);

          if (reconnecting) {
            activeSocket = socket;
            previousSocket?.close();

            console.log("EventSub reconnection successful");
          } else {
            await subscribeToChat(sessionId, identity);
          }

          break;
        }

        case "session_keepalive": {
          break;
        }

        case "notification": {
          const subscriptionType =
            message.metadata.subscription_type;

          if (subscriptionType === "channel.chat.message") {
            const event = message.payload.event;

            console.log(
              `[Chat] ${event.chatter_user_name}: ${event.message.text}`
            );
          }

          break;
        }

        case "session_reconnect": {
          const reconnectUrl =
            message.payload.session.reconnect_url;

          console.log("Twitch requested reconnection");

          connectEventSub(identity, reconnectUrl, true);

          break;
        }

        case "revocation": {
          console.error(
            "EventSub subscription revoked:",
            message.payload.subscription.status
          );

          break;
        }

        default: {
          console.log("Unknown EventSub message:", messageType);
        }
      }
    } catch (error) {
      console.error("EventSub message error:", error.message);
    }
  });

  socket.on("error", (error) => {
    console.error("WebSocket error:", error.message);
  });

  socket.on("close", (code, reason) => {
    console.log(
      `WebSocket closed: ${code} ${reason.toString()}`
    );

    if (activeSocket === socket) {
      activeSocket = null;
    }
  });

  return socket;
}