import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/tiers?productId=... — list all tiers (optionally filtered)
export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId");

  try {
    const tiers = await prisma.tier.findMany({
      where: productId ? { productId } : undefined,
      include: {
        product: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    return Response.json(tiers);
  } catch (error) {
    console.error("[GET /api/tiers]", error);
    return Response.json({ error: "Failed to fetch tiers." }, { status: 500 });
  }
}

// POST /api/tiers — create a new tier
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, basePricePerSeat, productId } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return Response.json({ error: "Tier name is required." }, { status: 400 });
    }
    if (basePricePerSeat === undefined || isNaN(Number(basePricePerSeat)) || Number(basePricePerSeat) < 0) {
      return Response.json({ error: "A valid base price per seat is required." }, { status: 400 });
    }
    if (!productId || typeof productId !== "string") {
      return Response.json({ error: "A productId is required." }, { status: 400 });
    }

    // Ensure product exists
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    const tier = await prisma.tier.create({
      data: {
        name: name.trim(),
        basePricePerSeat: Number(basePricePerSeat),
        productId,
      },
      include: {
        product: { select: { id: true, name: true } },
      },
    });

    return Response.json(tier, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tiers]", error);
    return Response.json({ error: "Failed to create tier." }, { status: 500 });
  }
}
