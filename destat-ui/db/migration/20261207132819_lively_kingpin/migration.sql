CREATE TABLE "survey" (
	"id" text PRIMARY KEY,
	"chain_id" integer NOT NULL,
	"factory" text NOT NULL,
	"tx_hash" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"target_number" text NOT NULL,
	"reward_amount" text NOT NULL,
	"questions" jsonb NOT NULL,
	"image" text NOT NULL,
	"owner" text NOT NULL,
	"view" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "survey_chain_tx_unique" UNIQUE("chain_id","tx_hash")
);
