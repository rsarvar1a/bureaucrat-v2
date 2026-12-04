ALTER TYPE "core"."Role" ADD VALUE 'Backpacker';--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "backpackerSignups" "core"."SignupMode" DEFAULT 'closed'::"core"."SignupMode" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."Signup" ADD COLUMN "follows" bigint;--> statement-breakpoint
ALTER TABLE "core"."Signup" ADD COLUMN "hostAgreedAt" timestamp;--> statement-breakpoint
ALTER TABLE "core"."QueueEntrySignup" ADD COLUMN "follows" bigint;--> statement-breakpoint
ALTER TABLE "core"."Follow" ADD CONSTRAINT "Follow_follower_unique" UNIQUE("follower");