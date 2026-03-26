"use client";

import { useState } from "react";
import PayableForm from "@/components/PayableForm";
import ReceivableForm from "@/components/ReceivableForm";
import ExpenseForm from "@/components/ExpenseForm";

const tabs = ["Payables", "Receivables", "Daily Expenses"] as const;

export default function EntriesPage() {
  const [active, setActive] = useState<(typeof tabs)[number]>("Payables");

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Manage Entries</h2>

      {/* Tab Switcher */}
      <div className="flex rounded-xl bg-card p-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActive(tab)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              active === tab
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {active === "Payables" && <PayableForm />}
      {active === "Receivables" && <ReceivableForm />}
      {active === "Daily Expenses" && <ExpenseForm />}
    </div>
  );
}
