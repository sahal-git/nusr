ALTER TABLE IF EXISTS "public"."profiles" ADD COLUMN IF NOT EXISTS "mobile" text;
ALTER TABLE IF EXISTS "public"."residence_members" ADD COLUMN IF NOT EXISTS "gb_membership_no" text;
