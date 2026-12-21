
"use client";

import { useEffect, useState } from "react";

import { createSocketClient } from "../app/lib/socket/socketClient";
import { SOCKET_EVENTS } from "../app/lib/socket/socketEvents";

export const CONNECTION_STATUS = Object.freeze({
  CONNECTING: "connecting",
  CONNECTED: "connected",
  DISCONNECTED: "disconnected",
  RECONNECTING: "reconnecting",
  ERROR: "error",
});

export function useReaders() {
  const [readers, setReaders] = useState([]);

  const [connectionStatus, setConnectionStatus] =
    useState(CONNECTION_STATUS.CONNECTING);

  const [error, setError] = useState(null);

  const [
    hasReceivedSnapshot,
    setHasReceivedSnapshot,
  ] = useState(false);

  useEffect(() => {
    const socket = createSocketClient();

    function handleConnect() {
      setConnectionStatus(
        CONNECTION_STATUS.CONNECTED
      );

      setError(null);

      console.log(
        "[Socket.IO] Connected:",
        socket.id
      );
    }

    function handleReaderSnapshot(data) {
      if (!Array.isArray(data?.readers)) {
        setError("Invalid reader snapshot received.");

        return;
      }

      setReaders(data.readers);

      setHasReceivedSnapshot(true);

      setError(null);

      console.log(
        "[Socket.IO] Initial reader snapshot:",
        data.readers
      );
    }

    function handleReaderUpdate(data) {
      if (!Array.isArray(data?.readers)) {
        setError("Invalid reader update received.");

        return;
      }

      setReaders(data.readers);

      setHasReceivedSnapshot(true);

      setError(null);

      console.log(
        "[Socket.IO] Real-time reader update:",
        data.readers
      );
    }

    function handleDisconnect(reason) {
      setConnectionStatus(
        CONNECTION_STATUS.DISCONNECTED
      );

      setHasReceivedSnapshot(false);

      console.log(
        "[Socket.IO] Disconnected:",
        reason
      );
    }

    function handleConnectError(connectionError) {
      setConnectionStatus(CONNECTION_STATUS.ERROR);

      setHasReceivedSnapshot(false);

      setError(connectionError.message);

      console.error(
        "[Socket.IO] Connection error:",
        connectionError.message
      );
    }

    function handleReconnectAttempt(attempt) {
      setConnectionStatus(
        CONNECTION_STATUS.RECONNECTING
      );

      console.log(
        "[Socket.IO] Reconnection attempt:",
        attempt
      );
    }

    socket.on("connect", handleConnect);

    socket.on(
      SOCKET_EVENTS.READERS_SNAPSHOT,
      handleReaderSnapshot
    );

    socket.on(
      SOCKET_EVENTS.READERS_UPDATED,
      handleReaderUpdate
    );

    socket.on("disconnect", handleDisconnect);

    socket.on(
      "connect_error",
      handleConnectError
    );

    socket.io.on(
      "reconnect_attempt",
      handleReconnectAttempt
    );

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);

      socket.off(
        SOCKET_EVENTS.READERS_SNAPSHOT,
        handleReaderSnapshot
      );

      socket.off(
        SOCKET_EVENTS.READERS_UPDATED,
        handleReaderUpdate
      );

      socket.off("disconnect", handleDisconnect);

      socket.off(
        "connect_error",
        handleConnectError
      );

      socket.io.off(
        "reconnect_attempt",
        handleReconnectAttempt
      );

      socket.disconnect();
    };
  }, []);

  return {
    readers,
    connectionStatus,
    error,
    hasReceivedSnapshot,
    isConnected:
      connectionStatus === CONNECTION_STATUS.CONNECTED,
  };
}
