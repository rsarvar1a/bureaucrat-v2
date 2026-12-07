CREATE TYPE "core"."HydraSplits" AS ENUM('known', 'hidden');--> statement-breakpoint
ALTER TYPE "core"."ProxyVia" ADD VALUE 'booth';--> statement-breakpoint
ALTER TYPE "core"."ThreadType" ADD VALUE 'booth';--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "hydraSplits" "core"."HydraSplits" DEFAULT 'known'::"core"."HydraSplits" NOT NULL;