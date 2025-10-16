-- CreateTable
CREATE TABLE "DmMessageReaction" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DmMessageReaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DmMessageReaction_messageId_idx" ON "DmMessageReaction"("messageId");

-- CreateIndex
CREATE UNIQUE INDEX "DmMessageReaction_messageId_userId_emoji_key" ON "DmMessageReaction"("messageId", "userId", "emoji");

-- AddForeignKey
ALTER TABLE "DmMessage" ADD CONSTRAINT "DmMessage_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "DmMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DmMessageReaction" ADD CONSTRAINT "DmMessageReaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "DmMessage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DmMessageReaction" ADD CONSTRAINT "DmMessageReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
