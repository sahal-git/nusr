/*
  # Fix Residences RLS for Guest Users

  ## Changes
  This migration updates the RLS policies to allow unauthenticated (guest) users to manage residences, members, offerings, and payments.

  ## Policy Changes
    - Residences: Allow anyone to create, update, and delete residences
    - Residence Members: Allow anyone to manage residence members
    - Offerings: Allow anyone to manage offerings
    - Offering Payments: Allow anyone to manage payments

  ## Security Notes
    - Since there's no authentication, we're allowing public access
    - In a production app with auth, you'd want to restrict this to authenticated users
*/

-- Drop existing restrictive policies for residences
DROP POLICY IF EXISTS "Authenticated users can insert residences" ON residences;
DROP POLICY IF EXISTS "Authenticated users can update residences" ON residences;
DROP POLICY IF EXISTS "Authenticated users can delete residences" ON residences;

-- Create new permissive policies for residences
CREATE POLICY "Anyone can insert residences"
  ON residences
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update residences"
  ON residences
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete residences"
  ON residences
  FOR DELETE
  USING (true);

-- Drop existing restrictive policies for residence_members
DROP POLICY IF EXISTS "Authenticated users can insert members" ON residence_members;
DROP POLICY IF EXISTS "Authenticated users can update members" ON residence_members;
DROP POLICY IF EXISTS "Authenticated users can delete members" ON residence_members;

-- Create new permissive policies for residence_members
CREATE POLICY "Anyone can insert members"
  ON residence_members
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update members"
  ON residence_members
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete members"
  ON residence_members
  FOR DELETE
  USING (true);

-- Drop existing restrictive policies for offerings
DROP POLICY IF EXISTS "Authenticated users can insert offerings" ON offerings;
DROP POLICY IF EXISTS "Authenticated users can update offerings" ON offerings;
DROP POLICY IF EXISTS "Authenticated users can delete offerings" ON offerings;

-- Create new permissive policies for offerings
CREATE POLICY "Anyone can insert offerings"
  ON offerings
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update offerings"
  ON offerings
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete offerings"
  ON offerings
  FOR DELETE
  USING (true);

-- Drop existing restrictive policies for offering_payments
DROP POLICY IF EXISTS "Authenticated users can insert payments" ON offering_payments;
DROP POLICY IF EXISTS "Authenticated users can update payments" ON offering_payments;
DROP POLICY IF EXISTS "Authenticated users can delete payments" ON offering_payments;

-- Create new permissive policies for offering_payments
CREATE POLICY "Anyone can insert payments"
  ON offering_payments
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update payments"
  ON offering_payments
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete payments"
  ON offering_payments
  FOR DELETE
  USING (true);
