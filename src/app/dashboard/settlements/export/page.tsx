"use client";

import { useEffect, useRef, useState } from "react";

type ExportJobStatus = "pending" | "processing" | "ready" | "failed";

interface ExportJob {
  id: string;
  status: ExportJobStatus;
  progress?: number;
  downloadUrl?: string;
  error?: string;
}

const POLL_INTERVAL_MS = 1000;

export default function SettlementExportPage() {
  const [job, setJob] = useState<ExportJob | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = () => {
    if (pollTimer.current !== null) {
      clearTimeout(pollTimer.current);
      pollTimer.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const pollJob = async (jobId: string) => {
    try {
      const res = await fetch(`/settlements/export/status/${jobId}`);
      if (!res.ok) {
        throw new Error("Failed to check export status");
      }
      const data: ExportJob = await res.json();
      setJob(data);

      if (data.status === "pending" || data.status === "processing") {
        pollTimer.current = setTimeout(() => pollJob(jobId), POLL_INTERVAL_MS);
      }
    } catch (err) {
      setJob({
        id: jobId,
        status: "failed",
        error: err instanceof Error ? err.message : "Export failed",
      });
    }
  };

  const handleExport = async () => {
    stopPolling();
    setIsStarting(true);
    setStartError(null);
    setJob(null);

    try {
      const res = await fetch("/api/settlements/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format: "csv" }),
      });
      if (!res.ok) {
        throw new Error("Failed to start export");
      }
      const data: ExportJob = await res.json();
      setJob(data);

      if (data.status === "pending" || data.status === "processing") {
        pollTimer.current = setTimeout(() => pollJob(data.id), POLL_INTERVAL_MS);
      }
    } catch (err) {
      setStartError(err instanceof Error ? err.message : "Failed to start export");
    } finally {
      setIsStarting(false);
    }
  };

  const isInProgress = job?.status === "pending" || job?.status === "processing";
  const progress = typeof job?.progress === "number" ? Math.max(0, Math.min(100, job.progress)) : null;

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Export Settlements</h1>

      <button
        type="button"
        onClick={handleExport}
        disabled={isStarting || isInProgress}
        className="mt-4 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {isStarting ? "Starting export..." : "Export Settlements"}
      </button>

      {startError && (
        <p role="alert" className="mt-4 text-red-600">
          {startError}
        </p>
      )}

      {isInProgress && (
        <div className="mt-4" role="status" aria-live="polite" aria-label="Export in progress">
          <div className="flex items-center gap-3">
            <span
              className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
              aria-hidden="true"
            />
            <p className="text-sm text-gray-700">
              Generating export{progress !== null ? ` (${progress}%)` : "…"}
            </p>
          </div>
          <div className="mt-3 h-2 w-full max-w-md overflow-hidden rounded bg-gray-200">
            <div
              className="h-full rounded bg-blue-600 transition-all"
              style={{ width: `${progress ?? 10}%` }}
              aria-hidden="true"
            />
          </div>
          <span className="sr-only">
            {progress !== null ? `Export progress ${progress} percent` : "Export in progress"}
          </span>
        </div>
      )}

      {job?.status === "ready" && job.downloadUrl && (
        <div className="mt-4">
          <p className="text-sm text-gray-700">Your export is ready.</p>
          <a
            href={job.downloadUrl}
            download
            className="mt-2 inline-flex rounded bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
          >
            Download export
          </a>
        </div>
      )}

      {job?.status === "failed" && (
        <p role="alert" className="mt-4 text-red-600">
          {job.error ?? "Export failed"}
        </p>
      )}
    </div>
  );
}
