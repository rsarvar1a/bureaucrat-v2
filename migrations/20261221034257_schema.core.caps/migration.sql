CREATE TYPE "core"."PostCapMode" AS ENUM('off', 'soft', 'hard');--> statement-breakpoint
CREATE TABLE "core"."SeatPosts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"seat" uuid NOT NULL,
	"phase" uuid NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"quietUntil" integer DEFAULT 0 NOT NULL,
	"notice" bigint,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "SeatPosts_seat_phase_unique" UNIQUE("seat","phase")
);
--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "postCapMode" "core"."PostCapMode" DEFAULT 'off'::"core"."PostCapMode" NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."GameSettings" ADD COLUMN "postCap" integer;--> statement-breakpoint
ALTER TABLE "core"."SeatPosts" ADD CONSTRAINT "SeatPosts_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."SeatPosts" ADD CONSTRAINT "SeatPosts_seat_Seating_id_fkey" FOREIGN KEY ("seat") REFERENCES "core"."Seating"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."SeatPosts" ADD CONSTRAINT "SeatPosts_phase_GamePhase_id_fkey" FOREIGN KEY ("phase") REFERENCES "core"."GamePhase"("id") ON DELETE CASCADE;