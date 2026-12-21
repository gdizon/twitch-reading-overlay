import ReaderCarousel from "../components/ReaderCarousel";
import { mockReaders } from "../data/mockReaders";
import { searchBook } from "../lib/openLibrary";

export default async function OverlayPage() {
  const readers = [];

  for (const reader of mockReaders) {
    const book = await searchBook(
      reader.bookTitle,
      reader.author
    );

    readers.push({
      ...reader,
      coverUrl: book?.coverUrl || null,
      author: book?.author || reader.author,
    });
  }

  return (
    <main className="w-[320px] overflow-hidden rounded-xl bg-[var(--widget-bg)] p-3">
      <header className="mb-3 text-center">
        <h1 className="font-serif text-sm font-semibold text-[var(--widget-heading)]">
          ✧ What Chat Is Reading ✧
        </h1>
      </header>

      <ReaderCarousel
        readers={readers}
        interval={5000}
      />
    </main>
  );
}