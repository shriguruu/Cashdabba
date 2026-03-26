"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Save, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import type { Receivable, ReceivableCreate } from "@/lib/types";

const emptyReceivable: ReceivableCreate = {
  source: "",
  amount: 0,
  expected_date: "",
  confidence: 0.8,
};

export default function ReceivableForm() {
  const [existing, setExisting] = useState<Receivable[]>([]);
  const [forms, setForms] = useState<ReceivableCreate[]>([
    { ...emptyReceivable },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getReceivables()
      .then((res) => setExisting(res.receivables))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateForm = (idx: number, updates: Partial<ReceivableCreate>) => {
    setForms((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...updates } : f))
    );
  };

  const addForm = () =>
    setForms((prev) => [...prev, { ...emptyReceivable }]);

  const removeForm = (idx: number) =>
    setForms((prev) => prev.filter((_, i) => i !== idx));

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const form of forms) {
        if (form.source && form.amount > 0 && form.expected_date) {
          await api.createReceivable(form);
        }
      }
      const res = await api.getReceivables();
      setExisting(res.receivables);
      setForms([{ ...emptyReceivable }]);
    } catch {
      // silent
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteReceivable(id);
    setExisting((prev) => prev.filter((r) => r.id !== id));
  };

  const handleMarkReceived = async (id: number) => {
    await api.markReceived(id);
    setExisting((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "received" as const } : r))
    );
  };

  const statusColors: Record<string, string> = {
    pending: "text-yellow-400",
    received: "text-primary",
    overdue: "text-red-400",
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Receivables</h3>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading...</p>
      ) : (
        existing.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2"
          >
            <div>
              <p className="text-sm font-medium">{r.source}</p>
              <p className="text-xs text-muted-foreground">
                ₹{r.amount.toLocaleString("en-IN")} -{" "}
                <span className={statusColors[r.status] || ""}>
                  {r.status}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {r.status === "pending" && (
                <button
                  onClick={() => handleMarkReceived(r.id)}
                  className="text-primary hover:text-primary/80"
                  title="Mark received"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => handleDelete(r.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))
      )}

      {forms.map((form, idx) => (
        <div key={idx} className="space-y-3 rounded-xl bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              New Receivable #{idx + 1}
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
              <Label className="text-xs">Source</Label>
              <Input
                placeholder="Client name..."
                value={form.source}
                onChange={(e) => updateForm(idx, { source: e.target.value })}
                className="mt-1 bg-secondary"
              />
            </div>
            <div>
              <Label className="text-xs">Amount (₹)</Label>
              <Input
                type="number"
                placeholder="8000"
                value={form.amount || ""}
                onChange={(e) =>
                  updateForm(idx, { amount: parseFloat(e.target.value) || 0 })
                }
                className="mt-1 bg-secondary"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Expected Date</Label>
            <Input
              type="date"
              value={form.expected_date}
              onChange={(e) =>
                updateForm(idx, { expected_date: e.target.value })
              }
              className="mt-1 bg-secondary"
            />
          </div>

          <div>
            <Label className="text-xs">
              Confidence: {Math.round((form.confidence || 0.8) * 100)}%
            </Label>
            <Slider
              value={[Math.round((form.confidence || 0.8) * 100)]}
              onValueChange={([v]) =>
                updateForm(idx, { confidence: v / 100 })
              }
              max={100}
              step={1}
              className="mt-2"
            />
          </div>
        </div>
      ))}

      <div className="flex gap-2">
        <button
          onClick={addForm}
          className="flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Receivable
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
