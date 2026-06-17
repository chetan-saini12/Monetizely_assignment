import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/products/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        tiers: { orderBy: { createdAt: "asc" } },
        features: { orderBy: { createdAt: "asc" } },
        _count: { select: { tiers: true, features: true } },
      },
    });

    if (!product) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    return Response.json(product);
  } catch (error) {
    console.error("[GET /api/products/[id]]", error);
    return Response.json({ error: "Failed to fetch product." }, { status: 500 });
  }
}

// PUT /api/products/[id] — rename a product
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return Response.json({ error: "Product name cannot be empty." }, { status: 400 });
    }

    const product = await prisma.product.update({
      where: { id },
      data: { name: name.trim() },
      include: {
        _count: { select: { tiers: true, features: true } },
      },
    });

    return Response.json(product);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
    console.error("[PUT /api/products/[id]]", error);
    return Response.json({ error: "Failed to update product." }, { status: 500 });
  }
}

// DELETE /api/products/[id] — cascade-deletes tiers, features, featureTiers
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    await prisma.product.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "P2025"
    ) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }
    console.error("[DELETE /api/products/[id]]", error);
    return Response.json({ error: "Failed to delete product." }, { status: 500 });
  }
}
