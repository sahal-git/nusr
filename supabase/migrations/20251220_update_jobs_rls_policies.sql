/*
  # Update Jobs Table RLS Policies
  
  ## Changes
  - Allow anonymous users to create, update, and delete jobs
  - This is suitable for development/testing
  - In production, you should implement proper authentication
  
  ## Security Note
  - This migration makes the jobs table writable by anyone
  - Only use this in development environments
  - For production, implement proper authentication and user-based policies
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can create jobs" ON jobs;
DROP POLICY IF EXISTS "Authenticated users can update their jobs" ON jobs;
DROP POLICY IF EXISTS "Authenticated users can delete jobs" ON jobs;

-- Create new policies that allow anonymous access
CREATE POLICY "Anyone can create jobs"
  ON jobs
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update jobs"
  ON jobs
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete jobs"
  ON jobs
  FOR DELETE
  USING (true);
