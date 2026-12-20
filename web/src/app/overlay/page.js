import ReaderCard from "../components/ReaderCard";
import { mockReaders } from "../data/mockReaders";

export default function OverlayPage() {
  return (
    <main className="w-full max-w-sm p-4">
      <header className="mb-4 text-center">
        <h1 className="font-serif text-3xl font-bold text-[#594638]">
          The Reading Room
        </h1>

        <p className="mt-1 text-sm text-[#826c59]">
          ✧ Currently reading together ✧
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {mockReaders.map((reader) => (
          <ReaderCard
            key={reader.id}
            reader={reader}
          />
        ))}
      </div>

      <footer className="mt-4 text-center text-xs text-[#826c59]">
        {mockReaders.length} readers · Happy reading ♡
      </footer>
    </main>
  );
}