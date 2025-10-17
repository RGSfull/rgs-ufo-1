/*
  Warnings:

  - You are about to drop the column `ownerId` on the `Contact` table. All the data in the column will be lost.
  - You are about to drop the column `peerId` on the `Contact` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[requesterId,targetId]` on the table `Contact` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `requesterId` to the `Contact` table without a default value. This is not possible if the table is not empty.
  - Added the required column `targetId` to the `Contact` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Contact` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('PENDING', 'CONFIRMED');

-- DropIndex
DROP INDEX "Contact_ownerId_peerId_key";

-- AlterTable
-- safer: add new nullable columns, copy data, then set NOT NULL and drop old columns
ALTER TABLE "Contact" ADD COLUMN "requesterId" TEXT;
ALTER TABLE "Contact" ADD COLUMN "targetId" TEXT;
ALTER TABLE "Contact" ADD COLUMN "status" "ContactStatus" NOT NULL DEFAULT 'PENDING';
-- add updatedAt with default to populate existing rows
ALTER TABLE "Contact" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT now();

-- copy data from old columns into new ones
UPDATE "Contact" SET "requesterId" = "ownerId", "targetId" = "peerId" WHERE "requesterId" IS NULL OR "targetId" IS NULL;

-- ensure no nulls remain, then make columns NOT NULL
ALTER TABLE "Contact" ALTER COLUMN "requesterId" SET NOT NULL;
ALTER TABLE "Contact" ALTER COLUMN "targetId" SET NOT NULL;

-- drop old columns
ALTER TABLE "Contact" DROP COLUMN "ownerId";
ALTER TABLE "Contact" DROP COLUMN "peerId";

-- CreateIndex
CREATE INDEX "contact_inbox_idx" ON "Contact"("targetId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_requesterId_targetId_key" ON "Contact"("requesterId", "targetId");
