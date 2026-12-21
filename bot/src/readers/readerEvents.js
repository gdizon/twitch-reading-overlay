import { EventEmitter } from "node:events";

export const READER_EVENTS = Object.freeze({
  CHANGED: "readers:changed",
});

export const readerEvents = new EventEmitter();

export function notifyReadersChanged() {
  readerEvents.emit(READER_EVENTS.CHANGED);
}