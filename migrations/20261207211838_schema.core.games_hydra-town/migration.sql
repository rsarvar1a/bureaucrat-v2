ALTER TYPE "core"."ThreadType" ADD VALUE 'town';--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "hydraTown" boolean DEFAULT false NOT NULL;