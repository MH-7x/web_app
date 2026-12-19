-- CreateTable
CREATE TABLE "ContentPillar" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPillar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialCalendar" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "months" INTEGER NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "keywords" TEXT NOT NULL,
    "pillars" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "postingDays" TEXT NOT NULL DEFAULT '[0,2,4]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialCalendar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialPost" (
    "id" TEXT NOT NULL,
    "calendarId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "pillarId" TEXT,
    "weekNumber" INTEGER NOT NULL,
    "postDate" TIMESTAMP(3) NOT NULL,
    "postTime" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'both',
    "language" TEXT NOT NULL DEFAULT 'en',
    "caption" TEXT NOT NULL,
    "hashtags" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "imagePrompt" TEXT NOT NULL,
    "primaryKeyword" TEXT NOT NULL,
    "locationKeywords" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "humanizedCaption" TEXT,
    "isEdited" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientActivityLog" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "subtype" TEXT,
    "description" TEXT NOT NULL,
    "linkTo" TEXT,
    "metadata" TEXT NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContentPillar_clientId_idx" ON "ContentPillar"("clientId");

-- CreateIndex
CREATE INDEX "SocialCalendar_clientId_createdAt_idx" ON "SocialCalendar"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "SocialPost_calendarId_postDate_idx" ON "SocialPost"("calendarId", "postDate");

-- CreateIndex
CREATE INDEX "SocialPost_clientId_idx" ON "SocialPost"("clientId");

-- CreateIndex
CREATE INDEX "SocialPost_pillarId_idx" ON "SocialPost"("pillarId");

-- CreateIndex
CREATE INDEX "ClientActivityLog_clientId_createdAt_idx" ON "ClientActivityLog"("clientId", "createdAt");

-- AddForeignKey
ALTER TABLE "ContentPillar" ADD CONSTRAINT "ContentPillar_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialCalendar" ADD CONSTRAINT "SocialCalendar_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_calendarId_fkey" FOREIGN KEY ("calendarId") REFERENCES "SocialCalendar"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialPost" ADD CONSTRAINT "SocialPost_pillarId_fkey" FOREIGN KEY ("pillarId") REFERENCES "ContentPillar"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientActivityLog" ADD CONSTRAINT "ClientActivityLog_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

