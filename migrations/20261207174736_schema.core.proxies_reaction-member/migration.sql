ALTER TABLE "core"."MaskedReaction" ADD COLUMN "member" bigint;--> statement-breakpoint
ALTER TABLE "core"."MaskedReaction" ALTER COLUMN "seat" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."MaskedReaction" ADD CONSTRAINT "MaskedReaction_message_member_emoji_unique" UNIQUE("message","member","emoji");