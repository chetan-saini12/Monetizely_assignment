import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/quotes/[id]/duplicate — duplicate a quote
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const original = await prisma.quote.findUnique({
      where: { id },
      include: { addOns: true },
    });

    if (!original)
      return Response.json({ error: "Quote not found." }, { status: 404 });

    const copy = await prisma.$transaction(async (tx) => {
      const created = await tx.quote.create({
        data: {
          name: `${original.name} (copy)`,
          tierId: original.tierId,
          seats: original.seats,
          termLength: original.termLength,
          discountPercent: original.discountPercent,
        },
      });

      if (original.addOns.length > 0) {
        await tx.quoteAddOn.createMany({
          data: original.addOns.map((ao) => ({
            quoteId: created.id,
            featureTierId: ao.featureTierId,
            seats: ao.seats,
          })),
        });
      }

      return created;
    });

    return Response.json({ id: copy.id }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/quotes/[id]/duplicate]", error);
    return Response.json({ error: "Failed to duplicate quote." }, { status: 500 });
  }
}
