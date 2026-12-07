CREATE TABLE "core"."BoothEcho" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"origin" bigint NOT NULL,
	"channel" bigint NOT NULL,
	"message" bigint NOT NULL UNIQUE,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "BoothEcho_origin_channel_index" ON "core"."BoothEcho" ("origin","channel");--> statement-breakpoint
ALTER TABLE "core"."BoothEcho" ADD CONSTRAINT "BoothEcho_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;