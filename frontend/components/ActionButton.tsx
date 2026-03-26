"use client";

import { useState } from "react";
import { Zap, Check, Loader2 } from "lucide-react";

interface Props {
  label: string;
  onAction: () => Promise<void>;
}

export default function ActionButton({ label, onAction }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  const handleClick = async () => {
    if (state !== "idle") return;
    setState("loading");
    try {
      await onAction();
      setState("done");
    } catch {
      setState("idle");
    }
  };

  if (state === "done") {
    return (
      <button
        disabled
        className="flex items-center gap-1.5 rounded-lg bg-primary/20 px-3 py-1.5 text-xs font-medium text-primary transition-all"
      >
        <Check className="h-3.5 w-3.5" />
        Action Taken
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={state === "loading"}
      className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50"
    >
      {state === "loading" ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Zap className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}
