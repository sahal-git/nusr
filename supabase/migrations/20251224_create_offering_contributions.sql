-- Create offering_contributions table
create table if not exists offering_contributions (
  id uuid default gen_random_uuid() primary key,
  offering_id uuid references offerings(id) on delete cascade not null,
  member_id uuid references residence_members(id) on delete cascade not null,
  amount_offered numeric not null default 0,
  amount_paid numeric not null default 0,
  status text check (status in ('offered', 'partial', 'paid')) default 'offered',
  is_admin_entry boolean default false,
  notes text,
  payment_date timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table offering_contributions enable row level security;

-- Policies
create policy "Enable read access for all users" on offering_contributions
  for select using (true);

create policy "Enable insert for authenticated users" on offering_contributions
  for insert with check (auth.role() = 'authenticated');

create policy "Enable update for authenticated users" on offering_contributions
  for update using (auth.role() = 'authenticated');

create policy "Enable delete for authenticated users" on offering_contributions
  for delete using (auth.role() = 'authenticated');
