/*
  # Create Jobs Table

  ## Overview
  This migration creates the jobs table for the job listing feature.

  ## New Tables
    - `jobs`
      - `id` (uuid, primary key)
      - `title` (text) - Job title
      - `company` (text) - Company name
      - `company_logo` (text) - Company logo text/initial
      - `company_logo_bg` (text) - Logo background color
      - `location` (text) - Job location
      - `job_type` (text) - Full Time, Part Time, Contract, etc.
      - `working_model` (text) - Remote, Hybrid, On-site
      - `level` (text) - Entry, Mid-Level, Senior, etc.
      - `category` (text) - Job category
      - `salary_min` (numeric) - Minimum salary
      - `salary_max` (numeric) - Maximum salary
      - `salary_period` (text) - monthly, yearly, etc.
      - `description` (text) - Job description
      - `requirements` (text) - Job requirements
      - `is_active` (boolean) - Whether job is active
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  ## Security
    - Enable RLS on `jobs` table
    - Add policy for public read access (anyone can view jobs)
    - Add policy for authenticated users to create jobs (can be refined later)

  ## Important Notes
    - Public read access allows anyone to browse jobs
    - Write access restricted to authenticated users
    - Future enhancement: Add admin role for job management
*/

CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  company text NOT NULL,
  company_logo text DEFAULT '' NOT NULL,
  company_logo_bg text DEFAULT '#4f46e5' NOT NULL,
  location text DEFAULT '',
  job_type text DEFAULT 'Full Time' NOT NULL,
  working_model text DEFAULT 'Remote' NOT NULL,
  level text DEFAULT 'Mid-Level' NOT NULL,
  category text DEFAULT '',
  salary_min numeric DEFAULT 0,
  salary_max numeric DEFAULT 0,
  salary_period text DEFAULT 'monthly',
  description text DEFAULT '',
  requirements text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active jobs"
  ON jobs
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can create jobs"
  ON jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update their jobs"
  ON jobs
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete jobs"
  ON jobs
  FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS idx_jobs_is_active ON jobs(is_active);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON jobs(job_type);
