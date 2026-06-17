"use client";

import { useState, useEffect, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
}

interface Tier {
  id: string;
  name: string;
  basePricePerSeat: number;
  productId: string;
  product: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

// ─── Icons ────────────────────────────────────────────────────────────────────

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
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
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

function LayersIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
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

// ─── Spinner ─────────────────────────────────────────────────────────────────

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="animate-spin"
    >
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  );
}

// ─── Pill badge ──────────────────────────────────────────────────────────────

const TIER_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Starter:    { bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  Growth:     { bg: "bg-violet-50 dark:bg-violet-500/10",  text: "text-violet-700 dark:text-violet-400",  dot: "bg-violet-500" },
  Enterprise: { bg: "bg-amber-50 dark:bg-amber-500/10",   text: "text-amber-700 dark:text-amber-400",   dot: "bg-amber-500" },
};

function TierBadge({ name }: { name: string }) {
  const colors = TIER_COLORS[name] ?? {
    bg: "bg-indigo-50 dark:bg-indigo-500/10",
    text: "text-indigo-700 dark:text-indigo-400",
    dot: "bg-indigo-500",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${colors.bg} ${colors.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${colors.dot}`} />
      {name}
    </span>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

interface TierFormData {
  name: string;
  basePricePerSeat: string;
  productId: string;
}

interface ModalProps {
  mode: "create" | "edit";
  initialData?: TierFormData & { id?: string };
  products: Product[];
  onClose: () => void;
  onSave: (data: TierFormData, id?: string) => Promise<void>;
}

function TierModal({ mode, initialData, products, onClose, onSave }: ModalProps) {
  const [form, setForm] = useState<TierFormData>({
    name: initialData?.name ?? "",
    basePricePerSeat: initialData?.basePricePerSeat ?? "",
    productId: initialData?.productId ?? (products[0]?.id ?? ""),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setField(field: keyof TierFormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError("Tier name is required."); return; }
    if (!form.basePricePerSeat || isNaN(Number(form.basePricePerSeat)) || Number(form.basePricePerSeat) < 0) {
      setError("Enter a valid base price ≥ 0."); return;
    }
    if (!form.productId) { setError("Select a product."); return; }

    setSaving(true);
    setError(null);
    try {
      await onSave(form, initialData?.id);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  // Close on backdrop click
  function handleBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={handleBackdrop}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
              <LayersIcon />
            </span>
            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
              {mode === "create" ? "New Tier" : "Edit Tier"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            id="modal-close-btn"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
          >
            <XIcon />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Product selector */}
          <div className="space-y-1.5">
            <label htmlFor="tier-product" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              Product
            </label>
            <select
              id="tier-product"
              value={form.productId}
              onChange={(e) => setField("productId", e.target.value)}
              disabled={mode === "edit"}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-indigo-500 dark:disabled:bg-zinc-800/50"
            >
              {products.length === 0 && (
                <option value="">No products yet — create one first</option>
              )}
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {mode === "edit" && (
              <p className="text-[11.5px] text-zinc-400">Product cannot be changed after creation.</p>
            )}
          </div>

          {/* Tier name */}
          <div className="space-y-1.5">
            <label htmlFor="tier-name" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              Tier Name
            </label>
            <input
              id="tier-name"
              type="text"
              placeholder="e.g. Starter, Growth, Enterprise"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
            />
          </div>

          {/* Base price */}
          <div className="space-y-1.5">
            <label htmlFor="tier-price" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              Base Price <span className="font-normal text-zinc-400">(per seat / month)</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13.5px] text-zinc-400">$</span>
              <input
                id="tier-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.basePricePerSeat}
                onChange={(e) => {
                  const v = e.target.value;
                  // Allow empty, integers, or at most 2 decimal places
                  if (v === "" || /^\d*\.?\d{0,2}$/.test(v)) {
                    setField("basePricePerSeat", v);
                  }
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-7 pr-3 text-[13.5px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              id="modal-cancel-btn"
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 shadow-sm transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700/60"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="modal-save-btn"
              disabled={saving || products.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? <Spinner size={14} /> : <CheckIcon />}
              {mode === "create" ? "Create Tier" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirmation ──────────────────────────────────────────────────────

function DeleteConfirm({ tier, onClose, onConfirm }: { tier: Tier; onClose: () => void; onConfirm: () => Promise<void> }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setDeleting(false);
    }
  }

  function handleBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={handleBackdrop}>
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="p-6">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/10">
            <TrashIcon />
          </div>
          <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">Delete tier?</h3>
          <p className="mt-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">{tier.name}</span> from{" "}
            <span className="font-medium text-zinc-700 dark:text-zinc-200">{tier.product.name}</span> will be permanently removed. Any quotes using this tier will be affected.
          </p>

          {error && (
            <div className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              id="delete-cancel-btn"
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700/60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              id="delete-confirm-btn"
              disabled={deleting}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-[13px] font-medium text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:opacity-60"
            >
              {deleting ? <Spinner size={14} /> : <TrashIcon />}
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ hasProducts, onNew }: { hasProducts: boolean; onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 shadow-sm dark:from-indigo-500/10 dark:to-violet-500/10 dark:text-indigo-400">
        <LayersIcon />
      </div>
      <h3 className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-200">No tiers yet</h3>
      <p className="mt-1.5 max-w-xs text-[13px] text-zinc-500 dark:text-zinc-400">
        {hasProducts
          ? "Create your first pricing tier — Starter, Growth, Enterprise, or whatever fits your product."
          : "You need to create a product first before you can add tiers."}
      </p>
      {hasProducts && (
        <button
          type="button"
          id="empty-new-tier-btn"
          onClick={onNew}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
        >
          <PlusIcon /> Add Tier
        </button>
      )}
    </div>
  );
}

// ─── Tier Card ────────────────────────────────────────────────────────────────

function TierCard({
  tier,
  onEdit,
  onDelete,
}: {
  tier: Tier;
  onEdit: (tier: Tier) => void;
  onDelete: (tier: Tier) => void;
}) {
  return (
    <div className="group relative flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-200 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
      {/* Accent strip */}
      <div className="absolute inset-x-0 top-0 h-0.5 rounded-t-2xl bg-gradient-to-r from-indigo-500 to-violet-500 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <TierBadge name={tier.name} />
          <p className="mt-2.5 text-[13px] text-zinc-500 dark:text-zinc-400 truncate">
            {tier.product.name}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <button
            type="button"
            id={`edit-tier-${tier.id}`}
            onClick={() => onEdit(tier)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
            title="Edit tier"
          >
            <EditIcon />
          </button>
          <button
            type="button"
            id={`delete-tier-${tier.id}`}
            onClick={() => onDelete(tier)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
            title="Delete tier"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      {/* Price */}
      <div className="mt-4 flex items-end gap-1">
        <span className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          ${tier.basePricePerSeat.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span className="mb-0.5 text-[12px] text-zinc-400">/ seat / mo</span>
      </div>

      {/* Footer */}
      <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <p className="text-[11px] text-zinc-400">
          Updated {new Date(tier.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        </p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TiersPage() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filterProductId, setFilterProductId] = useState<string>("all");

  const [showModal, setShowModal] = useState(false);
  const [editingTier, setEditingTier] = useState<Tier | null>(null);
  const [deletingTier, setDeletingTier] = useState<Tier | null>(null);

  // ── Data fetching ───────────────────────────────────────────────────────────

  const loadProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    if (!res.ok) throw new Error("Failed to load products.");
    return res.json() as Promise<Product[]>;
  }, []);

  const loadTiers = useCallback(async () => {
    const res = await fetch("/api/tiers");
    if (!res.ok) throw new Error("Failed to load tiers.");
    return res.json() as Promise<Tier[]>;
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, t] = await Promise.all([loadProducts(), loadTiers()]);
      setProducts(p);
      setTiers(t);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [loadProducts, loadTiers]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  async function handleSave(data: TierFormData, id?: string) {
    const url = id ? `/api/tiers/${id}` : "/api/tiers";
    const method = id ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        basePricePerSeat: Number(data.basePricePerSeat),
        productId: data.productId,
      }),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error ?? "Failed to save tier.");
    }

    await refresh();
  }

  async function handleDelete() {
    if (!deletingTier) return;
    const res = await fetch(`/api/tiers/${deletingTier.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error ?? "Failed to delete tier.");
    }
    await refresh();
  }

  function openCreate() {
    setEditingTier(null);
    setShowModal(true);
  }

  function openEdit(tier: Tier) {
    setEditingTier(tier);
    setShowModal(true);
  }

  // ── Derived ──────────────────────────────────────────────────────────────────

  const displayed =
    filterProductId === "all"
      ? tiers
      : tiers.filter((t) => t.productId === filterProductId);

  const groupedByProduct = displayed.reduce<Record<string, { productName: string; tiers: Tier[] }>>(
    (acc, tier) => {
      if (!acc[tier.productId]) {
        acc[tier.productId] = { productName: tier.product.name, tiers: [] };
      }
      acc[tier.productId].tiers.push(tier);
      return acc;
    },
    {}
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Page */}
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        {/* Header */}
        <div className="border-b border-zinc-200 bg-white/80 px-8 py-6 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                  <LayersIcon />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  Tiers
                </h1>
                {!loading && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[12px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {tiers.length}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                Define pricing tiers for each product — e.g. Starter, Growth, Enterprise — with base prices per seat.
              </p>
            </div>

            <button
              type="button"
              id="new-tier-btn"
              onClick={openCreate}
              disabled={products.length === 0 || loading}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PlusIcon />
              New Tier
            </button>
          </div>

          {/* Filter bar */}
          {products.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="filter-all"
                onClick={() => setFilterProductId("all")}
                className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                  filterProductId === "all"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
                }`}
              >
                All Products
              </button>
              {products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  id={`filter-product-${p.id}`}
                  onClick={() => setFilterProductId(p.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                    filterProductId === p.id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-8 py-8">
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Spinner size={24} />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-[14px] text-red-500 dark:text-red-400">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-3 text-[13px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Try again
              </button>
            </div>
          ) : tiers.length === 0 ? (
            <EmptyState hasProducts={products.length > 0} onNew={openCreate} />
          ) : displayed.length === 0 ? (
            <p className="py-24 text-center text-[13px] text-zinc-400">No tiers for this product yet.</p>
          ) : (
            <div className="space-y-10">
              {Object.entries(groupedByProduct).map(([productId, group]) => (
                <section key={productId}>
                  {/* Group header */}
                  <div className="mb-4 flex items-center gap-3">
                    <h2 className="text-[13px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                      {group.productName}
                    </h2>
                    <div className="flex-1 border-t border-zinc-200 dark:border-zinc-800" />
                    <span className="text-[11.5px] text-zinc-400">{group.tiers.length} tier{group.tiers.length !== 1 ? "s" : ""}</span>
                  </div>

                  {/* Cards */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {group.tiers.map((tier) => (
                      <TierCard
                        key={tier.id}
                        tier={tier}
                        onEdit={openEdit}
                        onDelete={setDeletingTier}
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
        <TierModal
          mode={editingTier ? "edit" : "create"}
          initialData={
            editingTier
              ? {
                  id: editingTier.id,
                  name: editingTier.name,
                  basePricePerSeat: String(editingTier.basePricePerSeat),
                  productId: editingTier.productId,
                }
              : undefined
          }
          products={products}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}

      {deletingTier && (
        <DeleteConfirm
          tier={deletingTier}
          onClose={() => setDeletingTier(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
