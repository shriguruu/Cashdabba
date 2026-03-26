"use client";

import {
  TrendingUp,
  AlertTriangle,
  PartyPopper,
  BarChart3,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { NewsItem } from "@/lib/types";

const categoryConfig: Record<
  string,
  { icon: React.ElementType; color: string; label: string }
> = {
  price_update: {
    icon: BarChart3,
    label: "Price Update",
    color: "bg-red-500/15 text-red-400 border-red-500/30",
  },
  demand_signal: {
    icon: TrendingUp,
    label: "Demand Signal",
    color: "bg-primary/15 text-primary border-primary/30",
  },
  festival_alert: {
    icon: PartyPopper,
    label: "Festival Alert",
    color: "bg-purple-500/15 text-purple-400 border-purple-500/30",
  },
  market_trend: {
    icon: AlertTriangle,
    label: "Market Trend",
    color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  },
};

export default function NewsCard({ item }: { item: NewsItem }) {
  const config = categoryConfig[item.category] || categoryConfig.market_trend;
  const Icon = config.icon;

  return (
    <div className="rounded-xl bg-card p-4 transition-colors hover:bg-card/80">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0 rounded-lg bg-secondary p-2">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className={config.color}>
              {config.label}
            </Badge>
            <span className="text-[11px] text-muted-foreground">
              {item.time_ago}
            </span>
          </div>
          <h3 className="mt-2 text-sm font-semibold">{item.title}</h3>
          {item.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
              {item.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
