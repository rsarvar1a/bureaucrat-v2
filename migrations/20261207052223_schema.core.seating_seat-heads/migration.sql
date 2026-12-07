CREATE TABLE "core"."SeatHead" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"seat" uuid NOT NULL,
	"participant" uuid NOT NULL UNIQUE,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "core"."SeatHead" ADD CONSTRAINT "SeatHead_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."SeatHead" ADD CONSTRAINT "SeatHead_seat_Seating_id_fkey" FOREIGN KEY ("seat") REFERENCES "core"."Seating"("id");--> statement-breakpoint
ALTER TABLE "core"."SeatHead" ADD CONSTRAINT "SeatHead_participant_Participant_id_fkey" FOREIGN KEY ("participant") REFERENCES "core"."Participant"("id");--> statement-breakpoint
ALTER TABLE "core"."SeatHead" ADD CONSTRAINT "SeatHead_game_seat_Seating_game_id_fkey" FOREIGN KEY ("game","seat") REFERENCES "core"."Seating"("game","id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."SeatHead" ADD CONSTRAINT "SeatHead_game_participant_Participant_game_id_fkey" FOREIGN KEY ("game","participant") REFERENCES "core"."Participant"("game","id") ON DELETE CASCADE;