import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/products — list all products with related counts
export async function GET(_request: NextRequest) {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { tiers: true, features: true },
        },
      },
    });
    return Response.json(products);
  } catch (error) {
    console.error("[GET /api/products]", error);
    return Response.json({ error: "Failed to fetch products." }, { status: 500 });
  }
}

// POST /api/products — create a new product
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return Response.json({ error: "Product name is required." }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: { name: name.trim() },
      include: {
        _count: { select: { tiers: true, features: true } },
      },
    });

    return Response.json(product, { status: 201 });
  } catch (error) {
    console.error("[POST /api/products]", error);
    return Response.json({ error: "Failed to create product." }, { status: 500 });
  }
}
