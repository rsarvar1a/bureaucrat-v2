CREATE TABLE "core"."BorrowedEmoji" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"source" bigint NOT NULL UNIQUE,
	"emoji" bigint NOT NULL,
	"uses" integer DEFAULT 1 NOT NULL,
	"usedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
