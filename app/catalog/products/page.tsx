"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    tiers: number;
    features: number;
  };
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

function BoxIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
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

// ─── Product Modal ────────────────────────────────────────────────────────────

interface ProductModalProps {
  mode: "create" | "edit";
  initialName?: string;
  id?: string;
  onClose: () => void;
  onSave: (name: string, id?: string) => Promise<void>;
}

function ProductModal({ mode, initialName = "", id, onClose, onSave }: ProductModalProps) {
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Product name is required."); return; }

    setSaving(true);
    setError(null);
    try {
      await onSave(name.trim(), id);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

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
              <BoxIcon />
            </span>
            <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
              {mode === "create" ? "New Product" : "Rename Product"}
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="product-name" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              autoFocus
              placeholder="e.g. Analytics Platform, CRM Suite…"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null); }}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
            />
            <p className="text-[11.5px] text-zinc-400">
              This is the top-level product your client sells. Tiers and features are added separately.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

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
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? <Spinner size={14} /> : <CheckIcon />}
              {mode === "create" ? "Create Product" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Delete Confirmation ──────────────────────────────────────────────────────

function DeleteConfirm({
  product,
  onClose,
  onConfirm,
}: {
  product: Product;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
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

  const hasDependents = product._count.tiers > 0 || product._count.features > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={handleBackdrop}
    >
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="p-6">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500 dark:bg-red-500/10">
            <TrashIcon />
          </div>
          <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">Delete product?</h3>
          <p className="mt-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">{product.name}</span> will be permanently removed.
          </p>

          {hasDependents && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 dark:border-amber-500/20 dark:bg-amber-500/10">
              <p className="text-[12.5px] font-medium text-amber-700 dark:text-amber-400">This will also delete:</p>
              <ul className="mt-1 space-y-0.5 text-[12.5px] text-amber-600 dark:text-amber-400/80">
                {product._count.tiers > 0 && (
                  <li>· {product._count.tiers} tier{product._count.tiers !== 1 ? "s" : ""}</li>
                )}
                {product._count.features > 0 && (
                  <li>· {product._count.features} feature{product._count.features !== 1 ? "s" : ""}</li>
                )}
              </ul>
            </div>
          )}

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

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-28 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 shadow-sm dark:from-indigo-500/10 dark:to-violet-500/10 dark:text-indigo-400">
        <BoxIcon />
      </div>
      <h3 className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-200">No products yet</h3>
      <p className="mt-1.5 max-w-xs text-[13px] text-zinc-500 dark:text-zinc-400">
        Start by creating your first product. You can add tiers and features to it once it's set up.
      </p>
      <button
        type="button"
        id="empty-new-product-btn"
        onClick={onNew}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
      >
        <PlusIcon /> Create Product
      </button>
    </div>
  );
}

// ─── Product Row ──────────────────────────────────────────────────────────────

function ProductRow({
  product,
  onEdit,
  onDelete,
}: {
  product: Product;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
}) {
  return (
    <div className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm transition-all duration-200 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
      {/* Icon */}
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 dark:from-indigo-500/10 dark:to-violet-500/10 dark:text-indigo-400">
        <BoxIcon />
      </div>

      {/* Name + meta */}
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">{product.name}</p>
        <div className="mt-1 flex items-center gap-3">
          <span className="flex items-center gap-1 text-[12px] text-zinc-400">
            <LayersIcon />
            {product._count.tiers} tier{product._count.tiers !== 1 ? "s" : ""}
          </span>
          <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <span className="flex items-center gap-1 text-[12px] text-zinc-400">
            <StarIcon />
            {product._count.features} feature{product._count.features !== 1 ? "s" : ""}
          </span>
          <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <span className="text-[12px] text-zinc-400">
            Created {new Date(product.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
      </div>

      {/* Quick links */}
      <div className="flex items-center gap-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        <Link
          href={`/catalog/tiers?productId=${product.id}`}
          id={`view-tiers-${product.id}`}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[12px] font-medium text-zinc-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
        >
          <LayersIcon />
          Tiers
          <ArrowRightIcon />
        </Link>
        <Link
          href={`/catalog/features?productId=${product.id}`}
          id={`view-features-${product.id}`}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[12px] font-medium text-zinc-600 transition-colors hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:border-violet-500/30 dark:hover:bg-violet-500/10 dark:hover:text-violet-400"
        >
          <StarIcon />
          Features
          <ArrowRightIcon />
        </Link>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          id={`edit-product-${product.id}`}
          onClick={() => onEdit(product)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
          title="Rename product"
        >
          <EditIcon />
        </button>
        <button
          type="button"
          id={`delete-product-${product.id}`}
          onClick={() => onDelete(product)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
          title="Delete product"
        >
          <TrashIcon />
        </button>
      </div>
    </div>
  );
}

// ─── Stats Bar ────────────────────────────────────────────────────────────────

function StatsBar({ products }: { products: Product[] }) {
  const totalTiers = products.reduce((s, p) => s + p._count.tiers, 0);
  const totalFeatures = products.reduce((s, p) => s + p._count.features, 0);

  return (
    <div className="grid grid-cols-3 gap-4 mb-8">
      {[
        { label: "Products", value: products.length, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-500/10" },
        { label: "Total Tiers", value: totalTiers, color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-500/10" },
        { label: "Total Features", value: totalFeatures, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-500/10" },
      ].map((stat) => (
        <div
          key={stat.label}
          className="flex flex-col gap-1 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <span className="text-[12px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">{stat.label}</span>
          <span className={`text-2xl font-bold ${stat.color}`}>{stat.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  // ── Fetch ───────────────────────────────────────────────────────────────────

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/products");
      if (!res.ok) throw new Error("Failed to load products.");
      const data: Product[] = await res.json();
      setProducts(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  async function handleSave(name: string, id?: string) {
    const url = id ? `/api/products/${id}` : "/api/products";
    const method = id ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error((json as { error?: string }).error ?? "Failed to save product.");
    }

    await refresh();
  }

  async function handleDelete() {
    if (!deletingProduct) return;
    const res = await fetch(`/api/products/${deletingProduct.id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error((json as { error?: string }).error ?? "Failed to delete product.");
    }
    await refresh();
  }

  function openCreate() { setEditingProduct(null); setShowModal(true); }
  function openEdit(p: Product) { setEditingProduct(p); setShowModal(true); }

  // ── Filtered list ────────────────────────────────────────────────────────────

  const filtered = search.trim()
    ? products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    : products;

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        {/* Header */}
        <div className="border-b border-zinc-200 bg-white/80 px-8 py-6 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                  <BoxIcon />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  Products
                </h1>
                {!loading && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[12px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {products.length}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                Create and manage the products your clients sell. Add tiers and features to each product.
              </p>
            </div>

            <button
              type="button"
              id="new-product-btn"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
            >
              <PlusIcon />
              New Product
            </button>
          </div>

          {/* Search */}
          {products.length > 3 && (
            <div className="mt-4 relative max-w-sm">
              <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                id="product-search"
                type="text"
                placeholder="Search products…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 text-[13px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500"
              />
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
          ) : products.length === 0 ? (
            <EmptyState onNew={openCreate} />
          ) : (
            <>
              <StatsBar products={products} />

              {filtered.length === 0 ? (
                <p className="py-16 text-center text-[13px] text-zinc-400">
                  No products match &ldquo;{search}&rdquo;
                </p>
              ) : (
                <div className="space-y-3">
                  {filtered.map((product) => (
                    <ProductRow
                      key={product.id}
                      product={product}
                      onEdit={openEdit}
                      onDelete={setDeletingProduct}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showModal && (
        <ProductModal
          mode={editingProduct ? "edit" : "create"}
          initialName={editingProduct?.name}
          id={editingProduct?.id}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}

      {deletingProduct && (
        <DeleteConfirm
          product={deletingProduct}
          onClose={() => setDeletingProduct(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
