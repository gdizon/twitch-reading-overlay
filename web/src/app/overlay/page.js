import ReaderCarousel from "../components/ReaderCarousel";
import { mockReaders } from "../data/mockReaders";

export default function OverlayPage() {
  return (
    <main className="w-[320px] rounded-xl bg-[var(--widget-bg)] p-3">
      <header className="mb-3 text-center">
        <h1 className="font-serif text-sm font-semibold text-[var(--widget-heading)]">
          ✧ What Chat Is Reading ✧
        </h1>
      </header>

      <ReaderCarousel
        readers={mockReaders}
        interval={5000}
      />
    </main>
  );
}