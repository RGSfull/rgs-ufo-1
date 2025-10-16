-- CreateTable
CREATE TABLE "ArchiveMessage" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "contentHash" TEXT NOT NULL,
    "prevHash" TEXT,
    "chainHash" TEXT NOT NULL,

    CONSTRAINT "ArchiveMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArchiveMessage_threadId_createdAt_idx" ON "ArchiveMessage"("threadId", "createdAt");
