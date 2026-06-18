import { calculateQuote } from './quote-calculator';

describe('calculateQuote', () => {
  it('calculates a basic monthly quote without add-ons or discounts', () => {
    const breakdown = calculateQuote(50, 10, 'MONTHLY', 0, []);
    
    expect(breakdown.basePricePerSeat).toBe(50);
    expect(breakdown.seats).toBe(10);
    expect(breakdown.termLength).toBe('MONTHLY');
    expect(breakdown.monthlyBaseBeforeDiscount).toBe(500);
    expect(breakdown.termDiscountRate).toBe(0);
    expect(breakdown.termDiscountAmount).toBe(0);
    expect(breakdown.monthlyBase).toBe(500);
    expect(breakdown.addOnLineItems).toEqual([]);
    expect(breakdown.addOnTotal).toBe(0);
    expect(breakdown.monthlySubtotal).toBe(500);
    expect(breakdown.discountPercent).toBe(0);
    expect(breakdown.discountAmount).toBe(0);
    expect(breakdown.monthlyTotal).toBe(500);
    expect(breakdown.termMonths).toBe(1);
    expect(breakdown.totalContractValue).toBe(500);
  });

  it('applies term discount for annual (15%) and two-year (25%) terms', () => {
    // Annual
    const annualBreakdown = calculateQuote(100, 5, 'ANNUAL', 0, []);
    expect(annualBreakdown.monthlyBaseBeforeDiscount).toBe(500);
    expect(annualBreakdown.termDiscountRate).toBe(0.15);
    expect(annualBreakdown.termDiscountAmount).toBe(75);
    expect(annualBreakdown.monthlyBase).toBe(425);
    expect(annualBreakdown.termMonths).toBe(12);
    expect(annualBreakdown.totalContractValue).toBe(425 * 12);

    // Two-Year
    const twoYearBreakdown = calculateQuote(100, 5, 'TWO_YEAR', 0, []);
    expect(twoYearBreakdown.monthlyBaseBeforeDiscount).toBe(500);
    expect(twoYearBreakdown.termDiscountRate).toBe(0.25);
    expect(twoYearBreakdown.termDiscountAmount).toBe(125);
    expect(twoYearBreakdown.monthlyBase).toBe(375);
    expect(twoYearBreakdown.termMonths).toBe(24);
    expect(twoYearBreakdown.totalContractValue).toBe(375 * 24);
  });

  it('calculates FIXED_MONTHLY, PER_SEAT, and PERCENTAGE add-ons correctly', () => {
    const addOns = [
      {
        featureName: 'SLA Support',
        pricingModel: 'FIXED_MONTHLY' as const,
        price: 150,
      },
      {
        featureName: 'Advanced Security',
        pricingModel: 'PER_SEAT' as const,
        price: 15,
        seats: 4, // different seat count
      },
      {
        featureName: 'Analytics Package',
        pricingModel: 'PERCENTAGE' as const,
        price: 10, // 10% of monthlyBase
      },
    ];

    // Base: 10 seats * $100/seat/mo = $1000 base. No term discount (MONTHLY).
    // SLA Support: $150/mo.
    // Advanced Security: 4 seats * $15/seat/mo = $60/mo.
    // Analytics Package: 10% of $1000 base = $100/mo.
    // Add-on total = $150 + $60 + $100 = $310.
    const breakdown = calculateQuote(100, 10, 'MONTHLY', 0, addOns);

    expect(breakdown.monthlyBase).toBe(1000);
    expect(breakdown.addOnLineItems).toHaveLength(3);
    
    // SLA Support
    expect(breakdown.addOnLineItems[0]).toEqual({
      featureName: 'SLA Support',
      pricingModel: 'FIXED_MONTHLY',
      unitPrice: 150,
      seats: undefined,
      monthlyCost: 150,
      calculation: '$150 / month',
    });

    // Advanced Security
    expect(breakdown.addOnLineItems[1]).toEqual({
      featureName: 'Advanced Security',
      pricingModel: 'PER_SEAT',
      unitPrice: 15,
      seats: 4,
      monthlyCost: 60,
      calculation: '$15 × 4 seats',
    });

    // Analytics Package
    expect(breakdown.addOnLineItems[2]).toEqual({
      featureName: 'Analytics Package',
      pricingModel: 'PERCENTAGE',
      unitPrice: 10,
      seats: undefined,
      monthlyCost: 100,
      calculation: '10% of $1000',
    });

    expect(breakdown.addOnTotal).toBe(310);
    expect(breakdown.monthlySubtotal).toBe(1310);
  });

  it('applies overall discount percentage correctly', () => {
    // Subtotal: 10 seats * $100 = $1000. Discount: 12.5%
    const breakdown = calculateQuote(100, 10, 'MONTHLY', 12.5, []);
    
    expect(breakdown.monthlySubtotal).toBe(1000);
    expect(breakdown.discountPercent).toBe(12.5);
    expect(breakdown.discountAmount).toBe(125);
    expect(breakdown.monthlyTotal).toBe(875);
    expect(breakdown.totalContractValue).toBe(875);
  });

  it('performs proper rounding to 2 decimal places', () => {
    // 3 seats * 33.33 = 99.99
    // Annual term discount (15%): 99.99 * 0.15 = 14.9985 => round to 15
    // monthlyBase = 99.99 - 15 = 84.99
    // Percentage add-on of 7.5%: 84.99 * 0.075 = 6.37425 => round to 6.37
    // Subtotal = 84.99 + 6.37 = 91.36
    // Discount of 3.33%: 91.36 * 0.0333 = 3.042288 => round to 3.04
    // Monthly total = 91.36 - 3.04 = 88.32
    // Contract Value (Annual = 12 months) = 88.32 * 12 = 1059.84
    const addOns = [
      {
        featureName: 'Custom Add-on',
        pricingModel: 'PERCENTAGE' as const,
        price: 7.5,
      }
    ];

    const breakdown = calculateQuote(33.33, 3, 'ANNUAL', 3.33, addOns);

    expect(breakdown.monthlyBaseBeforeDiscount).toBe(99.99);
    expect(breakdown.termDiscountAmount).toBe(15);
    expect(breakdown.monthlyBase).toBe(84.99);
    expect(breakdown.addOnLineItems[0].monthlyCost).toBe(6.37);
    expect(breakdown.addOnTotal).toBe(6.37);
    expect(breakdown.monthlySubtotal).toBe(91.36);
    expect(breakdown.discountAmount).toBe(3.04);
    expect(breakdown.monthlyTotal).toBe(88.32);
    expect(breakdown.totalContractValue).toBe(1059.84);
  });
});
