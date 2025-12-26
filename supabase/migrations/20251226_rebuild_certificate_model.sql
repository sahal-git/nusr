/*
  # Rebuild Certificate Requests Model & Fix Relationships

  1. Changes
    - Ensure `residence_members` has `user_id` linking to `auth.users`, enabling Auth -> Residence lookup.
    - Recreate `certificate_requests` table with proper Foreign Key to `residences`.
    - Setup RLS policies for:
      - Residents: Create & View own requests.
      - Admins: View & Manage all requests.

  2. Security
    - Enable RLS on `certificate_requests`.
    - Policies utilize `residence_members` lookup for residents.
    - Policies utilize `profiles.user_role` for admins.
*/

-- 1. Ensure residence_members has user_id foreign key
ALTER TABLE IF EXISTS residence_members 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- Create index for performance on lookups
CREATE INDEX IF NOT EXISTS idx_residence_members_user_id ON residence_members(user_id);

-- 2. Rebuild certificate_requests table
DROP TABLE IF EXISTS certificate_requests;

CREATE TABLE certificate_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    residence_id uuid NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
    type text NOT NULL, -- e.g., 'nikah'
    status text NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE certificate_requests ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies

-- Policy: Residents can insert requests for their own residence
CREATE POLICY "Residents can insert requests" ON certificate_requests
    FOR INSERT
    TO authenticated
    WITH CHECK (
        residence_id IN (
            SELECT residence_id FROM residence_members WHERE user_id = auth.uid()
        )
    );

-- Policy: Residents can view their own requests
CREATE POLICY "Residents can view own requests" ON certificate_requests
    FOR SELECT
    TO authenticated
    USING (
        residence_id IN (
            SELECT residence_id FROM residence_members WHERE user_id = auth.uid()
        )
    );

-- Policy: Admins can view all requests
-- Checks if the AUTHENTICATED user is an 'admin' in profiles table
CREATE POLICY "Admins can view all requests" ON certificate_requests
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND (user_role = 'admin' OR user_role = 'super_admin')
        )
    );

-- Policy: Admins can update requests (approve/reject)
CREATE POLICY "Admins can update requests" ON certificate_requests
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND (user_role = 'admin' OR user_role = 'super_admin')
        )
    );
