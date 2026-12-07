CREATE TABLE "core"."MaskedReaction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"seat" uuid NOT NULL,
	"channel" bigint NOT NULL,
	"message" bigint NOT NULL,
	"emoji" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "MaskedReaction_message_seat_emoji_unique" UNIQUE("message","seat","emoji")
);
--> statement-breakpoint
ALTER TABLE "core"."MaskedReaction" ADD CONSTRAINT "MaskedReaction_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."MaskedReaction" ADD CONSTRAINT "MaskedReaction_seat_Seating_id_fkey" FOREIGN KEY ("seat") REFERENCES "core"."Seating"("id") ON DELETE CASCADE;