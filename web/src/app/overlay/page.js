
"use client";

import ReaderCarousel from "../components/ReaderCarousel";
import OverlayStatus from "../components/OverlayStatus";
import { useReaders } from "../../hooks/useReaders";

export default function OverlayPage() {
  const {
    readers,
    hasReceivedSnapshot,
    isConnected,
  } = useReaders();

  return (
    <main className="w-[320px] overflow-hidden rounded-2xl bg-[var(--widget-bg)] p-3">
      <h1 className="mb-2 text-center text-sm font-semibold text-[var(--widget-heading)]">
        ✧ What Chat Is Reading ✧
      </h1>

      {!isConnected || !hasReceivedSnapshot ? (
        <OverlayStatus
          icon="📖"
          message="Connecting to reading tracker..."
        />
      ) : readers.length === 0 ? (
        <OverlayStatus
          icon="📚"
          message="Nobody is reading yet!"
          description="Use !reading to join."
        />
      ) : (
        <ReaderCarousel readers={readers} />
      )}
    </main>
  );
}
