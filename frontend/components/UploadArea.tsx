"use client";

import { useState, useRef } from "react";
import { Camera, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { OCRUploadResponse } from "@/lib/types";

interface Props {
  onUploadComplete?: (result: OCRUploadResponse) => void;
}

export default function UploadArea({ onUploadComplete }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError("");
    setUploading(true);
    try {
      const result = await api.uploadOCR(file);
      onUploadComplete?.(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-card p-4 text-center transition-colors hover:border-primary/50 hover:bg-card/80 disabled:opacity-50"
      >
        {uploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        ) : (
          <Camera className="h-6 w-6 text-primary" />
        )}
        <span className="text-xs font-medium text-muted-foreground">
          {uploading ? "Processing..." : "Scan Bill"}
        </span>
      </button>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
