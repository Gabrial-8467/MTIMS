/*
  Warnings:

  - The `taxCalculation` column on the `TaxSetting` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "TaxCalculationType" AS ENUM ('exclusive', 'inclusive');

-- AlterTable
ALTER TABLE "TaxSetting" DROP COLUMN "taxCalculation",
ADD COLUMN     "taxCalculation" "TaxCalculationType" NOT NULL DEFAULT 'exclusive';
