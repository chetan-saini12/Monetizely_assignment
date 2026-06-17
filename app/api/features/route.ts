import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/features?productId=... — list features (optionally by product), including their FeatureTier configs
export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("productId");

  try {
    const features = await prisma.feature.findMany({
      where: productId ? { productId } : undefined,
      orderBy: { createdAt: "asc" },
      include: {
        product: { select: { id: true, name: true } },
        featureTiers: {
          include: {
            tier: { select: { id: true, name: true, basePricePerSeat: true } },
          },
          orderBy: { tier: { createdAt: "asc" } },
        },
      },
    });

    return Response.json(features);
  } catch (error) {
    console.error("[GET /api/features]", error);
    return Response.json({ error: "Failed to fetch features." }, { status: 500 });
  }
}

// POST /api/features — create a feature and auto-create NOT_AVAILABLE FeatureTier rows for every tier in the product
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, productId } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return Response.json({ error: "Feature name is required." }, { status: 400 });
    }
    if (!productId || typeof productId !== "string") {
      return Response.json({ error: "A productId is required." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { tiers: { select: { id: true } } },
    });
    if (!product) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    // Create feature + FeatureTier stubs in one transaction
    const feature = await prisma.$transaction(async (tx) => {
      const created = await tx.feature.create({
        data: { name: name.trim(), productId },
      });

      if (product.tiers.length > 0) {
        await tx.featureTier.createMany({
          data: product.tiers.map((tier) => ({
            featureId: created.id,
            tierId: tier.id,
            availability: "NOT_AVAILABLE" as const,
          })),
        });
      }

      return tx.feature.findUnique({
        where: { id: created.id },
        include: {
          product: { select: { id: true, name: true } },
          featureTiers: {
            include: {
              tier: { select: { id: true, name: true, basePricePerSeat: true } },
            },
          },
        },
      });
    });

    return Response.json(feature, { status: 201 });
  } catch (error) {
    console.error("[POST /api/features]", error);
    return Response.json({ error: "Failed to create feature." }, { status: 500 });
  }
}
