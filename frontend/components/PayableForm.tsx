"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import type { Payable, PayableCreate } from "@/lib/types";

const emptyPayable: PayableCreate = {
  name: "",
  amount: 0,
  due_date: "",
  category: "general",
  penalty_risk: 50,
  operational_importance: 50,
  flexibility: 50,
  is_recurring: false,
  recurrence_interval: null,
};

export default function PayableForm() {
  const [existing, setExisting] = useState<Payable[]>([]);
  const [forms, setForms] = useState<PayableCreate[]>([{ ...emptyPayable }]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getPayables()
      .then((res) => setExisting(res.payables))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const updateForm = (idx: number, updates: Partial<PayableCreate>) => {
    setForms((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...updates } : f))
    );
  };

  const addForm = () => setForms((prev) => [...prev, { ...emptyPayable }]);

  const removeForm = (idx: number) =>
    setForms((prev) => prev.filter((_, i) => i !== idx));

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const form of forms) {
        if (form.name && form.amount > 0 && form.due_date) {
          await api.createPayable(form);
        }
      }
      const res = await api.getPayables();
      setExisting(res.payables);
      setForms([{ ...emptyPayable }]);
    } catch {
      // error handled silently
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deletePayable(id);
    setExisting((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">Payables</h3>

      {/* Existing */}
      {loading ? (
        <p className="text-xs text-muted-foreground">Loading...</p>
      ) : (
        existing.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2"
          >
            <div>
              <p className="text-sm font-medium">{p.name}</p>
              <p className="text-xs text-muted-foreground">
                ₹{p.amount.toLocaleString("en-IN")} - Due{" "}
                {new Date(p.due_date).toLocaleDateString("en-IN")}
              </p>
            </div>
            <button
              onClick={() => handleDelete(p.id)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))
      )}

      {/* New Forms */}
      {forms.map((form, idx) => (
        <div key={idx} className="space-y-3 rounded-xl bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              New Payable #{idx + 1}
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
              <Label className="text-xs">Name</Label>
              <Input
                placeholder="Rent, Salary..."
                value={form.name}
                onChange={(e) => updateForm(idx, { name: e.target.value })}
                className="mt-1 bg-secondary"
              />
            </div>
            <div>
              <Label className="text-xs">Amount (₹)</Label>
              <Input
                type="number"
                placeholder="5000"
                value={form.amount || ""}
                onChange={(e) =>
                  updateForm(idx, { amount: parseFloat(e.target.value) || 0 })
                }
                className="mt-1 bg-secondary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Due Date</Label>
              <Input
                type="date"
                value={form.due_date}
                onChange={(e) => updateForm(idx, { due_date: e.target.value })}
                className="mt-1 bg-secondary"
              />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Input
                placeholder="rent, salary..."
                value={form.category}
                onChange={(e) => updateForm(idx, { category: e.target.value })}
                className="mt-1 bg-secondary"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">
              Penalty Risk: {form.penalty_risk}
            </Label>
            <Slider
              value={[form.penalty_risk || 50]}
              onValueChange={([v]) => updateForm(idx, { penalty_risk: v })}
              max={100}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-xs">
              Operational Importance: {form.operational_importance}
            </Label>
            <Slider
              value={[form.operational_importance || 50]}
              onValueChange={([v]) =>
                updateForm(idx, { operational_importance: v })
              }
              max={100}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label className="text-xs">Flexibility: {form.flexibility}</Label>
            <Slider
              value={[form.flexibility || 50]}
              onValueChange={([v]) => updateForm(idx, { flexibility: v })}
              max={100}
              step={1}
              className="mt-2"
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              checked={form.is_recurring}
              onCheckedChange={(v) => updateForm(idx, { is_recurring: v })}
            />
            <Label className="text-xs">Recurring</Label>
          </div>

          {form.is_recurring && (
            <div>
              <Label className="text-xs">Recurrence Interval</Label>
              <Input
                placeholder="monthly, weekly..."
                value={form.recurrence_interval || ""}
                onChange={(e) =>
                  updateForm(idx, { recurrence_interval: e.target.value })
                }
                className="mt-1 bg-secondary"
              />
            </div>
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <button
          onClick={addForm}
          className="flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Payable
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
