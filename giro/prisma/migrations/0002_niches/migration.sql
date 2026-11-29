-- Niches: a store has a kind (carros, motos, celulares, imoveis) and each item keeps its kind-specific fields in "specs".

-- AlterTable
ALTER TABLE "Dealer" ADD COLUMN     "license" TEXT,
ADD COLUMN     "niche" TEXT NOT NULL DEFAULT 'carros';

-- AlterTable
ALTER TABLE "Car" ADD COLUMN     "specs" JSONB NOT NULL DEFAULT '{}';

-- Move the existing car fields into specs before dropping their columns
UPDATE "Car" SET "specs" = jsonb_strip_nulls(jsonb_build_object(
  'year', "year", 'km', "km", 'gear', "gear", 'fuel', "fuel", 'body', "body", 'color', "color"));

ALTER TABLE "Car" DROP COLUMN "body",
DROP COLUMN "color",
DROP COLUMN "fuel",
DROP COLUMN "gear",
DROP COLUMN "km",
DROP COLUMN "year";
