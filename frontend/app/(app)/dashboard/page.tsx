"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  TrendingDown,
  AlertTriangle,
  CircleDollarSign,
  ArrowUpCircle,
  Plus,
} from "lucide-react";
import { api } from "@/lib/api";
import type { DashboardSummary } from "@/lib/types";
import CashflowChart from "@/components/CashflowChart";
import UploadArea from "@/components/UploadArea";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = () => {
    setLoading(true);
    api
      .getDashboardSummary()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-destructive">
        <p>{error}</p>
        <button onClick={fetchData} className="text-sm text-primary underline">
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      {/* Alert Banner */}
      {data.alert && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
            data.alert.type === "critical"
              ? "bg-red-500/15 text-red-400"
              : "bg-yellow-500/15 text-yellow-400"
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {data.alert.message}
        </div>
      )}

      {/* Recent News Ticker */}
      {data.recent_news.length > 0 && (
        <div className="space-y-2">
          {data.recent_news.slice(0, 3).map((n) => (
            <div
              key={n.id}
              onClick={() => router.push("/news")}
              className="flex cursor-pointer items-start gap-3 rounded-xl bg-card p-3 transition-colors hover:bg-card/80"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{n.title}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Days to Zero + Actions */}
      <div className="flex gap-3">
        <div className="flex-1 rounded-xl bg-card p-4">
          <p className="text-xs text-muted-foreground">Days to Zero</p>
          <p className="mt-1 text-4xl font-bold">{data.days_to_zero}</p>
          <p className="text-xs text-muted-foreground">days remaining</p>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full transition-all ${
                data.days_to_zero <= 3 ? "bg-red-500" : data.days_to_zero <= 7 ? "bg-yellow-500" : "bg-primary"
              }`}
              style={{ width: `${Math.min(100, (data.days_to_zero / 30) * 100)}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <UploadArea onUploadComplete={() => fetchData()} />
          <button
            onClick={() => router.push("/entries")}
            className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-card/80"
          >
            <Plus className="h-6 w-6 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">
              Add Entry
            </span>
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-4 w-4 text-primary" />
            <span className="text-xs">Bank Balance</span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            ₹{data.bank_balance.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TrendingDown className="h-4 w-4 text-red-400" />
            <span className="text-xs">Net Cash Flow</span>
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              data.net_cash_flow < 0 ? "text-red-400" : "text-primary"
            }`}
          >
            {data.net_cash_flow < 0 ? "-" : ""}₹
            {Math.abs(data.net_cash_flow).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CircleDollarSign className="h-4 w-4 text-red-400" />
            <span className="text-xs">Upcoming Expenses</span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            ₹{data.upcoming_expenses_7d.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ArrowUpCircle className="h-4 w-4 text-primary" />
            <span className="text-xs">Expected Income</span>
          </div>
          <p className="mt-2 text-2xl font-bold">
            ₹{data.expected_income_7d.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Cashflow Chart */}
      <div className="rounded-xl bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold">Weekly Cash Flow</h3>
        <CashflowChart />
      </div>
    </div>
  );
}
