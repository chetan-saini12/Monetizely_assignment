"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  TERM_LABELS,
  type TermLength,
  type QuoteBreakdown,
  type QuoteLineItem,
} from "@/lib/quote-calculator";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface QuoteData {
  id: string;
  name: string;
  seats: number;
  termLength: TermLength;
  discountPercent: number;
  createdAt: string;
  product: { id: string; name: string };
  tier: { id: string; name: string; basePricePerSeat: number };
  addOns: {
    id: string;
    featureTierId: string;
    featureName: string;
    pricingModel: string;
    price: number;
    seats: number | null;
  }[];
  breakdown: QuoteBreakdown;
}

// ─── Icons ─────────────────────────────────────────────────────────────────────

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

// ─── Format ─────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

// ─── Line Item Row ──────────────────────────────────────────────────────────────

function LineItemRow({ item, isLast }: { item: QuoteLineItem; isLast: boolean }) {
  return (
    <tr className={!isLast ? "border-b border-zinc-100 dark:border-zinc-800/60" : ""}>
      <td className="py-3 pr-4">
        <p className="text-[13.5px] font-medium text-zinc-800 dark:text-zinc-200">{item.featureName}</p>
        <p className="text-[12px] text-zinc-400 mt-0.5">{item.calculation}</p>
      </td>
      <td className="py-3 text-right text-[13.5px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
        {fmtCurrency(item.monthlyCost)}<span className="text-[11px] text-zinc-400 font-normal">/mo</span>
      </td>
    </tr>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function SharedQuotePage() {
  const { id } = useParams<{ id: string }>();
  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/quotes/${id}`);
      if (!res.ok) throw new Error(res.status === 404 ? "Quote not found." : "Failed to load quote.");
      setQuote(await res.json());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Spinner size={24} />
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-400 dark:bg-red-500/10">
          <FileIcon size={24} />
        </div>
        <h2 className="text-[16px] font-semibold text-zinc-800 dark:text-zinc-200">{error ?? "Quote not found"}</h2>
        <p className="mt-2 text-[13px] text-zinc-400">This quote link may be invalid or the quote may have been removed.</p>
      </div>
    );
  }

  const b = quote.breakdown;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-zinc-900 print:bg-white">
      {/* Quote Document */}
      <div className="mx-auto max-w-3xl px-6 py-12 print:px-0 print:py-0">
        <div className="rounded-2xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden print:border-0 print:shadow-none print:rounded-none">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-10 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-wider text-indigo-200 mb-1.5">Pricing Quote</p>
                <h1 className="text-[24px] font-bold leading-tight">{quote.name}</h1>
                <p className="mt-2.5 text-[13px] text-indigo-200">Created {fmtDate(quote.createdAt)}</p>
              </div>
              <div className="flex-shrink-0 flex h-14 w-14 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <FileIcon size={28} />
              </div>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-zinc-200 dark:border-zinc-800">
            {[
              { label: "Product", value: quote.product.name },
              { label: "Tier", value: quote.tier.name },
              { label: "Seats", value: String(quote.seats) },
              { label: "Term", value: TERM_LABELS[quote.termLength].split(" (")[0] },
            ].map((item, i) => (
              <div key={i} className={`px-6 py-5 ${i < 3 ? "border-r border-zinc-200 dark:border-zinc-800" : ""}`}>
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 mb-1">{item.label}</p>
                <p className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Line Items */}
          <div className="px-8 py-7">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-zinc-400 mb-4">Cost Breakdown</h2>

            <table className="w-full">
              <tbody>
                {/* Base price */}
                <tr className="border-b border-zinc-100 dark:border-zinc-800/60">
                  <td className="py-3.5 pr-4">
                    <p className="text-[13.5px] font-medium text-zinc-800 dark:text-zinc-200">
                      Base Price — {quote.tier.name}
                    </p>
                    <p className="text-[12px] text-zinc-400 mt-0.5">
                      ${quote.tier.basePricePerSeat} × {quote.seats} seat{quote.seats !== 1 ? "s" : ""}
                    </p>
                  </td>
                  <td className="py-3.5 text-right text-[13.5px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    {fmtCurrency(b.monthlyBaseBeforeDiscount)}<span className="text-[11px] text-zinc-400 font-normal">/mo</span>
                  </td>
                </tr>

                {/* Term discount */}
                {b.termDiscountRate > 0 && (
                  <tr className="border-b border-zinc-100 dark:border-zinc-800/60">
                    <td className="py-3.5 pr-4">
                      <p className="text-[13.5px] font-medium text-emerald-600 dark:text-emerald-400">
                        Term Discount
                      </p>
                      <p className="text-[12px] text-zinc-400 mt-0.5">
                        {TERM_LABELS[b.termLength]} — {(b.termDiscountRate * 100)}% off per-seat price
                      </p>
                    </td>
                    <td className="py-3.5 text-right text-[13.5px] font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                      −{fmtCurrency(b.termDiscountAmount)}<span className="text-[11px] font-normal">/mo</span>
                    </td>
                  </tr>
                )}

                {/* Add-on line items */}
                {b.addOnLineItems.map((li, i) => (
                  <LineItemRow key={i} item={li} isLast={i === b.addOnLineItems.length - 1 && b.discountPercent === 0} />
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-6 space-y-2.5 border-t border-zinc-200 pt-5 dark:border-zinc-700">
              <div className="flex justify-between text-[13.5px] text-zinc-600 dark:text-zinc-400">
                <span>Monthly Subtotal</span>
                <span>{fmtCurrency(b.monthlySubtotal)}</span>
              </div>

              {b.discountPercent > 0 && (
                <div className="flex justify-between text-[13.5px] text-emerald-600 dark:text-emerald-400">
                  <span>Overall Discount ({b.discountPercent}%)</span>
                  <span>−{fmtCurrency(b.discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-[18px] font-bold text-zinc-900 dark:text-zinc-100 pt-3 border-t border-zinc-200 dark:border-zinc-700">
                <span>Monthly Total</span>
                <span>{fmtCurrency(b.monthlyTotal)}</span>
              </div>

              <div className="flex justify-between items-center pt-2">
                <span className="text-[13.5px] text-zinc-500">{b.termMonths}-month contract value</span>
                <span className="text-[20px] font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  {fmtCurrency(b.totalContractValue)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-zinc-200 bg-zinc-50/50 px-8 py-5 dark:border-zinc-800 dark:bg-zinc-800/20">
            <p className="text-[12px] text-zinc-400 text-center">
              Generated by <span className="font-semibold text-zinc-500">Monetizely</span> · All prices in USD
            </p>
          </div>
        </div>

        {/* Branding footer */}
        <p className="mt-6 text-center text-[11px] text-zinc-400">
          Powered by Monetizely — SaaS Quoting Tool
        </p>
      </div>
    </div>
  );
}
