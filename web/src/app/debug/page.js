"use client";

import {
  useReaders,
  CONNECTION_STATUS,
} from "../../hooks/useReaders";

const STATUS_COLORS = {
  [CONNECTION_STATUS.CONNECTING]:
    "bg-yellow-100 text-yellow-800",

  [CONNECTION_STATUS.CONNECTED]:
    "bg-green-100 text-green-800",

  [CONNECTION_STATUS.DISCONNECTED]:
    "bg-gray-100 text-gray-800",

  [CONNECTION_STATUS.RECONNECTING]:
    "bg-orange-100 text-orange-800",

  [CONNECTION_STATUS.ERROR]:
    "bg-red-100 text-red-800",
};

export default function DebugPage() {
  const {
    readers,
    connectionStatus,
    error,
    hasReceivedSnapshot,
    isConnected,
  } = useReaders();

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold">
            Reading Tracker Debug
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Real-time Socket.IO connection monitor
          </p>
        </header>
        <section className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">
                Connection Status
            </h2>

            <div className="flex items-center gap-3">
                <span
                    className={`rounded-full px-3 py-1 text-sm font-medium ${
                    STATUS_COLORS[connectionStatus] ||
                    "bg-gray-100 text-gray-800"
                    }`}
                >
                    {connectionStatus}
                </span>

                <span className="text-sm text-slate-500">
                    {isConnected
                        ? "Connected to backend"
                        : "Not connected to backend"}
                </span>
            </div>

            <p className="mt-3 text-sm">
                Initial snapshot received:{" "}
                <strong>
                    {hasReceivedSnapshot ? "Yes" : "No"}
                </strong>
            </p>

            {error && (
                <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
                Active Readers
            </h2>

            <p className="mt-2 text-4xl font-bold">
                {hasReceivedSnapshot ? readers.length : "—"}
            </p>

            <p className="mt-2 text-sm text-slate-500">
                {hasReceivedSnapshot
                    ? "Latest active reader count from the backend"
                    : "Waiting for current reader data"}
            </p>
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">
                Reader List
            </h2>

            {!hasReceivedSnapshot && (
                <p className="mb-3 text-sm text-amber-700">
                    Waiting for current reader data.
                    Any displayed readers may be outdated.
                </p>
            )}

            {readers.length === 0 ? (
                <p className="text-sm text-slate-500">
                    {hasReceivedSnapshot
                        ? "No active readers."
                        : "No reader data received yet."}
                </p>
            ) : (
                <div className="space-y-3">
                    {readers.map((reader) => (
                        <article
                            key={reader.id}
                            className="rounded-lg border border-slate-200 p-4"
                        >
                            <p className="text-sm text-slate-500">
                                @{reader.username}
                            </p>

                            <h3 className="font-semibold">
                                {reader.bookTitle}
                            </h3>

                            <p className="text-sm text-slate-600">
                                {reader.author || "Unknown author"}
                            </p>

                            <div className="mt-3 text-sm">
                                {reader.progressType === "page" && (
                                    <p>
                                        Page {reader.currentPage ?? "—"}
                                        {reader.totalPages != null &&
                                        ` / ${reader.totalPages}`}
                                    </p>
                                )}

                                {reader.progressType === "chapter" && (
                                    <p>
                                        Chapter {reader.currentChapter ?? "—"}
                                        {reader.totalChapters != null &&
                                        ` / ${reader.totalChapters}`}
                                    </p>
                                )}

                                {!reader.progressType && (
                                    <p>No reading progress recorded.</p>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
        <section className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">
                Raw Reader Data
            </h2>

            <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                {JSON.stringify({ readers }, null, 2)}
            </pre>
        </section>
      </div>
    </main>
  );
}