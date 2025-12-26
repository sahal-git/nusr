/*
  # Rebuild Certificate Model for Residence Accounts

  1. Changes
    - Add `user_id` to `residences` table to link specific Auth Accounts to a Residence.
    - Rebuild `certificate_requests` table.
    - Update RLS policies to strictly use `residences.user_id` (Residence Account Owner) instead of `residence_members`.

  2. Security
    - Only the user account directly linked to the Residence (via `residences.user_id`) can request certificates.
*/

-- 1. Add user_id to residences (if not exists) to strictly link an Account to a Residence
ALTER TABLE IF EXISTS residences 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

CREATE INDEX IF NOT EXISTS idx_residences_user_id ON residences(user_id);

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

-- Policy: Residence Accounts can insert requests for their OWN residence
CREATE POLICY "Residence Accounts can insert requests" ON certificate_requests
    FOR INSERT
    TO authenticated
    WITH CHECK (
        residence_id IN (
            SELECT id FROM residences WHERE user_id = auth.uid()
        )
    );

-- Policy: Residence Accounts can view their OWN requests
CREATE POLICY "Residence Accounts can view own requests" ON certificate_requests
    FOR SELECT
    TO authenticated
    USING (
        residence_id IN (
            SELECT id FROM residences WHERE user_id = auth.uid()
        )
    );

-- Policy: Admins can view all requests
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
