-- Upgrade SocialCalendar and SocialPost from v1 (content pillars) to v2 (parasite SEO + sitemap scraper + banner prompts).

-- 1. Drop ForeignKey and Index for ContentPillar on SocialPost
ALTER TABLE "SocialPost" DROP CONSTRAINT IF EXISTS "SocialPost_pillarId_fkey";
DROP INDEX IF EXISTS "SocialPost_pillarId_idx";

-- 2. Update SocialCalendar columns
ALTER TABLE "SocialCalendar" ADD COLUMN "postsPerWeek" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "SocialCalendar" ADD COLUMN "websiteUrl" TEXT;
ALTER TABLE "SocialCalendar" DROP COLUMN IF EXISTS "pillars";

-- 3. Add new SocialPost columns (nullable temporarily to backfill any existing v1 rows)
ALTER TABLE "SocialPost" ADD COLUMN "postNumber" INTEGER;
ALTER TABLE "SocialPost" ADD COLUMN "overview" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "whyChooseUs" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "contactInfo" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "fullCaption" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "pageUrl" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "bannerPrompt" TEXT;
ALTER TABLE "SocialPost" ADD COLUMN "imageName" TEXT;

-- Backfill existing v1 posts cleanly
WITH numbered AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (PARTITION BY "calendarId" ORDER BY "postDate" ASC, "postTime" ASC, "createdAt" ASC) AS rn
  FROM "SocialPost"
)
UPDATE "SocialPost" sp
SET
  "postNumber" = numbered.rn,
  "overview" = COALESCE(sp."humanizedCaption", sp."caption", ''),
  "whyChooseUs" = '[]',
  "contactInfo" = '',
  "fullCaption" = COALESCE(sp."humanizedCaption", sp."caption", ''),
  "bannerPrompt" = COALESCE(sp."imagePrompt", ''),
  "imageName" = numbered.rn || '_' || COALESCE(NULLIF(TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(sp."primaryKeyword"), '[^a-z0-9]+', '-', 'g')), ''), 'post') || '.png',
  "status" = CASE WHEN sp."status" = 'humanized' THEN 'approved' ELSE sp."status" END
FROM numbered
WHERE sp."id" = numbered."id";

-- Enforce NOT NULL on new v2 columns
ALTER TABLE "SocialPost" ALTER COLUMN "postNumber" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "overview" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "whyChooseUs" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "contactInfo" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "fullCaption" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "bannerPrompt" SET NOT NULL;
ALTER TABLE "SocialPost" ALTER COLUMN "imageName" SET NOT NULL;

-- Drop v1 columns from SocialPost
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "pillarId";
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "weekNumber";
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "caption";
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "imagePrompt";
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "locationKeywords";
ALTER TABLE "SocialPost" DROP COLUMN IF EXISTS "humanizedCaption";

-- 4. Drop ContentPillar table
ALTER TABLE "ContentPillar" DROP CONSTRAINT IF EXISTS "ContentPillar_clientId_fkey";
DROP TABLE IF EXISTS "ContentPillar";
