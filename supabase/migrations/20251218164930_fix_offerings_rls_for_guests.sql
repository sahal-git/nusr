/*
  # Fix Offerings RLS for Guest Users

  1. Changes
    - Drop existing authenticated-only policies for offerings
    - Drop existing authenticated-only policies for offering_payments
    - Add new policies that allow public/anon access for all operations
    
  2. Security
    - Enables guest users to manage offerings without authentication
    - Maintains RLS enabled for data protection
*/

-- Drop existing policies for offerings
DROP POLICY IF EXISTS "Anyone can view offerings" ON offerings;
DROP POLICY IF EXISTS "Authenticated users can insert offerings" ON offerings;
DROP POLICY IF EXISTS "Authenticated users can update offerings" ON offerings;
DROP POLICY IF EXISTS "Authenticated users can delete offerings" ON offerings;

-- Create new public policies for offerings
CREATE POLICY "Public can view offerings"
  ON offerings FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can insert offerings"
  ON offerings FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Public can update offerings"
  ON offerings FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete offerings"
  ON offerings FOR DELETE
  TO public
  USING (true);

-- Drop existing policies for offering_payments
DROP POLICY IF EXISTS "Anyone can view payments" ON offering_payments;
DROP POLICY IF EXISTS "Authenticated users can insert payments" ON offering_payments;
DROP POLICY IF EXISTS "Authenticated users can update payments" ON offering_payments;
DROP POLICY IF EXISTS "Authenticated users can delete payments" ON offering_payments;

-- Create new public policies for offering_payments
CREATE POLICY "Public can view payments"
  ON offering_payments FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Public can insert payments"
  ON offering_payments FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Public can update payments"
  ON offering_payments FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can delete payments"
  ON offering_payments FOR DELETE
  TO public
  USING (true);