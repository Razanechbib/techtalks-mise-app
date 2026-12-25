-- CreateTable
CREATE TABLE "DailySale" (
    "id" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "saleDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailySale_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DailySale_saleDate_idx" ON "DailySale"("saleDate");

-- CreateIndex
CREATE UNIQUE INDEX "DailySale_recipeId_saleDate_key" ON "DailySale"("recipeId", "saleDate");

-- AddForeignKey
ALTER TABLE "DailySale" ADD CONSTRAINT "DailySale_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
