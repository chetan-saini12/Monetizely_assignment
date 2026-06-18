"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TERM_LABELS, type TermLength } from "@/lib/quote-calculator";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface QuoteSummary {
  id: string;
  name: string;
  seats: number;
  termLength: TermLength;
  discountPercent: number;
  createdAt: string;
  product: { id: string; name: string };
  tier: { id: string; name: string; basePricePerSeat: number };
  addOnCount: number;
  monthlyTotal: number;
  totalContractValue: number;
}

// ─── Icons ─────────────────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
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

function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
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
function FileIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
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
function EyeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

// ─── Term badge ─────────────────────────────────────────────────────────────────

const TERM_BADGE: Record<TermLength, string> = {
  MONTHLY: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  ANNUAL: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  TWO_YEAR: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400",
};

function TermBadge({ term }: { term: TermLength }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${TERM_BADGE[term]}`}>
      {TERM_LABELS[term].split(" (")[0]}
    </span>
  );
}

// ─── Format currency ────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

// ─── Delete Confirm Dialog ──────────────────────────────────────────────────────

function DeleteConfirm({ quote, onClose, onConfirm }: { quote: QuoteSummary; onClose: () => void; onConfirm: () => Promise<void> }) {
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
          <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">Delete quote?</h3>
          <p className="mt-1.5 text-[13px] text-zinc-500 dark:text-zinc-400">
            <span className="font-medium text-zinc-700 dark:text-zinc-200">&quot;{quote.name}&quot;</span> will be permanently removed.
          </p>
          {error && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</div>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">Cancel</button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-[13px] font-medium text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:opacity-60">
              {deleting ? <Spinner size={14} /> : <TrashIcon />} Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingQuote, setDeletingQuote] = useState<QuoteSummary | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/quotes");
      if (!res.ok) throw new Error("Failed to load quotes.");
      setQuotes(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function handleDelete() {
    if (!deletingQuote) return;
    const res = await fetch(`/api/quotes/${deletingQuote.id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete quote.");
    await refresh();
  }



  function copyShareLink(id: string) {
    const url = `${window.location.origin}/quotes/share/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const filtered = search.trim()
    ? quotes.filter((q) => q.name.toLowerCase().includes(search.toLowerCase()))
    : quotes;

  // Stats
  const totalValue = quotes.reduce((s, q) => s + q.totalContractValue, 0);
  const avgMonthly = quotes.length ? quotes.reduce((s, q) => s + q.monthlyTotal, 0) / quotes.length : 0;

  return (
    <>
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        {/* Header */}
        <div className="border-b border-zinc-200 bg-white/80 px-8 py-6 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
                  <FileIcon size={18} />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Quotes</h1>
                {!loading && (
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[12px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {quotes.length}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                Build, manage, and share pricing quotes for customers.
              </p>
            </div>

            <Link
              href="/quotes/new"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
            >
              <PlusIcon /> New Quote
            </Link>
          </div>

          {/* Stats */}
          {!loading && quotes.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Total Quotes</p>
                <p className="mt-0.5 text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">{quotes.length}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Total Contract Value</p>
                <p className="mt-0.5 text-[18px] font-semibold text-emerald-600 dark:text-emerald-400">{fmtCurrency(totalValue)}</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Avg Monthly</p>
                <p className="mt-0.5 text-[18px] font-semibold text-zinc-900 dark:text-zinc-100">{fmtCurrency(avgMonthly)}</p>
              </div>
            </div>
          )}

          {/* Search */}
          {quotes.length > 3 && (
            <div className="mt-4">
              <input
                type="text"
                placeholder="Search quotes…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-8 py-8">
          {loading ? (
            <div className="flex items-center justify-center py-32"><Spinner size={24} /></div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-[14px] text-red-500">{error}</p>
              <button type="button" onClick={refresh} className="mt-3 text-[13px] font-medium text-indigo-600 hover:underline">Try again</button>
            </div>
          ) : quotes.length === 0 ? (
            // Empty state
            <div className="flex flex-col items-center justify-center py-28 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 shadow-sm dark:from-indigo-500/10 dark:to-violet-500/10 dark:text-indigo-400">
                <FileIcon size={28} />
              </div>
              <h3 className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-200">No quotes yet</h3>
              <p className="mt-1.5 max-w-xs text-[13px] text-zinc-500 dark:text-zinc-400">
                Create your first quote to start building pricing proposals for customers.
              </p>
              <Link
                href="/quotes/new"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98]"
              >
                <PlusIcon /> New Quote
              </Link>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-24 text-center text-[13px] text-zinc-400">No quotes match your search.</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((q) => (
                <div key={q.id} className="group rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-400">
                      <FileIcon size={18} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/quotes/${q.id}`} className="text-[14px] font-semibold text-zinc-900 hover:text-indigo-600 transition-colors dark:text-zinc-100 dark:hover:text-indigo-400 truncate">
                          {q.name}
                        </Link>
                        <TermBadge term={q.termLength} />
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                        <span>{q.product.name}</span>
                        <span className="text-zinc-300 dark:text-zinc-600">•</span>
                        <span>{q.tier.name}</span>
                        <span className="text-zinc-300 dark:text-zinc-600">•</span>
                        <span>{q.seats} seat{q.seats !== 1 ? "s" : ""}</span>
                        {q.addOnCount > 0 && (
                          <>
                            <span className="text-zinc-300 dark:text-zinc-600">•</span>
                            <span>{q.addOnCount} add-on{q.addOnCount !== 1 ? "s" : ""}</span>
                          </>
                        )}
                        {q.discountPercent > 0 && (
                          <>
                            <span className="text-zinc-300 dark:text-zinc-600">•</span>
                            <span className="text-emerald-600 dark:text-emerald-400">{q.discountPercent}% off</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-right flex-shrink-0 hidden sm:block">
                      <p className="text-[16px] font-bold text-zinc-900 dark:text-zinc-100">{fmtCurrency(q.monthlyTotal)}<span className="text-[11px] font-normal text-zinc-400">/mo</span></p>
                      <p className="text-[12px] text-zinc-400">{fmtCurrency(q.totalContractValue)} total</p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/quotes/${q.id}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                        title="View quote"
                      >
                        <EyeIcon />
                      </Link>
                      <Link
                        href={`/quotes/${q.id}/edit`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
                        title="Edit quote"
                      >
                        <EditIcon />
                      </Link>
                      <button
                        type="button"
                        onClick={() => copyShareLink(q.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-emerald-50 hover:text-emerald-600 transition-colors dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
                        title="Copy shareable link"
                      >
                        {copiedId === q.id ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                        ) : (
                          <LinkIcon />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingQuote(q)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-colors dark:hover:bg-red-500/10 dark:hover:text-red-400"
                        title="Delete quote"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {deletingQuote && (
        <DeleteConfirm
          quote={deletingQuote}
          onClose={() => setDeletingQuote(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
