// Self-bootstrapping schema. The app runs on Vercel where the Prisma CLI
// (db push / migrate) can't be invoked at build time from a local machine, so
// we create the tables on first use via idempotent raw SQL. This only runs once
// per server process.
import { getPrisma } from './prisma'

let ready = null

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "isAadhaarVerified" BOOLEAN NOT NULL DEFAULT false,
    "aadhaarLastFour" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");`,
  `CREATE TABLE IF NOT EXISTS "Grievance" (
    "id" TEXT NOT NULL,
    "trackingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "welfareId" TEXT NOT NULL,
    "issue" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "lat" TEXT,
    "lng" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "resolution" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Grievance_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Grievance_trackingId_key" ON "Grievance"("trackingId");`,
  `ALTER TABLE "Grievance" ADD COLUMN IF NOT EXISTS "attachment" TEXT;`,
  `ALTER TABLE "Grievance" ADD COLUMN IF NOT EXISTS "location" TEXT;`,
  `CREATE TABLE IF NOT EXISTS "Official" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Official_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Official_email_key" ON "Official"("email");`,
  // Official onboarding: posting details, automated confidence, the OTP gate
  // and the re-verification clock. Added with IF NOT EXISTS so existing
  // deployments upgrade in place on first request.
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "department" TEXT NOT NULL DEFAULT '';`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'pending_official_verification';`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "confidence" TEXT NOT NULL DEFAULT 'standard';`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "rolePattern" TEXT;`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "otpVerified" BOOLEAN NOT NULL DEFAULT false;`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3);`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "reverifyAt" TIMESTAMP(3);`,
  `ALTER TABLE "Official" ADD COLUMN IF NOT EXISTS "reviewedBy" TEXT;`,
  `CREATE TABLE IF NOT EXISTS "ChatBan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "offenseCount" INTEGER NOT NULL DEFAULT 0,
    "bannedUntil" TIMESTAMP(3),
    "reason" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChatBan_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ChatBan_userId_key" ON "ChatBan"("userId");`,
  `CREATE TABLE IF NOT EXISTS "ChatReport" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "messageId" TEXT,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ChatReport_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "CommunityMessage" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityMessage_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "CommunityMessage_category_idx" ON "CommunityMessage"("category");`,
  // Composite (category, createdAt) index: the Peer Connect read is a
  // per-category, time-ordered last-100 query. This makes it a tight index scan
  // instead of a sort over every row in the category, which is what keeps the
  // chat fast once a category has thousands of messages.
  `CREATE INDEX IF NOT EXISTS "CommunityMessage_category_createdAt_idx" ON "CommunityMessage"("category", "createdAt");`,
  `ALTER TABLE "CommunityMessage" ADD COLUMN IF NOT EXISTS "userId" TEXT;`,
  `ALTER TABLE "CommunityMessage" ADD COLUMN IF NOT EXISTS "hiddenFor" TEXT;`,
  `CREATE TABLE IF NOT EXISTS "Suggestion" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "district" TEXT,
    "state" TEXT,
    "attachment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Suggestion_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE TABLE IF NOT EXISTS "CommunityGroup" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdBy" TEXT,
    "createdById" TEXT,
    "members" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CommunityGroup_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CommunityGroup_key_key" UNIQUE ("key")
  );`,
  // Privacy-friendly page-view analytics: counts by path + UTC day only. No
  // IPs, no user ids, no cookies, no user agents — the raw data is unresolvable.
  `CREATE TABLE IF NOT EXISTS "PageView" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "PageView_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "PageView_day_idx" ON "PageView"("day");`,
  // Two-step sign-in OTP challenges. Only a SHA-256 hash of the code is ever
  // stored; the challenge expires and attempts are bounded.
  `CREATE TABLE IF NOT EXISTS "LoginOtp" (
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LoginOtp_pkey" PRIMARY KEY ("email")
  );`,
  `CREATE TABLE IF NOT EXISTS "Feedback" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "category" TEXT,
    "rating" INTEGER,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
  );`,
]

export async function ensureDb(p) {
  if (!p) return
  if (ready) return ready
  ready = (async () => {
    for (const sql of STATEMENTS) {
      await p.$executeRawUnsafe(sql)
    }
  })().catch((e) => {
    ready = null
    throw e
  })
  return ready
}
