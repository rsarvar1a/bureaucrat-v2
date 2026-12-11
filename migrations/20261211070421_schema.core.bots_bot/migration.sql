CREATE TABLE "core"."Bot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"guild" bigint NOT NULL,
	"member" bigint UNIQUE GENERATED ALWAYS AS IDENTITY (sequence name "core"."Bot_member_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 4194303 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"avatar" text,
	"tokenHash" text UNIQUE,
	"createdBy" bigint NOT NULL,
	"retiredAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "Bot_guild_name_unique" UNIQUE("guild","name")
);
