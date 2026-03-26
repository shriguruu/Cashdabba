"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { api } from "@/lib/api";
import type { ActionsResponse } from "@/lib/types";
import ActionCard from "@/components/ActionCard";

export default function ActionsPage() {
  const [data, setData] = useState<ActionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getActions()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Loading actions...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 items-center justify-center text-destructive">
        {error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* Top Action Button */}
      <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
        <Zap className="h-4 w-4" />
        Take Action Now
      </button>

      {/* Action Cards */}
      <div className="space-y-3">
        {data.actions.map((action) => (
          <ActionCard key={action.id} action={action} />
        ))}
      </div>

      {data.actions.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No pending actions
        </div>
      )}
    </div>
  );
}
