import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateQuote,
  type TermLength,
  type AddOnInput,
} from "@/lib/quote-calculator";

// ── GET /api/quotes ──────────────────────────────────────────────────
// List all quotes with computed totals
export async function GET() {
  try {
    const quotes = await prisma.quote.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        tier: {
          include: {
            product: { select: { id: true, name: true } },
          },
        },
        addOns: {
          include: {
            featureTier: {
              include: {
                feature: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    // Compute totals for list display
    const result = quotes.map((q) => {
      const addOnInputs: AddOnInput[] = q.addOns.map((ao) => ({
        featureName: ao.featureTier.feature.name,
        pricingModel: ao.featureTier.pricingModel!,
        price: ao.featureTier.price!,
        seats: ao.seats ?? undefined,
      }));

      const breakdown = calculateQuote(
        q.tier.basePricePerSeat,
        q.seats,
        q.termLength as TermLength,
        q.discountPercent,
        addOnInputs
      );

      return {
        id: q.id,
        name: q.name,
        seats: q.seats,
        termLength: q.termLength,
        discountPercent: q.discountPercent,
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
        product: q.tier.product,
        tier: { id: q.tier.id, name: q.tier.name, basePricePerSeat: q.tier.basePricePerSeat },
        addOnCount: q.addOns.length,
        monthlyTotal: breakdown.monthlyTotal,
        totalContractValue: breakdown.totalContractValue,
      };
    });

    return Response.json(result);
  } catch (error) {
    console.error("[GET /api/quotes]", error);
    return Response.json({ error: "Failed to fetch quotes." }, { status: 500 });
  }
}

// ── POST /api/quotes ─────────────────────────────────────────────────
// Create a new quote with add-ons
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, tierId, seats, termLength, discountPercent, addOns } = body;

    // Validate
    if (!name || typeof name !== "string" || name.trim() === "")
      return Response.json({ error: "Quote name is required." }, { status: 400 });

    if (!tierId) return Response.json({ error: "tierId is required." }, { status: 400 });

    if (!seats || !Number.isInteger(seats) || seats < 1)
      return Response.json({ error: "seats must be a positive integer." }, { status: 400 });

    const validTerms = ["MONTHLY", "ANNUAL", "TWO_YEAR"];
    if (!termLength || !validTerms.includes(termLength))
      return Response.json({ error: `termLength must be one of: ${validTerms.join(", ")}` }, { status: 400 });

    const discount = Number(discountPercent ?? 0);
    if (isNaN(discount) || discount < 0 || discount > 100)
      return Response.json({ error: "discountPercent must be 0–100." }, { status: 400 });

    // Verify tier exists
    const tier = await prisma.tier.findUnique({ where: { id: tierId } });
    if (!tier) return Response.json({ error: "Tier not found." }, { status: 404 });

    // Create quote + add-ons in a transaction
    const quote = await prisma.$transaction(async (tx) => {
      const created = await tx.quote.create({
        data: {
          name: name.trim(),
          tierId,
          seats,
          termLength,
          discountPercent: discount,
        },
      });

      if (Array.isArray(addOns) && addOns.length > 0) {
        await tx.quoteAddOn.createMany({
          data: addOns.map((ao: { featureTierId: string; seats?: number }) => ({
            quoteId: created.id,
            featureTierId: ao.featureTierId,
            seats: ao.seats ?? null,
          })),
        });
      }

      return created;
    });

    return Response.json({ id: quote.id }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/quotes]", error);
    return Response.json({ error: "Failed to create quote." }, { status: 500 });
  }
}
