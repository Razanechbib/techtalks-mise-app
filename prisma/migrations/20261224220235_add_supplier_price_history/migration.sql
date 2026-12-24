-- CreateTable
CREATE TABLE "SupplierPriceHistory" (
    "id" TEXT NOT NULL,
    "supplierIngredientId" TEXT NOT NULL,
    "purchasePrice" DECIMAL(10,2) NOT NULL,
    "packSize" DECIMAL(10,3) NOT NULL,
    "packUnit" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPriceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupplierPriceHistory_supplierIngredientId_effectiveDate_idx" ON "SupplierPriceHistory"("supplierIngredientId", "effectiveDate");

-- AddForeignKey
ALTER TABLE "SupplierPriceHistory" ADD CONSTRAINT "SupplierPriceHistory_supplierIngredientId_fkey" FOREIGN KEY ("supplierIngredientId") REFERENCES "SupplierIngredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
