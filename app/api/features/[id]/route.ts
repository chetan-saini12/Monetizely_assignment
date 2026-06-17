import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/features/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const feature = await prisma.feature.findUnique({
      where: { id },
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
    if (!feature) return Response.json({ error: "Feature not found." }, { status: 404 });
    return Response.json(feature);
  } catch (error) {
    console.error("[GET /api/features/[id]]", error);
    return Response.json({ error: "Failed to fetch feature." }, { status: 500 });
  }
}

// PUT /api/features/[id] — rename feature
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return Response.json({ error: "Feature name cannot be empty." }, { status: 400 });
    }

    const feature = await prisma.feature.update({
      where: { id },
      data: { name: name.trim() },
      include: {
        product: { select: { id: true, name: true } },
        featureTiers: {
          include: { tier: { select: { id: true, name: true, basePricePerSeat: true } } },
        },
      },
    });

    return Response.json(feature);
  } catch (error: unknown) {
    if (isPrismaNotFound(error)) return Response.json({ error: "Feature not found." }, { status: 404 });
    console.error("[PUT /api/features/[id]]", error);
    return Response.json({ error: "Failed to update feature." }, { status: 500 });
  }
}

// DELETE /api/features/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await prisma.feature.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error: unknown) {
    if (isPrismaNotFound(error)) return Response.json({ error: "Feature not found." }, { status: 404 });
    console.error("[DELETE /api/features/[id]]", error);
    return Response.json({ error: "Failed to delete feature." }, { status: 500 });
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
