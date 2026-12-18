ALTER TABLE "Vendor" ADD COLUMN "nextRestockAt" DATETIME;

CREATE TABLE "VendorStock" (
  "vendorId" TEXT NOT NULL,
  "slot" INTEGER NOT NULL CHECK ("slot" >= 0),
  "itemId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 0 CHECK ("quantity" >= 0),
  "priceMinor" INTEGER NOT NULL CHECK ("priceMinor" > 0),
  CONSTRAINT "VendorStock_pkey" PRIMARY KEY ("vendorId", "slot"),
  CONSTRAINT "VendorStock_vendorId_fkey"
    FOREIGN KEY ("vendorId") REFERENCES "Vendor" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "VendorStock_itemId_fkey"
    FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "VendorStock_itemId_idx" ON "VendorStock" ("itemId");
