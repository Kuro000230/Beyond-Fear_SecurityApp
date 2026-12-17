-- AlterTable
ALTER TABLE "TrustedContact" ADD COLUMN     "receivesSos" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "SosRecipient" ADD COLUMN     "alertedUserId" UUID;

-- CreateIndex
CREATE INDEX "SosRecipient_alertedUserId_idx" ON "SosRecipient"("alertedUserId");

-- AddForeignKey
ALTER TABLE "SosRecipient" ADD CONSTRAINT "SosRecipient_alertedUserId_fkey" FOREIGN KEY ("alertedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
