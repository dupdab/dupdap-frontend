"use client";

import { useRef, useState } from "react";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const ACCEPT_ATTR = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

export interface DisputeEvidenceUploadProps {
  disputeId: string;
  onUpload?: (disputeId: string, file: File) => Promise<void>;
  onDelete?: (disputeId: string, fileId: string) => Promise<void>;
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DisputeEvidenceUpload({
  disputeId,
  onUpload,
  onDelete,
}: DisputeEvidenceUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const uploadFile = async (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(`${file.name}: only PDF, JPEG, and PNG files are allowed.`);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`${file.name}: file exceeds the 10 MB limit.`);
      return;
    }
    setError(null);
    setUploading(true);
    try {
      if (onUpload) {
        await onUpload(disputeId, file);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`/api/disputes/${disputeId}/evidence`, {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          throw new Error(`Upload failed (${res.status})`);
        }
      }
      setFiles((prev) => [
        ...prev,
        { id: `${file.name}-${Date.now()}`, name: file.name, size: file.size },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected) return;
    for (const file of Array.from(selected)) {
      await uploadFile(file);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleDelete = async (fileId: string) => {
    try {
      if (onDelete) {
        await onDelete(disputeId, fileId);
      } else {
        const res = await fetch(
          `/api/disputes/${disputeId}/evidence/${encodeURIComponent(fileId)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          throw new Error(`Delete failed (${res.status})`);
        }
      }
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  return (
    <section className="rounded-lg border border-gray-200 p-4">
      <h3 className="mb-2 text-sm font-semibold">Dispute Evidence</h3>
      <p className="mb-3 text-xs text-gray-500">
        Attach proof to support your dispute. Accepted formats: PDF, JPEG, PNG
        (max 10 MB each).
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        multiple
        disabled={uploading}
        onChange={handleChange}
        aria-label="Upload dispute evidence"
        className="block w-full text-sm"
      />
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between rounded border border-gray-100 px-3 py-2 text-sm"
            >
              <span className="truncate">
                {file.name}{" "}
                <span className="text-xs text-gray-500">
                  ({formatSize(file.size)})
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleDelete(file.id)}
                className="ml-3 text-xs text-red-600 hover:underline"
                aria-label={`Delete ${file.name}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
