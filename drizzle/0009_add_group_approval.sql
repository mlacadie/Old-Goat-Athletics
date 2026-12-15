ALTER TABLE "groups" ADD COLUMN "status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
-- Groups added before Group Approval were already listed, so they start approved. Only new Groups wait for a Site Admin.
UPDATE "groups" SET "status" = 'approved';
