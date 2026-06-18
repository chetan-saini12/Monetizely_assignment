// ── Quote Price Calculator ──────────────────────────────────────────
// Shared utility for computing quote totals — used by both API and UI.

export type TermLength = "MONTHLY" | "ANNUAL" | "TWO_YEAR";
export type AddOnPricingModel = "FIXED_MONTHLY" | "PER_SEAT" | "PERCENTAGE";

export interface QuoteLineItem {
  featureName: string;
  pricingModel: AddOnPricingModel;
  /** Raw unit price / percentage value from the catalog */
  unitPrice: number;
  /** Seats for PER_SEAT add-ons */
  seats?: number;
  /** Computed monthly cost for this add-on */
  monthlyCost: number;
  /** Human-readable calculation string, e.g. "$50 × 10 seats" */
  calculation: string;
}

export interface QuoteBreakdown {
  /** Base price per seat before term discount */
  basePricePerSeat: number;
  seats: number;
  termLength: TermLength;

  /** Monthly base before term discount */
  monthlyBaseBeforeDiscount: number;
  /** 0, 0.15, or 0.25 */
  termDiscountRate: number;
  /** Dollar amount of per-seat term discount per month */
  termDiscountAmount: number;
  /** Monthly base after term discount */
  monthlyBase: number;

  /** Individual add-on line items */
  addOnLineItems: QuoteLineItem[];
  /** Sum of add-on monthly costs */
  addOnTotal: number;

  /** Monthly subtotal (base + add-ons) */
  monthlySubtotal: number;

  /** Overall discount percentage (0–100) */
  discountPercent: number;
  /** Dollar amount of overall discount per month */
  discountAmount: number;

  /** Final monthly total after all discounts */
  monthlyTotal: number;

  /** Number of months in the term */
  termMonths: number;
  /** Total contract value */
  totalContractValue: number;
}

export interface AddOnInput {
  featureName: string;
  pricingModel: AddOnPricingModel;
  price: number; // catalog price or percentage
  seats?: number; // only for PER_SEAT
}

export const TERM_DISCOUNT: Record<TermLength, number> = {
  MONTHLY: 0,
  ANNUAL: 0.15,
  TWO_YEAR: 0.25,
};

export const TERM_MONTHS: Record<TermLength, number> = {
  MONTHLY: 1,
  ANNUAL: 12,
  TWO_YEAR: 24,
};

export const TERM_LABELS: Record<TermLength, string> = {
  MONTHLY: "Monthly",
  ANNUAL: "Annual (15% off)",
  TWO_YEAR: "2-Year (25% off)",
};

export function calculateQuote(
  basePricePerSeat: number,
  seats: number,
  termLength: TermLength,
  discountPercent: number,
  addOns: AddOnInput[]
): QuoteBreakdown {
  // ── Base ───────────────────────────────────────────────────────────
  const monthlyBaseBeforeDiscount = basePricePerSeat * seats;
  const termDiscountRate = TERM_DISCOUNT[termLength];
  const termDiscountAmount = roundTo2(monthlyBaseBeforeDiscount * termDiscountRate);
  const monthlyBase = roundTo2(monthlyBaseBeforeDiscount - termDiscountAmount);

  // ── Add-ons ────────────────────────────────────────────────────────
  const addOnLineItems: QuoteLineItem[] = addOns.map((a) => {
    let monthlyCost = 0;
    let calculation = "";

    switch (a.pricingModel) {
      case "FIXED_MONTHLY":
        monthlyCost = a.price;
        calculation = `$${fmt(a.price)} / month`;
        break;
      case "PER_SEAT":
        monthlyCost = a.price * (a.seats ?? seats);
        calculation = `$${fmt(a.price)} × ${a.seats ?? seats} seat${(a.seats ?? seats) !== 1 ? "s" : ""}`;
        break;
      case "PERCENTAGE":
        monthlyCost = roundTo2((a.price / 100) * monthlyBase);
        calculation = `${fmt(a.price)}% of $${fmt(monthlyBase)}`;
        break;
    }

    monthlyCost = roundTo2(monthlyCost);

    return {
      featureName: a.featureName,
      pricingModel: a.pricingModel,
      unitPrice: a.price,
      seats: a.pricingModel === "PER_SEAT" ? (a.seats ?? seats) : undefined,
      monthlyCost,
      calculation,
    };
  });

  const addOnTotal = roundTo2(addOnLineItems.reduce((s, l) => s + l.monthlyCost, 0));

  // ── Totals ─────────────────────────────────────────────────────────
  const monthlySubtotal = roundTo2(monthlyBase + addOnTotal);
  const discountAmount = roundTo2(monthlySubtotal * (discountPercent / 100));
  const monthlyTotal = roundTo2(monthlySubtotal - discountAmount);
  const termMonths = TERM_MONTHS[termLength];
  const totalContractValue = roundTo2(monthlyTotal * termMonths);

  return {
    basePricePerSeat,
    seats,
    termLength,
    monthlyBaseBeforeDiscount,
    termDiscountRate,
    termDiscountAmount,
    monthlyBase,
    addOnLineItems,
    addOnTotal,
    monthlySubtotal,
    discountPercent,
    discountAmount,
    monthlyTotal,
    termMonths,
    totalContractValue,
  };
}

// ── Helpers ──────────────────────────────────────────────────────────

function roundTo2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmt(n: number): string {
  return n % 1 === 0 ? String(n) : n.toFixed(2);
}
