import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { FeatureAvailability, AddOnPricingModel } from "@/src/generated/prisma/client";

// PATCH /api/features/[id]/tiers/[tierId]
// Body: { availability, pricingModel?, price? }
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; tierId: string }> }
) {
  const { id: featureId, tierId } = await params;

  try {
    const body = await request.json();
    const { availability, pricingModel, price } = body;

    // Validate availability
    const validAvailabilities = Object.values(FeatureAvailability);
    if (!availability || !validAvailabilities.includes(availability)) {
      return Response.json(
        { error: `availability must be one of: ${validAvailabilities.join(", ")}` },
        { status: 400 }
      );
    }

    // Validate add-on specific fields
    if (availability === "ADD_ON") {
      const validModels = Object.values(AddOnPricingModel);
      if (!pricingModel || !validModels.includes(pricingModel)) {
        return Response.json(
          { error: `pricingModel must be one of: ${validModels.join(", ")} when availability is ADD_ON` },
          { status: 400 }
        );
      }
      if (price === undefined || price === null || isNaN(Number(price)) || Number(price) < 0) {
        return Response.json({ error: "price must be a non-negative number for ADD_ON features." }, { status: 400 });
      }
    }

    const data: {
      availability: FeatureAvailability;
      pricingModel: AddOnPricingModel | null;
      price: number | null;
    } = {
      availability: availability as FeatureAvailability,
      pricingModel: availability === "ADD_ON" ? (pricingModel as AddOnPricingModel) : null,
      price: availability === "ADD_ON" ? Number(price) : null,
    };

    // Upsert: create if not exists, update if exists
    const featureTier = await prisma.featureTier.upsert({
      where: { featureId_tierId: { featureId, tierId } },
      update: data,
      create: { featureId, tierId, ...data },
      include: {
        tier: { select: { id: true, name: true, basePricePerSeat: true } },
      },
    });

    return Response.json(featureTier);
  } catch (error) {
    console.error("[PATCH /api/features/[id]/tiers/[tierId]]", error);
    return Response.json({ error: "Failed to update feature-tier configuration." }, { status: 500 });
  }
}
