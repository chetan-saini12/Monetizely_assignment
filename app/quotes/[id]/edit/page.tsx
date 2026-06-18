"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  calculateQuote,
  TERM_LABELS,
  type TermLength,
  type AddOnInput,
  type AddOnPricingModel,
} from "@/lib/quote-calculator";

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
}

interface Tier {
  id: string;
  name: string;
  basePricePerSeat: number;
  productId: string;
}

interface AvailableAddOn {
  featureTierId: string;
  featureName: string;
  pricingModel: AddOnPricingModel;
  price: number;
}

interface SelectedAddOn {
  featureTierId: string;
  seats?: number;
}

interface QuoteData {
  id: string;
  name: string;
  seats: number;
  termLength: TermLength;
  discountPercent: number;
  product: { id: string; name: string };
  tier: { id: string; name: string; basePricePerSeat: number };
  addOns: {
    featureTierId: string;
    featureName: string;
    pricingModel: string;
    price: number;
    seats: number | null;
  }[];
}

// ─── Icons ─────────────────────────────────────────────────────────────────────

function ArrowLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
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
function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function EditQuotePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  // Catalog data
  const [products, setProducts] = useState<Product[]>([]);
  const [allTiers, setAllTiers] = useState<Tier[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(true);

  // Form state
  const [name, setName] = useState("");
  const [productId, setProductId] = useState("");
  const [tierId, setTierId] = useState("");
  const [seats, setSeats] = useState<number>(1);
  const [termLength, setTermLength] = useState<TermLength>("MONTHLY");
  const [discountPercent, setDiscountPercent] = useState<string>("0");
  const [selectedAddOns, setSelectedAddOns] = useState<SelectedAddOn[]>([]);

  // Available add-ons for the selected tier
  const [availableAddOns, setAvailableAddOns] = useState<AvailableAddOn[]>([]);
  const [addOnsLoading, setAddOnsLoading] = useState(false);
  const [initialAddOnsApplied, setInitialAddOnsApplied] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Load catalog + existing quote ──────────────────────────────────

  const loadAll = useCallback(async () => {
    setCatalogLoading(true);
    setQuoteLoading(true);
    try {
      const [pr, tr, qr] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/tiers"),
        fetch(`/api/quotes/${id}`),
      ]);
      if (!pr.ok || !tr.ok) throw new Error("Failed to load catalog.");
      if (!qr.ok) throw new Error(qr.status === 404 ? "Quote not found." : "Failed to load quote.");

      const [p, t, q]: [Product[], Tier[], QuoteData] = await Promise.all([pr.json(), tr.json(), qr.json()]);
      setProducts(p);
      setAllTiers(t);

      // Pre-fill form
      setName(q.name);
      setProductId(q.product.id);
      setTierId(q.tier.id);
      setSeats(q.seats);
      setTermLength(q.termLength);
      setDiscountPercent(String(q.discountPercent));
      setSelectedAddOns(
        q.addOns.map((ao) => ({
          featureTierId: ao.featureTierId,
          seats: ao.seats ?? undefined,
        }))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCatalogLoading(false);
      setQuoteLoading(false);
    }
  }, [id]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Filter tiers
  const filteredTiers = useMemo(
    () => allTiers.filter((t) => t.productId === productId),
    [allTiers, productId]
  );

  // Auto-select first tier on product change (but not on initial load)
  useEffect(() => {
    if (quoteLoading) return;
    if (filteredTiers.length > 0 && !filteredTiers.find((t) => t.id === tierId)) {
      setTierId(filteredTiers[0].id);
    }
  }, [filteredTiers, tierId, quoteLoading]);

  // Load add-ons when tier changes
  useEffect(() => {
    if (!tierId || !productId) { setAvailableAddOns([]); return; }

    setAddOnsLoading(true);
    fetch(`/api/features?productId=${productId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((features: { name: string; featureTiers: { id: string; tierId: string; availability: string; pricingModel: string; price: number }[] }[]) => {
        const addOns: AvailableAddOn[] = [];
        for (const f of features) {
          for (const ft of f.featureTiers) {
            if (ft.tierId === tierId && ft.availability === "ADD_ON") {
              addOns.push({
                featureTierId: ft.id,
                featureName: f.name,
                pricingModel: ft.pricingModel as AddOnPricingModel,
                price: ft.price,
              });
            }
          }
        }
        setAvailableAddOns(addOns);

        // On initial load, don't filter selected add-ons (they come from the quote)
        if (initialAddOnsApplied) {
          setSelectedAddOns((prev) =>
            prev.filter((sa) => addOns.some((a) => a.featureTierId === sa.featureTierId))
          );
        } else {
          setInitialAddOnsApplied(true);
        }
      })
      .finally(() => setAddOnsLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tierId, productId]);

  // Selected tier
  const selectedTier = useMemo(
    () => allTiers.find((t) => t.id === tierId),
    [allTiers, tierId]
  );

  // Breakdown
  const breakdown = useMemo(() => {
    if (!selectedTier) return null;
    const addOnInputs: AddOnInput[] = selectedAddOns
      .map((sa) => {
        const a = availableAddOns.find((x) => x.featureTierId === sa.featureTierId);
        if (!a) return null;
        return {
          featureName: a.featureName,
          pricingModel: a.pricingModel,
          price: a.price,
          seats: sa.seats,
        };
      })
      .filter(Boolean) as AddOnInput[];

    return calculateQuote(
      selectedTier.basePricePerSeat,
      seats,
      termLength,
      Number(discountPercent) || 0,
      addOnInputs
    );
  }, [selectedTier, seats, termLength, discountPercent, selectedAddOns, availableAddOns]);

  function toggleAddOn(featureTierId: string) {
    setSelectedAddOns((prev) => {
      const exists = prev.find((s) => s.featureTierId === featureTierId);
      if (exists) return prev.filter((s) => s.featureTierId !== featureTierId);
      return [...prev, { featureTierId }];
    });
  }

  function setAddOnSeats(featureTierId: string, value: number) {
    setSelectedAddOns((prev) =>
      prev.map((s) => (s.featureTierId === featureTierId ? { ...s, seats: value } : s))
    );
  }

  async function handleSave() {
    if (!name.trim()) { setError("Quote name is required."); return; }
    if (!tierId) { setError("Select a tier."); return; }
    if (seats < 1) { setError("At least 1 seat is required."); return; }

    setSaving(true); setError(null);
    try {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          tierId,
          seats,
          termLength,
          discountPercent: Number(discountPercent) || 0,
          addOns: selectedAddOns,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error((json as { error?: string }).error ?? "Failed to save quote.");
      }
      router.push(`/quotes/${id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSaving(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────

  if (catalogLoading || quoteLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <Spinner size={24} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="border-b border-zinc-200 bg-white/80 px-8 py-5 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/quotes/${id}`)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
          >
            <ArrowLeftIcon />
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Edit Quote</h1>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-8 py-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          {/* ── Left: Form ──────────────────────────────────────────── */}
          <div className="space-y-6">
            {/* Quote Name */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Quote Details</h2>
              <div className="space-y-1.5">
                <label htmlFor="quote-name" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Quote Name</label>
                <input
                  id="quote-name"
                  type="text"
                  autoFocus
                  placeholder='e.g. "Acme Corp - Q3 2026 proposal"'
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(null); }}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-[13.5px] text-zinc-900 shadow-sm placeholder:text-zinc-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>
            </section>

            {/* Product + Tier + Seats */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Product Configuration</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="quote-product" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Product</label>
                  <select
                    id="quote-product"
                    value={productId}
                    onChange={(e) => { setProductId(e.target.value); setError(null); }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-[13.5px] text-zinc-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="quote-tier" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Tier</label>
                  {filteredTiers.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-3 py-2.5 text-[13px] text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/50">No tiers for this product</p>
                  ) : (
                    <select
                      id="quote-tier"
                      value={tierId}
                      onChange={(e) => { setTierId(e.target.value); setError(null); }}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-[13.5px] text-zinc-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      {filteredTiers.map((t) => (
                        <option key={t.id} value={t.id}>{t.name} — ${t.basePricePerSeat}/seat/mo</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="quote-seats" className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Number of Seats</label>
                  <input
                    id="quote-seats"
                    type="number"
                    min="1"
                    step="1"
                    value={seats}
                    onChange={(e) => setSeats(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-[13.5px] text-zinc-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300">Term Length</label>
                  <div className="flex gap-2">
                    {(["MONTHLY", "ANNUAL", "TWO_YEAR"] as TermLength[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTermLength(t)}
                        className={`flex-1 rounded-lg border px-2.5 py-2 text-[12.5px] font-medium transition-all ${
                          termLength === t
                            ? "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-600/40 dark:bg-indigo-500/15 dark:text-indigo-400"
                            : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-400"
                        }`}
                      >
                        {TERM_LABELS[t].split(" (")[0]}
                        {t !== "MONTHLY" && (
                          <span className="block text-[10px] mt-0.5 font-normal opacity-70">
                            {t === "ANNUAL" ? "15% off" : "25% off"}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Add-ons */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Available Add-ons</h2>
              <p className="text-[12px] text-zinc-400 mb-4">Select add-on features to include in this quote.</p>

              {addOnsLoading ? (
                <div className="flex justify-center py-8"><Spinner size={18} /></div>
              ) : availableAddOns.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-8 text-center dark:border-zinc-700 dark:bg-zinc-800/30">
                  <p className="text-[13px] text-zinc-400">No paid add-ons available for this tier.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {availableAddOns.map((addon) => {
                    const isSelected = selectedAddOns.some((s) => s.featureTierId === addon.featureTierId);
                    const sel = selectedAddOns.find((s) => s.featureTierId === addon.featureTierId);

                    return (
                      <div
                        key={addon.featureTierId}
                        className={`rounded-xl border p-3.5 transition-all ${
                          isSelected
                            ? "border-indigo-200 bg-indigo-50/50 dark:border-indigo-600/30 dark:bg-indigo-500/5"
                            : "border-zinc-100 bg-zinc-50/50 hover:border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleAddOn(addon.featureTierId)}
                            className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 transition-colors ${
                              isSelected
                                ? "border-indigo-500 bg-indigo-500 text-white"
                                : "border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-800"
                            }`}
                          >
                            {isSelected && <CheckIcon />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{addon.featureName}</p>
                            <p className="text-[11.5px] text-zinc-400">
                              {addon.pricingModel === "FIXED_MONTHLY"
                                ? `$${addon.price}/mo`
                                : addon.pricingModel === "PER_SEAT"
                                ? `$${addon.price}/seat/mo`
                                : `${addon.price}% of base`}
                            </p>
                          </div>
                          {isSelected && addon.pricingModel === "PER_SEAT" && (
                            <div className="flex items-center gap-2">
                              <label className="text-[11px] text-zinc-500">Seats:</label>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                value={sel?.seats ?? seats}
                                onChange={(e) => setAddOnSeats(addon.featureTierId, Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-16 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-center text-[12px] text-zinc-900 outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Discount */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Discount</h2>
              <div className="flex items-center gap-3">
                <div className="relative w-32">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="0"
                    value={discountPercent}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "" || /^\d*\.?\d{0,2}$/.test(v)) {
                        setDiscountPercent(v);
                      }
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-3 pr-7 text-[13.5px] text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-zinc-400">%</span>
                </div>
                <p className="text-[12px] text-zinc-400">Optional overall discount applied to the final total.</p>
              </div>
            </section>

            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                {error}
              </div>
            )}
          </div>

          {/* ── Right: Preview ────────────────────────────────────── */}
          <div className="lg:sticky lg:top-8 self-start">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Price Preview</h2>

              {!selectedTier || !breakdown ? (
                <p className="text-[13px] text-zinc-400 py-4 text-center">Select a product and tier to see pricing.</p>
              ) : (
                <div className="space-y-3 text-[13px]">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Base ({seats} seat{seats !== 1 ? "s" : ""} × ${selectedTier.basePricePerSeat})</span>
                    <span>{fmtCurrency(breakdown.monthlyBaseBeforeDiscount)}</span>
                  </div>

                  {breakdown.termDiscountRate > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Term discount ({(breakdown.termDiscountRate * 100)}% off)</span>
                      <span>−{fmtCurrency(breakdown.termDiscountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between font-medium text-zinc-800 dark:text-zinc-200">
                    <span>Monthly base</span>
                    <span>{fmtCurrency(breakdown.monthlyBase)}</span>
                  </div>

                  {breakdown.addOnLineItems.length > 0 && (
                    <>
                      <hr className="border-zinc-100 dark:border-zinc-800" />
                      {breakdown.addOnLineItems.map((li, i) => (
                        <div key={i} className="flex justify-between text-zinc-600 dark:text-zinc-400">
                          <span className="truncate pr-2">{li.featureName} <span className="text-[11px] text-zinc-400">({li.calculation})</span></span>
                          <span className="flex-shrink-0">{fmtCurrency(li.monthlyCost)}</span>
                        </div>
                      ))}
                    </>
                  )}

                  <hr className="border-zinc-100 dark:border-zinc-800" />

                  <div className="flex justify-between font-medium text-zinc-800 dark:text-zinc-200">
                    <span>Monthly subtotal</span>
                    <span>{fmtCurrency(breakdown.monthlySubtotal)}</span>
                  </div>

                  {breakdown.discountPercent > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Discount ({breakdown.discountPercent}%)</span>
                      <span>−{fmtCurrency(breakdown.discountAmount)}</span>
                    </div>
                  )}

                  <hr className="border-zinc-200 dark:border-zinc-700" />

                  <div className="flex justify-between text-[15px] font-bold text-zinc-900 dark:text-zinc-100">
                    <span>Monthly total</span>
                    <span>{fmtCurrency(breakdown.monthlyTotal)}</span>
                  </div>

                  <div className="flex justify-between text-[13px] text-zinc-500">
                    <span>{breakdown.termMonths}-month contract</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">{fmtCurrency(breakdown.totalContractValue)}</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !name.trim() || !tierId}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-[13.5px] font-medium text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? <Spinner size={14} /> : <CheckIcon />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
