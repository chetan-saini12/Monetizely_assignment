-- CreateEnum
CREATE TYPE "FeatureAvailability" AS ENUM ('INCLUDED', 'ADD_ON', 'NOT_AVAILABLE');

-- CreateEnum
CREATE TYPE "AddOnPricingModel" AS ENUM ('FIXED_MONTHLY', 'PER_SEAT', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "TermLength" AS ENUM ('MONTHLY', 'ANNUAL', 'TWO_YEAR');

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "basePricePerSeat" DOUBLE PRECISION NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Feature" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Feature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeatureTier" (
    "id" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,
    "tierId" TEXT NOT NULL,
    "availability" "FeatureAvailability" NOT NULL DEFAULT 'NOT_AVAILABLE',
    "pricingModel" "AddOnPricingModel",
    "price" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tierId" TEXT NOT NULL,
    "seats" INTEGER NOT NULL,
    "termLength" "TermLength" NOT NULL,
    "discountPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteAddOn" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "featureTierId" TEXT NOT NULL,
    "seats" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuoteAddOn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Tier_productId_idx" ON "Tier"("productId");

-- CreateIndex
CREATE INDEX "Feature_productId_idx" ON "Feature"("productId");

-- CreateIndex
CREATE INDEX "FeatureTier_tierId_idx" ON "FeatureTier"("tierId");

-- CreateIndex
CREATE INDEX "FeatureTier_featureId_idx" ON "FeatureTier"("featureId");

-- CreateIndex
CREATE UNIQUE INDEX "FeatureTier_featureId_tierId_key" ON "FeatureTier"("featureId", "tierId");

-- CreateIndex
CREATE INDEX "Quote_tierId_idx" ON "Quote"("tierId");

-- CreateIndex
CREATE INDEX "QuoteAddOn_quoteId_idx" ON "QuoteAddOn"("quoteId");

-- CreateIndex
CREATE UNIQUE INDEX "QuoteAddOn_quoteId_featureTierId_key" ON "QuoteAddOn"("quoteId", "featureTierId");

-- AddForeignKey
ALTER TABLE "Tier" ADD CONSTRAINT "Tier_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Feature" ADD CONSTRAINT "Feature_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeatureTier" ADD CONSTRAINT "FeatureTier_featureId_fkey" FOREIGN KEY ("featureId") REFERENCES "Feature"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeatureTier" ADD CONSTRAINT "FeatureTier_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "Tier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "Tier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteAddOn" ADD CONSTRAINT "QuoteAddOn_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteAddOn" ADD CONSTRAINT "QuoteAddOn_featureTierId_fkey" FOREIGN KEY ("featureTierId") REFERENCES "FeatureTier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
