import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/tiers/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const tier = await prisma.tier.findUnique({
      where: { id },
      include: {
        product: { select: { id: true, name: true } },
        featureTiers: {
          include: {
            feature: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!tier) {
      return Response.json({ error: "Tier not found." }, { status: 404 });
    }

    return Response.json(tier);
  } catch (error) {
    console.error("[GET /api/tiers/[id]]", error);
    return Response.json({ error: "Failed to fetch tier." }, { status: 500 });
  }
}

// PUT /api/tiers/[id] — update name and/or base price
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const body = await request.json();
    const { name, basePricePerSeat } = body;

    const updates: { name?: string; basePricePerSeat?: number } = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim() === "") {
        return Response.json({ error: "Tier name cannot be empty." }, { status: 400 });
      }
      updates.name = name.trim();
    }

    if (basePricePerSeat !== undefined) {
      if (isNaN(Number(basePricePerSeat)) || Number(basePricePerSeat) < 0) {
        return Response.json({ error: "Invalid base price per seat." }, { status: 400 });
      }
      updates.basePricePerSeat = Number(basePricePerSeat);
    }

    if (Object.keys(updates).length === 0) {
      return Response.json({ error: "No fields to update." }, { status: 400 });
    }

    const tier = await prisma.tier.update({
      where: { id },
      data: updates,
      include: {
        product: { select: { id: true, name: true } },
      },
    });

    return Response.json(tier);
  } catch (error: unknown) {
    // Prisma not-found error code
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      return Response.json({ error: "Tier not found." }, { status: 404 });
    }
    console.error("[PUT /api/tiers/[id]]", error);
    return Response.json({ error: "Failed to update tier." }, { status: 500 });
  }
}

// DELETE /api/tiers/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await prisma.tier.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      return Response.json({ error: "Tier not found." }, { status: 404 });
    }
    console.error("[DELETE /api/tiers/[id]]", error);
    return Response.json({ error: "Failed to delete tier." }, { status: 500 });
  }
}
