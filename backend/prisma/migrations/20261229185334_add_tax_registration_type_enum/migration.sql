/*
  Warnings:

  - The `registrationType` column on the `TaxSetting` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "TaxRegistrationType" AS ENUM ('GST', 'VAT', 'SALES_TAX', 'EIN', 'NONE');

-- AlterTable
ALTER TABLE "TaxSetting" DROP COLUMN "registrationType",
ADD COLUMN     "registrationType" "TaxRegistrationType" NOT NULL DEFAULT 'GST';
