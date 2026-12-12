CREATE TYPE "core"."AnnotationVia" AS ENUM('message', 'menu');--> statement-breakpoint
CREATE TYPE "core"."CitationHow" AS ENUM('forward', 'link', 'reply', 'menu');--> statement-breakpoint
CREATE TABLE "core"."Annotation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"topic" uuid NOT NULL,
	"game" uuid NOT NULL,
	"author" bigint NOT NULL,
	"authorName" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"message" bigint UNIQUE,
	"partOf" uuid,
	"via" "core"."AnnotationVia" NOT NULL,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "core"."AnnotationCitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"annotation" uuid NOT NULL,
	"position" integer NOT NULL,
	"how" "core"."CitationHow" NOT NULL,
	"cited" bigint NOT NULL,
	"channel" bigint,
	"original" bigint,
	"exact" boolean DEFAULT true NOT NULL,
	CONSTRAINT "AnnotationCitation_annotation_position_unique" UNIQUE("annotation","position")
);
--> statement-breakpoint
CREATE TABLE "core"."Topic" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"game" uuid NOT NULL,
	"guild" bigint NOT NULL,
	"channel" bigint NOT NULL,
	"thread" bigint NOT NULL UNIQUE,
	"brief" text NOT NULL,
	"kind" text,
	"span" text,
	"covers" text[] DEFAULT '{}'::text[] NOT NULL,
	"openedBy" bigint NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "core"."Annotation" ADD CONSTRAINT "Annotation_topic_Topic_id_fkey" FOREIGN KEY ("topic") REFERENCES "core"."Topic"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."Annotation" ADD CONSTRAINT "Annotation_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."Annotation" ADD CONSTRAINT "Annotation_partOf_Annotation_id_fkey" FOREIGN KEY ("partOf") REFERENCES "core"."Annotation"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "core"."AnnotationCitation" ADD CONSTRAINT "AnnotationCitation_annotation_Annotation_id_fkey" FOREIGN KEY ("annotation") REFERENCES "core"."Annotation"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "core"."Topic" ADD CONSTRAINT "Topic_game_Game_id_fkey" FOREIGN KEY ("game") REFERENCES "core"."Game"("id") ON DELETE CASCADE;