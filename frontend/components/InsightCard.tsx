"use client";

import {
  AlertTriangle,
  XCircle,
  CheckCircle,
  Lightbulb,
  ArrowRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Insight } from "@/lib/types";

const typeConfig: Record<
  string,
  { icon: React.ElementType; color: string; label: string }
> = {
  action: {
    icon: CheckCircle,
    label: "Action",
    color: "bg-primary/15 text-primary border-primary/30",
  },
  warning: {
    icon: AlertTriangle,
    label: "Warning",
    color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  },
  opportunity: {
    icon: Lightbulb,
    label: "Opportunity",
    color: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  },
  critical: {
    icon: XCircle,
    label: "Critical",
    color: "bg-red-500/15 text-red-400 border-red-500/30",
  },
};

const priorityColors: Record<string, string> = {
  urgent: "bg-red-500/15 text-red-400 border-red-500/30",
  moderate: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  low: "bg-green-500/15 text-green-400 border-green-500/30",
};

export default function InsightCard({ insight }: { insight: Insight }) {
  const config = typeConfig[insight.type] || typeConfig.action;
  const Icon = config.icon;

  return (
    <div className="rounded-xl bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">
          <Icon className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="min-w-0 flex-1">
          {/* Badges */}
          <div className="mb-2 flex flex-wrap gap-1.5">
            <Badge variant="outline" className={config.color}>
              {config.label}
            </Badge>
            <Badge
              variant="outline"
              className={
                priorityColors[insight.priority] || priorityColors.moderate
              }
            >
              {insight.priority.charAt(0).toUpperCase() +
                insight.priority.slice(1)}
            </Badge>
          </div>

          {/* Title */}
          <h3 className="text-sm font-semibold">{insight.title}</h3>

          {/* Description */}
          <p className="mt-1 text-sm text-muted-foreground">
            {insight.description}
          </p>

          {/* Savings + Action */}
          <div className="mt-3 flex items-center justify-between">
            {insight.potential_savings ? (
              <span className="text-xs font-medium text-primary">
                Save ₹
                {insight.potential_savings.toLocaleString("en-IN")}
                /mo
              </span>
            ) : (
              <span className="text-xs text-red-400">
                {insight.type === "warning"
                  ? "Cost increase expected"
                  : insight.type === "critical"
                    ? "Urgent action needed"
                    : ""}
              </span>
            )}
            <button className="flex items-center gap-1 text-xs font-medium text-primary">
              Take Action <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
