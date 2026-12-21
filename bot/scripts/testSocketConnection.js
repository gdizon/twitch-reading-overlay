import { io } from "socket.io-client";

import { SOCKET_EVENTS } from "../src/realtime/socketEvents.js";

const SERVER_URL = "http://127.0.0.1:3001";

console.log("Connecting to Socket.IO server...");

const socket = io(SERVER_URL, {
  reconnection: false,
  timeout: 5000,
});

socket.on("connect", () => {
  console.log("Successfully connected to Socket.IO");

  console.log("Socket ID:", socket.id);
});

socket.on(SOCKET_EVENTS.READERS_SNAPSHOT, (data) => {
  console.log("\nReceived initial reader snapshot:");

  console.log(JSON.stringify(data, null, 2));

  console.log(
    `Active readers: ${data.readers.length}`
  );
});

socket.on(SOCKET_EVENTS.READERS_UPDATED, (data) => {
  console.log("\nReceived real-time reader update:");

  console.log(JSON.stringify(data, null, 2));

  console.log(
    `Active readers: ${data.readers.length}`
  );
});

socket.on("connect_error", (error) => {
  console.error("Connection failed:", error.message);

  socket.disconnect();

  process.exitCode = 1;
});

socket.on("disconnect", (reason) => {
  console.log("Disconnected from Socket.IO:", reason);
});

process.on("SIGINT", () => {
  console.log("\nClosing Socket.IO connection...");

  socket.disconnect();

  process.exit(0);
});