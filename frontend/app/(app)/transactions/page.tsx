"use client";

import { useEffect, useState } from "react";
import { ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { api } from "@/lib/api";
import type { Transaction, OCRUploadResponse } from "@/lib/types";
import UploadArea from "@/components/UploadArea";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpload, setLastUpload] = useState<OCRUploadResponse | null>(null);

  const fetchTransactions = () => {
    setLoading(true);
    api
      .getTransactions()
      .then((res) => setTransactions(res.transactions))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleUploadComplete = (result: OCRUploadResponse) => {
    setLastUpload(result);
    fetchTransactions();
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Transactions</h2>

      {/* Upload Section */}
      <div className="rounded-xl bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold">
          Upload Bank Statement
        </h3>
        <div className="flex items-center gap-4">
          <UploadArea onUploadComplete={handleUploadComplete} />
          <p className="text-xs text-muted-foreground">
            Upload a JPEG, PNG, or PDF bank statement. We&apos;ll extract
            transactions automatically.
          </p>
        </div>
        {lastUpload && (
          <div className="mt-3 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
            Parsed {lastUpload.transactions_parsed} transactions. Updated
            balance: ₹{lastUpload.updated_balance.toLocaleString("en-IN")}
          </div>
        )}
      </div>

      {/* Transactions Table */}
      <div className="rounded-xl bg-card">
        {loading ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No transactions yet. Upload a bank statement to get started.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  {tx.transaction_type === "credit" ? (
                    <ArrowUpCircle className="h-5 w-5 shrink-0 text-primary" />
                  ) : (
                    <ArrowDownCircle className="h-5 w-5 shrink-0 text-red-400" />
                  )}
                  <div>
                    <p className="text-sm font-medium">
                      {tx.counterparty_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(tx.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-semibold ${
                      tx.transaction_type === "credit"
                        ? "text-primary"
                        : "text-red-400"
                    }`}
                  >
                    {tx.transaction_type === "credit" ? "+" : "-"}₹
                    {tx.amount.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Bal: ₹{tx.balance_after.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
