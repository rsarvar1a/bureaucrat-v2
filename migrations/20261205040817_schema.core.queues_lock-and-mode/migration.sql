CREATE TYPE "core"."QueueMode" AS ENUM('threads', 'channel');--> statement-breakpoint
ALTER TABLE "core"."Queue" ADD COLUMN "locked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."Queue" ADD COLUMN "mode" "core"."QueueMode" DEFAULT 'threads'::"core"."QueueMode" NOT NULL;