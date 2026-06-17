"use client";

import { useState, useEffect, useCallback } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type FeatureAvailability = "INCLUDED" | "ADD_ON" | "NOT_AVAILABLE";
type AddOnPricingModel = "FIXED_MONTHLY" | "PER_SEAT" | "PERCENTAGE";

interface Tier {
  id: string;
  name: string;
  basePricePerSeat: number;
}

interface FeatureTier {
  id: string;
  featureId: string;
  tierId: string;
  availability: FeatureAvailability;
  pricingModel: AddOnPricingModel | null;
  price: number | null;
  tier: Tier;
}

interface Feature {
  id: string;
  name: string;
  productId: string;
  product: { id: string; name: string };
  featureTiers: FeatureTier[];
  createdAt: string;
  updatedAt: string;
}

interface Product {
  id: string;
  name: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const AVAILABILITY_OPTIONS: { value: FeatureAvailability; label: string; description: string; color: string }[] = [
  { value: "INCLUDED", label: "Included", description: "Part of this tier at no extra cost", color: "emerald" },
  { value: "ADD_ON", label: "Paid Add-on", description: "Available for purchase on top of tier price", color: "amber" },
  { value: "NOT_AVAILABLE", label: "Not Available", description: "Not offered at this tier", color: "zinc" },
];

const PRICING_MODEL_OPTIONS: { value: AddOnPricingModel; label: string; hint: string }[] = [
  { value: "FIXED_MONTHLY", label: "Fixed Monthly", hint: "e.g. $200 / month" },
  { value: "PER_SEAT", label: "Per Seat", hint: "e.g. $50 / seat / month" },
  { value: "PERCENTAGE", label: "% of Product Price", hint: "e.g. 10% of tier base" },
];

// ─── Icons ─────────────────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function StarIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="animate-spin">
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  );
}

// ─── Availability Badge ─────────────────────────────────────────────────────────

const AVAIL_STYLES: Record<FeatureAvailability, string> = {
  INCLUDED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  ADD_ON: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  NOT_AVAILABLE: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500",
};
const AVAIL_LABELS: Record<FeatureAvailability, string> = {
  INCLUDED: "Included",
  ADD_ON: "Add-on",
  NOT_AVAILABLE: "N/A",
};
const AVAIL_DOT: Record<FeatureAvailability, string> = {
  INCLUDED: "bg-emerald-500",
  ADD_ON: "bg-amber-500",
  NOT_AVAILABLE: "bg-zinc-400",
};

function AvailBadge({ availability }: { availability: FeatureAvailability }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${AVAIL_STYLES[availability]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${AVAIL_DOT[availability]}`} />
      {AVAIL_LABELS[availability]}
    </span>
  );
}

// ─── Tier Config Row ─────────────────────────────────────────────────────────────
// Inline mini-form to set availability + pricing model for one tier

interface TierConfigRowProps {
  featureId: string;
  ft: FeatureTier;
  onUpdated: (updated: FeatureTier) => void;
}

function TierConfigRow({ featureId, ft, onUpdated }: TierConfigRowProps) {
  const [availability, setAvailability] = useState<FeatureAvailability>(ft.availability);
  const [pricingModel, setPricingModel] = useState<AddOnPricingModel>(ft.pricingModel ?? "FIXED_MONTHLY");
  const [price, setPrice] = useState<string>(ft.price !== null ? String(ft.price) : "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty =
    availability !== ft.availability ||
    (availability === "ADD_ON" && (pricingModel !== ft.pricingModel || price !== String(ft.price ?? "")));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const body: Record<string, unknown> = { availability };
      if (availability === "ADD_ON") {
        body.pricingModel = pricingModel;
        body.price = Number(price);
      }
      const res = await fetch(`/api/features/${featureId}/tiers/${ft.tierId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error((json as { error?: string }).error ?? "Failed to save.");
      }
      const updated: FeatureTier = await res.json();
      onUpdated(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Tier name */}
        <div className="flex items-center gap-2 min-w-[100px]">
          <span className="text-[12px] font-semibold text-zinc-700 dark:text-zinc-300">{ft.tier.name}</span>
          <span className="text-[11px] text-zinc-400">${ft.tier.basePricePerSeat}/seat</span>
        </div>

        {/* Availability selector */}
        <div className="flex gap-1.5 flex-wrap">
          {AVAILABILITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { setAvailability(opt.value); setError(null); }}
              className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-all ${availability === opt.value
                  ? opt.color === "emerald"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-600/40 dark:bg-emerald-500/15 dark:text-emerald-400"
                    : opt.color === "amber"
                      ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-600/40 dark:bg-amber-500/15 dark:text-amber-400"
                      : "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                  : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-400 dark:hover:border-zinc-600"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add-on pricing fields */}
      {availability === "ADD_ON" && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-zinc-500">Pricing Model</label>
            <select
              value={pricingModel}
              onChange={(e) => setPricingModel(e.target.value as AddOnPricingModel)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {PRICING_MODEL_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-zinc-500">
              {pricingModel === "PERCENTAGE" ? "Percentage (%)" : "Amount ($)"}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-zinc-400">
                {pricingModel === "PERCENTAGE" ? "%" : "$"}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={price}
                onChange={(e) => {
                  const v = e.target.value;
                  // Allow empty, integers, or at most 2 decimal places
                  if (v === "" || /^\d*\.?\d{0,2}$/.test(v)) {
                    setPrice(v);
                  }
                }}
                className="w-28 rounded-lg border border-zinc-200 bg-white py-1.5 pl-6 pr-2 text-[12px] text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </div>
          </div>

          <p className="mb-1.5 text-[11px] text-zinc-400">
            {PRICING_MODEL_OPTIONS.find((m) => m.value === pricingModel)?.hint}
          </p>
        </div>
      )}

      {/* Save / error */}
      <div className="mt-3 flex items-center justify-between gap-2">
        {error && <p className="text-[11.5px] text-red-500 dark:text-red-400">{error}</p>}
        {!error && <span />}
        <button
          type="button"
          onClick={save}
          disabled={saving || (!isDirty && !error)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all ${saved
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
              : isDirty
                ? "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.98]"
                : "bg-zinc-100 text-zinc-400 cursor-default dark:bg-zinc-800"
            }`}
        >
          {saving ? <Spinner size={12} /> : saved ? <CheckIcon /> : null}
          {saved ? "Saved" : "Apply"}
        </button>
      </div>
    </div>
  );
}

// ─── Feature Row (expandable) ───────────────────────────────────────────────────

interface FeatureRowProps {
  feature: Feature;
  onEdit: (f: Feature) => void;
  onDelete: (f: Feature) => void;
  onFeatureTierUpdated: (featureId: string, updated: FeatureTier) => void;
}

function FeatureRow({ feature, onEdit, onDelete, onFeatureTierUpdated }: FeatureRowProps) {
  const [expanded, setExpanded] = useState(false);

  const addOnCount = feature.featureTiers.filter((ft) => ft.availability === "ADD_ON").length;
  const includedCount = feature.featureTiers.filter((ft) => ft.availability === "INCLUDED").length;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        {/* Expand toggle */}
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
          aria-label={expanded ? "Collapse" : "Expand"}
        >
          <ChevronDownIcon open={expanded} />
        </button>

        {/* Icon */}
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-400">
          <StarIcon size={16} />
        </div>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="text-left"
          >
            <p className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 truncate hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              {feature.name}
            </p>
          </button>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            {feature.featureTiers.length === 0 ? (
              <span className="text-[12px] text-zinc-400">No tiers configured</span>
            ) : (
              feature.featureTiers.map((ft) => (
                <AvailBadge key={ft.id} availability={ft.availability} />
              ))
            )}
          </div>
        </div>

        {/* Summary chips */}
        <div className="hidden sm:flex items-center gap-2">
          {includedCount > 0 && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              {includedCount} included
            </span>
          )}
          {addOnCount > 0 && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
              {addOnCount} add-on
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            id={`edit-feature-${feature.id}`}
            onClick={() => onEdit(feature)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
            title="Rename feature"
          >
            <EditIcon />
          </button>
          <button
            type="button"
            id={`delete-feature-${feature.id}`}
            onClick={() => onDelete(feature)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-colors dark:hover:bg-red-500/10 dark:hover:text-red-400"
            title="Delete feature"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      {/* Expanded tier config panel */}
      {expanded && (
        <div className="border-t border-zinc-100 px-4 pb-4 pt-3 dark:border-zinc-800">
          {feature.featureTiers.length === 0 ? (
            <p className="text-[13px] text-zinc-400 py-2">
              No tiers exist for <span className="font-medium">{feature.product.name}</span> yet. Create tiers first, then configure availability here.
            </p>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[12px] font-medium text-zinc-500 mb-2">Configure availability per tier:</p>
              {feature.featureTiers.map((ft) => (
                <TierConfigRow
                  key={ft.id}
                  featureId={feature.id}
                  ft={ft}
                  onUpdated={(updated) => onFeatureTierUpdated(feature.id, updated)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Feature Modal (create / rename) ───────────────────────────────────────────

interface FeatureModalProps {
  mode: "create" | "edit";
  initialName?: string;
  id?: string;
  products: Product[];
  defaultProductId?: string;
  onClose: () => void;
  onSave: (name: string, productId: string, id?: string) => Promise<void>;
}

function FeatureModal({ mode, initialName = "", id, products, defaultProductId, onClose, onSave }: FeatureModalProps) {
  const [name, setName] = useState(initialName);
  const [productId, setProductId] = useState(defaultProductId ?? products[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Feature name is required."); return; }
    if (!productId) { setError("Select a product."); return; }
    setSaving(true); setError(null);
    try {
      await onSave(name.trim(), productId, id);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400">
              <StarIcon size={18} />
            </span>
            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
              {mode === "create" ? "New Feature" : "Rename Feature"}
            </h2>
          </div>
          <button type="button" onClick={onClose} id="modal-close-btn" className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors dark:hover:bg-zinc-800 dark:hover:text-zinc-300">
            <XIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === "create" && (
            <div className="space-y-1.5">
              <label htmlFor="feature-product" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Product</label>
              <select
                id="feature-product"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="feature-name" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Feature Name</label>
            <input
              id="feature-name"
              type="text"
              autoFocus
              placeholder="e.g. Single Sign-On, Custom Reports…"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null); }}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
            />
            {mode === "create" && (
              <p className="text-[11.5px] text-zinc-400">
                Tier availability configs will be auto-created. Set them inline after creation.
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} id="modal-cancel-btn" className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 shadow-sm transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700/60">
              Cancel
            </button>
            <button type="submit" id="modal-save-btn" disabled={saving || products.length === 0} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-60">
              {saving ? <Spinner size={14} /> : <CheckIcon />}
              {mode === "create" ? "Create Feature" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirm ─────────────────────────────────────────────────────────────

function DeleteConfirm({ feature, onClose, onConfirm }: { feature: Feature; onClose: () => void; onConfirm: () => Promise<void> }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true); setError(null);
    try { await onConfirm(); onClose(); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : "Error"); setDeleting(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="p-6">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-500/10">
            <TrashIcon />
          </div>
          <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">Delete feature?</h3>
          <p className="mt-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">{feature.name}</span> and all its tier configurations will be permanently removed.
          </p>
          {error && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} id="delete-cancel-btn" className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700/60">Cancel</button>
            <button type="button" onClick={handleDelete} id="delete-confirm-btn" disabled={deleting} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-[13px] font-medium text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:opacity-60">
              {deleting ? <Spinner size={14} /> : <TrashIcon />} Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────────

function EmptyState({ hasProducts, onNew }: { hasProducts: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-28 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50 text-violet-500 shadow-sm dark:from-violet-500/10 dark:to-indigo-500/10 dark:text-violet-400">
        <StarIcon size={28} />
      </div>
      <h3 className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-200">No features yet</h3>
      <p className="mt-1.5 max-w-xs text-[13px] text-zinc-500 dark:text-zinc-400">
        {hasProducts
          ? "Add features to your products — like Single Sign-On, Custom Reports, or API Access. Then configure how they're priced per tier."
          : "Create a product first, then come back to add features."}
      </p>
      {hasProducts && (
        <button type="button" id="empty-new-feature-btn" onClick={onNew} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]">
          <PlusIcon /> Add Feature
        </button>
      )}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function FeaturesPage() {
  const [features, setFeatures] = useState<Feature[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterProductId, setFilterProductId] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingFeature, setEditingFeature] = useState<Feature | null>(null);
  const [deletingFeature, setDeletingFeature] = useState<Feature | null>(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [pr, fr] = await Promise.all([fetch("/api/products"), fetch("/api/features")]);
      if (!pr.ok) throw new Error("Failed to load products.");
      if (!fr.ok) throw new Error("Failed to load features.");
      const [p, f] = await Promise.all([pr.json(), fr.json()]);
      setProducts(p);
      setFeatures(f);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // ── Handlers ──────────────────────────────────────────────────────────────────

  async function handleSave(name: string, productId: string, id?: string) {
    const url = id ? `/api/features/${id}` : "/api/features";
    const method = id ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, productId }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error((json as { error?: string }).error ?? "Failed to save feature.");
    }
    await refresh();
  }

  async function handleDelete() {
    if (!deletingFeature) return;
    const res = await fetch(`/api/features/${deletingFeature.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error((json as { error?: string }).error ?? "Failed to delete feature.");
    }
    await refresh();
  }

  function handleFeatureTierUpdated(featureId: string, updated: FeatureTier) {
    setFeatures((prev) =>
      prev.map((f) =>
        f.id !== featureId
          ? f
          : {
            ...f,
            featureTiers: f.featureTiers.map((ft) =>
              ft.tierId === updated.tierId ? { ...ft, ...updated } : ft
            ),
          }
      )
    );
  }

  function openCreate() { setEditingFeature(null); setShowModal(true); }
  function openEdit(f: Feature) { setEditingFeature(f); setShowModal(true); }

  // ── Filtered / grouped ───────────────────────────────────────────────────────

  const filtered = filterProductId === "all" ? features : features.filter((f) => f.productId === filterProductId);

  const grouped = filtered.reduce<Record<string, { productName: string; features: Feature[] }>>((acc, f) => {
    if (!acc[f.productId]) acc[f.productId] = { productName: f.product.name, features: [] };
    acc[f.productId].features.push(f);
    return acc;
  }, {});

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        {/* Header */}
        <div className="border-b border-zinc-200 bg-white/80 px-8 py-6 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm">
                  <StarIcon size={18} />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Features</h1>
                {!loading && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[12px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {features.length}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                Manage features per product and configure availability per tier — included, paid add-on, or not available.
              </p>
            </div>

            <button
              type="button"
              id="new-feature-btn"
              onClick={openCreate}
              disabled={products.length === 0 || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PlusIcon /> New Feature
            </button>
          </div>

          {/* Product filter */}
          {products.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" id="filter-all" onClick={() => setFilterProductId("all")} className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${filterProductId === "all" ? "bg-indigo-600 text-white shadow-sm" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"}`}>
                All Products
              </button>
              {products.map((p) => (
                <button key={p.id} type="button" id={`filter-product-${p.id}`} onClick={() => setFilterProductId(p.id)} className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${filterProductId === p.id ? "bg-indigo-600 text-white shadow-sm" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"}`}>
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="border-b border-zinc-100 bg-white/60 px-8 py-2.5 dark:border-zinc-800/60 dark:bg-zinc-900/40">
          <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-zinc-500">
            <span className="font-medium text-zinc-400 uppercase tracking-wide text-[10.5px]">Availability:</span>
            {AVAILABILITY_OPTIONS.map((opt) => (
              <span key={opt.value} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${AVAIL_DOT[opt.value]}`} />
                {opt.label} — {opt.description}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="px-8 py-8">
          {loading ? (
            <div className="flex items-center justify-center py-32"><Spinner size={24} /></div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-[14px] text-red-500 dark:text-red-400">{error}</p>
              <button type="button" onClick={refresh} className="mt-3 text-[13px] font-medium text-indigo-600 hover:underline dark:text-indigo-400">Try again</button>
            </div>
          ) : features.length === 0 ? (
            <EmptyState hasProducts={products.length > 0} onNew={openCreate} />
          ) : filtered.length === 0 ? (
            <p className="py-24 text-center text-[13px] text-zinc-400">No features for this product yet.</p>
          ) : (
            <div className="space-y-10">
              {Object.entries(grouped).map(([productId, group]) => (
                <section key={productId}>
                  <div className="mb-4 flex items-center gap-3">
                    <h2 className="text-[13px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{group.productName}</h2>
                    <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800" />
                    <span className="text-[11.5px] text-zinc-400">{group.features.length} feature{group.features.length !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="space-y-2">
                    {group.features.map((feature) => (
                      <FeatureRow
                        key={feature.id}
                        feature={feature}
                        onEdit={openEdit}
                        onDelete={setDeletingFeature}
                        onFeatureTierUpdated={handleFeatureTierUpdated}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showModal && (
        <FeatureModal
          mode={editingFeature ? "edit" : "create"}
          initialName={editingFeature?.name}
          id={editingFeature?.id}
          products={products}
          defaultProductId={filterProductId !== "all" ? filterProductId : products[0]?.id}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}

      {deletingFeature && (
        <DeleteConfirm
          feature={deletingFeature}
          onClose={() => setDeletingFeature(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
