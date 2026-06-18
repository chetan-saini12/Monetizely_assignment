import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateQuote,
  type TermLength,
  type AddOnInput,
} from "@/lib/quote-calculator";

// ── GET /api/quotes/[id] ─────────────────────────────────────────────
// Full quote with breakdown
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const quote = await prisma.quote.findUnique({
      where: { id },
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
                feature: { select: { id: true, name: true } },
                tier: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    if (!quote)
      return Response.json({ error: "Quote not found." }, { status: 404 });

    const addOnInputs: AddOnInput[] = quote.addOns.map((ao) => ({
      featureName: ao.featureTier.feature.name,
      pricingModel: ao.featureTier.pricingModel!,
      price: ao.featureTier.price!,
      seats: ao.seats ?? undefined,
    }));

    const breakdown = calculateQuote(
      quote.tier.basePricePerSeat,
      quote.seats,
      quote.termLength as TermLength,
      quote.discountPercent,
      addOnInputs
    );

    return Response.json({
      id: quote.id,
      name: quote.name,
      seats: quote.seats,
      termLength: quote.termLength,
      discountPercent: quote.discountPercent,
      createdAt: quote.createdAt,
      updatedAt: quote.updatedAt,
      product: quote.tier.product,
      tier: {
        id: quote.tier.id,
        name: quote.tier.name,
        basePricePerSeat: quote.tier.basePricePerSeat,
      },
      addOns: quote.addOns.map((ao) => ({
        id: ao.id,
        featureTierId: ao.featureTierId,
        featureName: ao.featureTier.feature.name,
        pricingModel: ao.featureTier.pricingModel,
        price: ao.featureTier.price,
        seats: ao.seats,
      })),
      breakdown,
    });
  } catch (error) {
    console.error("[GET /api/quotes/[id]]", error);
    return Response.json({ error: "Failed to fetch quote." }, { status: 500 });
  }
}

// ── PUT /api/quotes/[id] ─────────────────────────────────────────────
// Update quote fields + replace add-ons
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name, tierId, seats, termLength, discountPercent, addOns } = body;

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

    await prisma.$transaction(async (tx) => {
      await tx.quote.update({
        where: { id },
        data: {
          name: name.trim(),
          tierId,
          seats,
          termLength,
          discountPercent: discount,
        },
      });

      // Replace all add-ons
      await tx.quoteAddOn.deleteMany({ where: { quoteId: id } });

      if (Array.isArray(addOns) && addOns.length > 0) {
        await tx.quoteAddOn.createMany({
          data: addOns.map((ao: { featureTierId: string; seats?: number }) => ({
            quoteId: id,
            featureTierId: ao.featureTierId,
            seats: ao.seats ?? null,
          })),
        });
      }
    });

    return Response.json({ id });
  } catch (error: unknown) {
    if (isPrismaNotFound(error))
      return Response.json({ error: "Quote not found." }, { status: 404 });
    console.error("[PUT /api/quotes/[id]]", error);
    return Response.json({ error: "Failed to update quote." }, { status: 500 });
  }
}

// ── DELETE /api/quotes/[id] ──────────────────────────────────────────
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await prisma.quote.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error: unknown) {
    if (isPrismaNotFound(error))
      return Response.json({ error: "Quote not found." }, { status: 404 });
    console.error("[DELETE /api/quotes/[id]]", error);
    return Response.json({ error: "Failed to delete quote." }, { status: 500 });
  }
}

function isPrismaNotFound(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "P2025"
  );
}
