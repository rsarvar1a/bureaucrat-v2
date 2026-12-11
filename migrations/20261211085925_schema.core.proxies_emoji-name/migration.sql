ALTER TABLE "core"."BorrowedEmoji" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "core"."BorrowedEmoji" ADD COLUMN "animated" boolean DEFAULT false NOT NULL;