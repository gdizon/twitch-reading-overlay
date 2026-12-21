import {
  readerEvents,
  READER_EVENTS,
} from "../readers/readerEvents.js";

import {
  getActiveReaders,
} from "../readers/readerStore.js";

import { SOCKET_EVENTS } from "./socketEvents.js";

export function broadcastReaders(io) {
  const readers = getActiveReaders();

  io.emit(SOCKET_EVENTS.READERS_UPDATED, {
    readers,
  });

  console.log(
    `[Socket.IO] Broadcast reader update (${readers.length} active readers)`
  );
}

export function registerReaderBroadcaster(io) {
  function handleReadersChanged() {
    try {
      broadcastReaders(io);
    } catch (error) {
      console.error(
        "[Socket.IO] Reader broadcast failed:",
        error.message
      );
    }
  }

  readerEvents.on(
    READER_EVENTS.CHANGED,
    handleReadersChanged
  );

  return function unregisterReaderBroadcaster() {
    readerEvents.off(
      READER_EVENTS.CHANGED,
      handleReadersChanged
    );
  };
}