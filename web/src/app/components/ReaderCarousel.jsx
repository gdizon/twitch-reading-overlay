"use client";

// import { useState, useEffect } from "react";
import { useReaderCarousel } from "../../hooks/useReaderCarousel";
import ReaderCard from "./ReaderCard";

export default function ReaderCarousel({
  readers = [],
  interval = 5000,
}) {
  // const [currentIndex, setCurrentIndex] = useState(0);

  // const readerCount = readers.length;

  // useEffect(() => {
  //   if (readerCount <= 1) return;

  //   const timer = setInterval(() => {
  //     setCurrentIndex(
  //       (previousIndex) => (previousIndex + 1) % readerCount
  //     );
  //   }, interval);

  //   return () => clearInterval(timer);
  // }, [readerCount, interval]);

  const {
    currentReader,
    currentReaderId,
    readerCount,
    activeIndex
  } = useReaderCarousel(readers, interval);

  if (!currentReader || readerCount === 0) {
    return null;
  }

  // const activeIndex = currentIndex % readerCount;
  // const currentReader = readers[activeIndex];

  return (
    <div>
      <div
        key={currentReaderId}
        className="reader-fade"
      >
        <ReaderCard reader={currentReader} />
      </div>

      {/* <div className="mt-2 text-center text-xs text-[var(--widget-muted)]">
        {activeIndex + 1} / {readerCount} readers
      </div> */}

      <div className="mt-2 text-center text-xs text-[var(--widget-muted)]">
        {activeIndex + 1} / {readerCount}{" "}
        {readerCount === 1 ? "reader" : "readers"}
      </div>
    </div>
  );
}