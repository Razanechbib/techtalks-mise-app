-- CreateTable
CREATE TABLE "AppSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "foodCostThreshold" DECIMAL(5,2) NOT NULL DEFAULT 35,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecipeCostHistory" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL,
    "costPerYield" DECIMAL(12,4) NOT NULL,
    "sellingPrice" DECIMAL(10,2),
    "foodCostPercentage" DECIMAL(7,2),
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecipeCostHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodCostAlert" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "foodCostPercentage" DECIMAL(7,2) NOT NULL,
    "threshold" DECIMAL(5,2) NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "FoodCostAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RecipeCostHistory_recipeId_recordedAt_idx" ON "RecipeCostHistory"("recipeId", "recordedAt");

-- CreateIndex
CREATE INDEX "FoodCostAlert_recipeId_createdAt_idx" ON "FoodCostAlert"("recipeId", "createdAt");

-- AddForeignKey
ALTER TABLE "RecipeCostHistory" ADD CONSTRAINT "RecipeCostHistory_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodCostAlert" ADD CONSTRAINT "FoodCostAlert_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
