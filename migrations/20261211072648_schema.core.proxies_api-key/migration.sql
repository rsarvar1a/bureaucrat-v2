ALTER TYPE "core"."ProxyVia" ADD VALUE 'api';--> statement-breakpoint
ALTER TABLE "core"."ProxiedMessage" ADD COLUMN "key" text;--> statement-breakpoint
ALTER TABLE "core"."ProxiedMessage" ADD CONSTRAINT "ProxiedMessage_author_key_unique" UNIQUE("author","key");