-- CreateEnum
CREATE TYPE "AdPosition" AS ENUM ('HEADER_LEADERBOARD', 'HOME_SIDEBAR', 'HOME_MID_BANNER', 'ARTICLE_TOP', 'ARTICLE_BOTTOM', 'CATEGORY_TOP');

-- CreateEnum
CREATE TYPE "AdFormat" AS ENUM ('IMAGE_BANNER', 'HTML_CODE');

-- CreateTable
CREATE TABLE "AdBanner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" "AdPosition" NOT NULL,
    "format" "AdFormat" NOT NULL DEFAULT 'IMAGE_BANNER',
    "imageUrl" TEXT,
    "targetUrl" TEXT,
    "altText" TEXT,
    "htmlCode" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AdBanner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdBanner_position_isActive_sortOrder_idx" ON "AdBanner"("position", "isActive", "sortOrder");
