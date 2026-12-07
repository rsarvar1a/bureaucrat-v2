CREATE TYPE "core"."HydraRelay" AS ENUM('in-place', 'den');--> statement-breakpoint
CREATE TYPE "core"."HydraVoice" AS ENUM('separable', 'conjoined');--> statement-breakpoint
CREATE TYPE "core"."ProxyVia" AS ENUM('say', 'in-place', 'den');--> statement-breakpoint
CREATE TABLE "core"."Mouthpiece" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"seat" uuid NOT NULL,
	"prompt" bigint NOT NULL UNIQUE,
	"destination" bigint NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "Mouthpiece_seat_destination_unique" UNIQUE("seat","destination")
);
--> statement-breakpoint
CREATE TABLE "core"."ProxiedMessage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"seat" uuid,
	"author" bigint NOT NULL,
	"via" "core"."ProxyVia" NOT NULL,
	"source" bigint UNIQUE,
	"sourceChannel" bigint,
	"channel" bigint NOT NULL,
	"message" bigint UNIQUE,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "core"."Game" ADD COLUMN "webhook" bigint;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "hydraVoice" "core"."HydraVoice" DEFAULT 'separable'::"core"."HydraVoice" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "hydraRelay" "core"."HydraRelay" DEFAULT 'in-place'::"core"."HydraRelay" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."Seating" ADD COLUMN "avatar" text;--> statement-breakpoint
ALTER TABLE "core"."Mouthpiece" ADD CONSTRAINT "Mouthpiece_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."Mouthpiece" ADD CONSTRAINT "Mouthpiece_seat_Seating_id_fkey" FOREIGN KEY ("seat") REFERENCES "core"."Seating"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."ProxiedMessage" ADD CONSTRAINT "ProxiedMessage_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."ProxiedMessage" ADD CONSTRAINT "ProxiedMessage_seat_Seating_id_fkey" FOREIGN KEY ("seat") REFERENCES "core"."Seating"("id") ON DELETE SET NULL;