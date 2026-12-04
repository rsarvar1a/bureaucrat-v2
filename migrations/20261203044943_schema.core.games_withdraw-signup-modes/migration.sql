ALTER TABLE "core"."Game" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "core"."Game" ADD COLUMN "withdrawnAt" timestamp;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "playerSignups" "core"."SignupMode" DEFAULT 'applications'::"core"."SignupMode" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "kibitzerSignups" "core"."SignupMode" DEFAULT 'applications'::"core"."SignupMode" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "storytellerSignups" "core"."SignupMode" DEFAULT 'applications'::"core"."SignupMode" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."Queue" ADD COLUMN "bounceback" integer;