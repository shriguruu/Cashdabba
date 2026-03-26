"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import type { DailyExpense, DailyExpenseCreate } from "@/lib/types";

const emptyExpense: DailyExpenseCreate = {
  description: "",
  amount: 0,
};

export default function ExpenseForm() {
  const [existing, setExisting] = useState<DailyExpense[]>([]);
  const [burnRate, setBurnRate] = useState(0);
  const [forms, setForms] = useState<DailyExpenseCreate[]>([
    { ...emptyExpense },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getDailyExpenses()
      .then((res) => {
        setExisting(res.daily_expenses);
        setBurnRate(res.daily_burn_rate);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateForm = (idx: number, updates: Partial<DailyExpenseCreate>) => {
    setForms((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...updates } : f))
    );
  };

  const addForm = () => setForms((prev) => [...prev, { ...emptyExpense }]);

  const removeForm = (idx: number) =>
    setForms((prev) => prev.filter((_, i) => i !== idx));

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const form of forms) {
        if (form.description && form.amount > 0) {
          await api.createDailyExpense(form);
        }
      }
      const res = await api.getDailyExpenses();
      setExisting(res.daily_expenses);
      setBurnRate(res.daily_burn_rate);
      setForms([{ ...emptyExpense }]);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (expense: DailyExpense) => {
    const updated = await api.updateDailyExpense(expense.id, {
      is_active: !expense.is_active,
    });
    setExisting((prev) =>
      prev.map((e) => (e.id === expense.id ? updated : e))
    );
  };

  const handleDelete = async (id: number) => {
    await api.deleteDailyExpense(id);
    setExisting((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Daily Expenses</h3>
        <span className="text-xs text-muted-foreground">
          Burn: ₹{burnRate.toLocaleString("en-IN")}/day
        </span>
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading...</p>
      ) : (
        existing.map((e) => (
          <div
            key={e.id}
            className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2"
          >
            <div className="flex items-center gap-3">
              <Switch
                checked={e.is_active}
                onCheckedChange={() => handleToggle(e)}
              />
              <div>
                <p
                  className={`text-sm font-medium ${!e.is_active ? "text-muted-foreground line-through" : ""}`}
                >
                  {e.description}
                </p>
                <p className="text-xs text-muted-foreground">
                  ₹{e.amount.toLocaleString("en-IN")}/day
                </p>
              </div>
            </div>
            <button
              onClick={() => handleDelete(e.id)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))
      )}

      {forms.map((form, idx) => (
        <div key={idx} className="space-y-3 rounded-xl bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              New Expense #{idx + 1}
            </span>
            {forms.length > 1 && (
              <button
                onClick={() => removeForm(idx)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Description</Label>
              <Input
                placeholder="Gas, ingredients..."
                value={form.description}
                onChange={(e) =>
                  updateForm(idx, { description: e.target.value })
                }
                className="mt-1 bg-secondary"
              />
            </div>
            <div>
              <Label className="text-xs">Amount (₹/day)</Label>
              <Input
                type="number"
                placeholder="500"
                value={form.amount || ""}
                onChange={(e) =>
                  updateForm(idx, { amount: parseFloat(e.target.value) || 0 })
                }
                className="mt-1 bg-secondary"
              />
            </div>
          </div>
        </div>
      ))}

      <div className="flex gap-2">
        <button
          onClick={addForm}
          className="flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Expense
        </button>
        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Save All
        </button>
      </div>
    </div>
  );
}
