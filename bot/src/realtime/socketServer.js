import { Server } from "socket.io";

import { getActiveReaders } from "../readers/readerStore.js";

import { SOCKET_EVENTS } from "./socketEvents.js";

import { registerReaderBroadcaster } from "./readerBroadcaster.js";

const DEFAULT_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function getAllowedOrigins() {
  const configuredOrigins = process.env.FRONTEND_ORIGINS;

  if (!configuredOrigins?.trim()) {
    return DEFAULT_ORIGINS;
  }

  return configuredOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function createSocketServer(httpServer) {
  const allowedOrigins = getAllowedOrigins();

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },

    allowRequest: (req, callback) => {
      const origin = req.headers.origin;

      const allowed =
        !origin || allowedOrigins.includes(origin);

      callback(null, allowed);
    },
  });

  io.on("connection", (socket) => {
    console.log("[Socket.IO] Client connected:", socket.id);

    const readers = getActiveReaders();

    socket.emit(SOCKET_EVENTS.READERS_SNAPSHOT, {
        readers,
    });

    console.log(
        `[Socket.IO] Sent reader snapshot to ${socket.id} (${readers.length} active readers)`
    );

    socket.on("disconnect", (reason) => {
      console.log(
        "[Socket.IO] Client disconnected:",
        socket.id,
        reason
      );
    });
  });

  const unregisterReaderBroadcaster =
  registerReaderBroadcaster(io);

  httpServer.once("close", () => {
    unregisterReaderBroadcaster();
  });

  return io;
}