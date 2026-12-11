CREATE TABLE "core"."FeedEvent" (
	"seq" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "core"."FeedEvent_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"game" uuid NOT NULL,
	"kind" text NOT NULL,
	"origin" text NOT NULL,
	"channel" bigint,
	"audience" uuid[],
	"message" bigint,
	"payload" jsonb NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."FeedMark" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "FeedMark_game_key_unique" UNIQUE("game","key")
);
--> statement-breakpoint
CREATE INDEX "FeedEvent_game_seq_index" ON "core"."FeedEvent" ("game","seq");--> statement-breakpoint
CREATE INDEX "FeedEvent_game_message_index" ON "core"."FeedEvent" ("game","message");--> statement-breakpoint
ALTER TABLE "core"."FeedEvent" ADD CONSTRAINT "FeedEvent_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."FeedMark" ADD CONSTRAINT "FeedMark_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;