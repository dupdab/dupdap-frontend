'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const ACCEPTED_EXTENSIONS = '.pdf,.jpg,.jpeg,.png';

interface Dispute {
  id: string;
  status: string;
  amount: number;
  currency: string;
  reason: string;
  createdAt: string;
}

interface EvidenceFile {
  id: string;
  name: string;
  size: number;
  type: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DisputeDetailPage() {
  const params = useParams<{ id: string }>();
  const disputeId = params?.id;

  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [files, setFiles] = useState<EvidenceFile[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disputeId) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/disputes/${disputeId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load dispute');
        return res.json();
      })
      .then((data: Dispute) => {
        if (!cancelled) setDispute(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [disputeId]);

  const handleFilesSelected = useCallback(
    async (selected: FileList | null) => {
      if (!selected || selected.length === 0 || !disputeId) return;
      setUploadError(null);
      setSubmitMessage(null);

      const validFiles: File[] = [];
      for (const file of Array.from(selected)) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          setUploadError(
            `"${file.name}" is not a supported file type. Only PDF, JPEG, and PNG are allowed.`
          );
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          setUploadError(`"${file.name}" exceeds the 10 MB size limit.`);
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      setUploading(true);
      try {
        const uploaded: EvidenceFile[] = [];
        for (const file of validFiles) {
          const formData = new FormData();
          formData.append('file', file);
          const res = await fetch(`/api/disputes/${disputeId}/evidence`, {
            method: 'POST',
            body: formData,
          });
          if (!res.ok) {
            throw new Error(`Failed to upload "${file.name}"`);
          }
          const data = await res.json();
          uploaded.push({
            id: data.id ?? `${file.name}-${Date.now()}`,
            name: data.name ?? file.name,
            size: data.size ?? file.size,
            type: data.type ?? file.type,
          });
        }
        setFiles((prev) => [...prev, ...uploaded]);
      } catch (err) {
        setUploadError((err as Error).message);
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
      }
    },
    [disputeId]
  );

  const handleDelete = useCallback(
    async (fileId: string) => {
      if (!disputeId) return;
      setUploadError(null);
      try {
        const res = await fetch(
          `/api/disputes/${disputeId}/evidence/${fileId}`,
          { method: 'DELETE' }
        );
        if (!res.ok) throw new Error('Failed to delete file');
        setFiles((prev) => prev.filter((f) => f.id !== fileId));
      } catch (err) {
        setUploadError((err as Error).message);
      }
    },
    [disputeId]
  );

  const handleSubmit = useCallback(async () => {
    if (!disputeId || files.length === 0) return;
    setSubmitting(true);
    setUploadError(null);
    setSubmitMessage(null);
    try {
      const res = await fetch(`/api/disputes/${disputeId}/evidence/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileIds: files.map((f) => f.id) }),
      });
      if (!res.ok) throw new Error('Failed to submit evidence');
      setSubmitMessage('Evidence submitted successfully.');
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }, [disputeId, files]);

  if (loading) {
    return <div className="p-6">Loading dispute…</div>;
  }

  if (error) {
    return <div className="p-6 text-red-600">{error}</div>;
  }

  if (!dispute) {
    return <div className="p-6">Dispute not found.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dispute {dispute.id}</h1>
        <p className="text-sm text-gray-600">
          Status: {dispute.status} · Amount: {dispute.amount} {dispute.currency} ·
          Reason: {dispute.reason}
        </p>
      </div>

      <section className="border rounded-lg p-4 space-y-4">
        <h2 className="text-lg font-medium">Evidence</h2>
        <p className="text-sm text-gray-600">
          Upload supporting documents (PDF, JPEG, or PNG, up to 10 MB each).
        </p>

        <div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => handleFilesSelected(e.target.files)}
            disabled={uploading}
            aria-label="Upload dispute evidence"
            className="block text-sm"
          />
          {uploading && (
            <p className="text-sm text-gray-500 mt-1">Uploading…</p>
          )}
        </div>

        {uploadError && (
          <p className="text-sm text-red-600" role="alert">
            {uploadError}
          </p>
        )}

        {files.length > 0 && (
          <ul className="divide-y border rounded">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between px-3 py-2 text-sm"
              >
                <span>
                  {file.name}{' '}
                  <span className="text-gray-500">
                    ({formatBytes(file.size)})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(file.id)}
                  className="text-red-600 hover:underline"
                  aria-label={`Delete ${file.name}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={files.length === 0 || submitting}
            className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit evidence'}
          </button>
          {submitMessage && (
            <span className="text-sm text-green-600">{submitMessage}</span>
          )}
        </div>
      </section>
    </div>
  );
}
