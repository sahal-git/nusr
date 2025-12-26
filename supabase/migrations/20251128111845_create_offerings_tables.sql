/*
  # Create Offerings Management Tables

  1. New Tables
    - `residences`
      - `id` (uuid, primary key)
      - `name` (text) - Primary resident name
      - `house_no` (text) - House number
      - `building_no` (text) - Building/Block number
      - `floor` (text) - Floor information
      - `phone` (text) - Contact phone
      - `email` (text) - Contact email
      - `move_in_date` (date) - Move-in date
      - `status` (text) - active/inactive
      - `total_members` (integer) - Total family members
      - `general_body_members` (integer) - General body eligible members
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `residence_members`
      - `id` (uuid, primary key)
      - `residence_id` (uuid, foreign key)
      - `name` (text) - Member name
      - `relation` (text) - Relation to owner
      - `age` (integer) - Member age
      - `is_general_body` (boolean) - GB eligibility
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `offerings`
      - `id` (uuid, primary key)
      - `title` (text) - Offering title/name
      - `description` (text) - Offering description
      - `amount` (decimal) - Total amount per residence
      - `due_date` (date) - Payment due date
      - `status` (text) - active/completed/cancelled
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `offering_payments`
      - `id` (uuid, primary key)
      - `offering_id` (uuid, foreign key)
      - `residence_id` (uuid, foreign key)
      - `amount_paid` (decimal) - Amount paid
      - `payment_date` (date) - Date of payment
      - `payment_method` (text) - Cash/Bank/Online
      - `notes` (text) - Payment notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their data
*/

-- Create residences table
CREATE TABLE IF NOT EXISTS residences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  house_no text NOT NULL,
  building_no text NOT NULL,
  floor text DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  move_in_date date,
  status text NOT NULL DEFAULT 'active',
  total_members integer DEFAULT 0,
  general_body_members integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create residence_members table
CREATE TABLE IF NOT EXISTS residence_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  residence_id uuid NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  name text NOT NULL,
  relation text NOT NULL,
  age integer NOT NULL,
  is_general_body boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create offerings table
CREATE TABLE IF NOT EXISTS offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  amount decimal(10, 2) NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create offering_payments table
CREATE TABLE IF NOT EXISTS offering_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offering_id uuid NOT NULL REFERENCES offerings(id) ON DELETE CASCADE,
  residence_id uuid NOT NULL REFERENCES residences(id) ON DELETE CASCADE,
  amount_paid decimal(10, 2) NOT NULL DEFAULT 0,
  payment_date date NOT NULL,
  payment_method text DEFAULT 'Cash',
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(offering_id, residence_id, payment_date)
);

-- Enable RLS
ALTER TABLE residences ENABLE ROW LEVEL SECURITY;
ALTER TABLE residence_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE offerings ENABLE ROW LEVEL SECURITY;
ALTER TABLE offering_payments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for residences
CREATE POLICY "Anyone can view residences"
  ON residences FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert residences"
  ON residences FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update residences"
  ON residences FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete residences"
  ON residences FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for residence_members
CREATE POLICY "Anyone can view residence members"
  ON residence_members FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert members"
  ON residence_members FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update members"
  ON residence_members FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete members"
  ON residence_members FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for offerings
CREATE POLICY "Anyone can view offerings"
  ON offerings FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert offerings"
  ON offerings FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update offerings"
  ON offerings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete offerings"
  ON offerings FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for offering_payments
CREATE POLICY "Anyone can view payments"
  ON offering_payments FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can insert payments"
  ON offering_payments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update payments"
  ON offering_payments FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete payments"
  ON offering_payments FOR DELETE
  TO authenticated
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_residence_members_residence_id ON residence_members(residence_id);
CREATE INDEX IF NOT EXISTS idx_offering_payments_offering_id ON offering_payments(offering_id);
CREATE INDEX IF NOT EXISTS idx_offering_payments_residence_id ON offering_payments(residence_id);
CREATE INDEX IF NOT EXISTS idx_offerings_status ON offerings(status);
CREATE INDEX IF NOT EXISTS idx_residences_status ON residences(status);