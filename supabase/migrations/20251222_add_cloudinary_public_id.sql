
-- Add public_id column to post_images and profiles tables to store Cloudinary public ID
ALTER TABLE post_images ADD COLUMN IF NOT EXISTS public_id text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS public_id text;
