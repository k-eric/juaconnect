-- CreateIndex
CREATE INDEX "Hub_operatorId_idx" ON "Hub"("operatorId");

-- AddForeignKey
ALTER TABLE "Hub" ADD CONSTRAINT "Hub_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
