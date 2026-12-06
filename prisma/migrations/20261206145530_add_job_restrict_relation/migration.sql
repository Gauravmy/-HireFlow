-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Candidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "currentRole" TEXT,
    "experienceYears" REAL NOT NULL DEFAULT 0,
    "skills" TEXT NOT NULL DEFAULT '',
    "location" TEXT,
    "expectedSalary" INTEGER,
    "noticePeriodDays" INTEGER,
    "availableFrom" DATETIME,
    "jobId" TEXT,
    "hiringStage" TEXT NOT NULL DEFAULT 'APPLIED',
    "source" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Candidate_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Candidate" ("archived", "availableFrom", "createdAt", "currentRole", "email", "expectedSalary", "experienceYears", "fullName", "hiringStage", "id", "jobId", "location", "notes", "noticePeriodDays", "phone", "skills", "source", "updatedAt") SELECT "archived", "availableFrom", "createdAt", "currentRole", "email", "expectedSalary", "experienceYears", "fullName", "hiringStage", "id", "jobId", "location", "notes", "noticePeriodDays", "phone", "skills", "source", "updatedAt" FROM "Candidate";
DROP TABLE "Candidate";
ALTER TABLE "new_Candidate" RENAME TO "Candidate";
CREATE UNIQUE INDEX "Candidate_email_key" ON "Candidate"("email");
CREATE INDEX "Candidate_hiringStage_jobId_idx" ON "Candidate"("hiringStage", "jobId");
CREATE INDEX "Candidate_email_idx" ON "Candidate"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
