-- AlterTable
ALTER TABLE "goals" ADD COLUMN "postponedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "backlog_goals" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "notes" TEXT,
    "type" "GoalType" NOT NULL,
    "priority" "GoalPriority" NOT NULL DEFAULT 'MEDIUM',
    "targetValue" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "backlog_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "backlog_goals_categoryId_idx" ON "backlog_goals"("categoryId");

-- AddForeignKey
ALTER TABLE "backlog_goals" ADD CONSTRAINT "backlog_goals_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
