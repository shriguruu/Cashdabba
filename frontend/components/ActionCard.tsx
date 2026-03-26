"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import ActionButton from "./ActionButton";
import type { Action } from "@/lib/types";
import { api } from "@/lib/api";

interface Props {
  action: Action;
}

const priorityColors: Record<string, string> = {
  High: "bg-red-500/15 text-red-400 border-red-500/30",
  Medium: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  Low: "bg-green-500/15 text-green-400 border-green-500/30",
};

const categoryColors: Record<string, string> = {
  "Pay Now": "bg-red-500/15 text-red-400 border-red-500/30",
  "Can Delay": "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  "Low Priority": "bg-green-500/15 text-green-400 border-green-500/30",
};

function FactorBar({ label, value }: { label: string; value: number }) {
  const color =
    value >= 70
      ? "bg-red-500"
      : value >= 40
        ? "bg-yellow-500"
        : "bg-primary";
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-xs text-muted-foreground">
        {label}
      </span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
        <div
          className={`h-full rounded-full ${color} transition-all`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-8 text-right text-xs text-muted-foreground">
        {value}%
      </span>
    </div>
  );
}

export default function ActionCard({ action }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [delayed, setDelayed] = useState(false);

  const dueDate = new Date(action.due_date).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });

  return (
    <div className="rounded-xl bg-card p-4 transition-all">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={
              priorityColors[action.priority_label] || priorityColors["Medium"]
            }
          >
            {action.priority_label}
          </Badge>
          <Badge
            variant="outline"
            className={
              categoryColors[action.recommendation] || categoryColors["Can Delay"]
            }
          >
            {action.recommendation}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <HelpCircle className="h-4 w-4 text-muted-foreground" />
          <button onClick={() => setExpanded(!expanded)}>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>
      </div>

      {/* Name + Amount */}
      <h3 className="mt-2 text-base font-semibold">{action.name}</h3>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-bold">
          ₹{action.amount.toLocaleString("en-IN")}
        </span>
        <span className="text-xs text-muted-foreground">Due: {dueDate}</span>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="mt-4 space-y-4">
          {/* Reasoning */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Reasoning
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {action.reasoning}
            </p>
          </div>

          {/* Decision Factors */}
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Decision Factors
            </p>
            <div className="space-y-2">
              <FactorBar label="Urgency" value={action.factors.urgency} />
              <FactorBar
                label="Penalty Risk"
                value={action.factors.penalty_risk}
              />
              <FactorBar
                label="Cash Avail."
                value={action.factors.cash_availability}
              />
              <FactorBar
                label="Flexibility"
                value={action.factors.flexibility}
              />
            </div>
          </div>
        </div>
      )}

      {/* Action Button */}
      {action.status !== "paid" && !delayed && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1">
            <ActionButton
              label={`Pay ₹${action.amount.toLocaleString("en-IN")} Now`}
              onAction={async () => {
                await api.takeAction(action.id);
              }}
            />
          </div>
          <button
            onClick={async () => {
              await api.delayAction(action.id);
              setDelayed(true);
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary"
          >
            Delay
          </button>
        </div>
      )}

      {delayed && (
        <p className="mt-3 text-xs text-yellow-400">Delayed by 7 days</p>
      )}

      {action.status === "paid" && (
        <p className="mt-3 text-xs text-primary">Paid</p>
      )}
    </div>
  );
}
