/*
  Warnings:

  - Added the required column `hubId` to the `BatteryLoan` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "BatteryLoan" ADD COLUMN     "hubId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "BatteryLoan_hubId_status_idx" ON "BatteryLoan"("hubId", "status");

-- AddForeignKey
ALTER TABLE "BatteryLoan" ADD CONSTRAINT "BatteryLoan_hubId_fkey" FOREIGN KEY ("hubId") REFERENCES "Hub"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
