"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Trash2, Lightbulb, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import type { InsightsResponse } from "@/lib/types";
import InsightCard from "@/components/InsightCard";

export default function InsightsPage() {
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchInsights = () => {
    setLoading(true);
    api
      .getInsights()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await api.refreshInsights();
      setData(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const handleClearCache = async () => {
    try {
      await api.clearInsightsCache();
      fetchInsights();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to clear cache");
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Loading insights...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex h-64 items-center justify-center text-destructive">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Smart Summary */}
      {data?.smart_summary && (
        <div className="rounded-xl bg-card p-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-400" />
            <h2 className="text-base font-semibold">Smart Summary</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            ₹{Math.abs(data.smart_summary.deficit).toLocaleString("en-IN")}{" "}
            deficit with {data.smart_summary.days_to_zero} days to zero. We
            found {data.smart_summary.total_recommendations} actionable
            recommendations to improve your position.
          </p>
          <div className="mt-2 flex gap-4 text-xs">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              {data.smart_summary.urgent_count} urgent
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-yellow-500" />
              {data.smart_summary.moderate_count} moderate
            </span>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2">
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary/80 disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh Insights
        </button>
        <button
          onClick={handleClearCache}
          className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-medium transition-colors hover:bg-secondary/80"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cache
        </button>
      </div>

      {/* Insight Cards */}
      <div className="space-y-3">
        {data?.insights.map((insight) => (
          <InsightCard key={insight.id} insight={insight} />
        ))}
      </div>

      {data?.insights.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          No insights available. Try refreshing.
        </div>
      )}
    </div>
  );
}
