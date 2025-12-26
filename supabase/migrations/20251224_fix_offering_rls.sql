-- Enable RLS
alter table offering_contributions enable row level security;

-- Drop existing policies to ensure clean state
drop policy if exists "Public read access" on offering_contributions;
drop policy if exists "Admins can insert" on offering_contributions;
drop policy if exists "Admins can update" on offering_contributions;
drop policy if exists "Enable read access for all users" on offering_contributions;
drop policy if exists "Enable insert for admins and own residence" on offering_contributions;
drop policy if exists "Enable update for admins and own residence" on offering_contributions;
drop policy if exists "Enable delete for admins" on offering_contributions;

-- 1. READ: Allow everyone to read (simplifies the list view for now)
create policy "Enable read access for all users"
on offering_contributions for select
using (true);

-- 2. INSERT: Admins OR Residence Users (for their own members)
create policy "Enable insert for admins and own residence"
on offering_contributions for insert
with check (
  -- Admin check
  exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
  OR
  -- Residence check: The member being added must belong to a residence linked to this auth email
  exists (
    select 1 from residence_members rm
    join residences r on r.id = rm.residence_id
    where rm.id = offering_contributions.member_id
    and r.email = auth.jwt()->>'email'
  )
);

-- 3. UPDATE: Admins OR Residence Users (if not locked)
create policy "Enable update for admins and own residence"
on offering_contributions for update
using (
  -- Admin check
  exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
  OR
  (
     -- Residence check: Must match email AND not be admin locked
     is_admin_entry = false
     AND
     exists (
       select 1 from residence_members rm
       join residences r on r.id = rm.residence_id
       where rm.id = offering_contributions.member_id
       and r.email = auth.jwt()->>'email'
     )
  )
);

-- 4. DELETE: Admins only
create policy "Enable delete for admins"
on offering_contributions for delete
using (
    exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
);
