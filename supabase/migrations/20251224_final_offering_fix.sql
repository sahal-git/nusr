-- FINAL FIX for Offering Permissions
-- Run this in Supabase SQL Editor

-- 1. Reset Policies
alter table offering_contributions enable row level security;
drop policy if exists "Enable read access for all users" on offering_contributions;
drop policy if exists "Enable insert for admins and own residence" on offering_contributions;
drop policy if exists "Enable update for admins and own residence" on offering_contributions;
drop policy if exists "Enable delete for admins" on offering_contributions;

-- 2. READ (Public)
create policy "Enable read access for all users"
on offering_contributions for select
using (true);

-- 3. INSERT (Admin OR Residence Member Owner)
-- Allows inserting if you are Admin OR if the Member you are adding belongs to your Residence email
create policy "Enable insert for admins and own residence"
on offering_contributions for insert
with check (
  exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
  OR
  exists (
    select 1 from residence_members rm
    join residences r on r.id = rm.residence_id
    where rm.id = offering_contributions.member_id
    and r.email = auth.jwt()->>'email'
  )
);

-- 4. UPDATE (Admin OR Residence Member Owner)
-- Allows updating if you are Admin OR if the Member belongs to your Residence email
-- We REMOVED the "is_admin_entry" check so you can edit/add-to admin entries
create policy "Enable update for admins and own residence"
on offering_contributions for update
using (
  exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
  OR
  exists (
    select 1 from residence_members rm
    join residences r on r.id = rm.residence_id
    where rm.id = offering_contributions.member_id
    and r.email = auth.jwt()->>'email'
  )
);

-- 5. DELETE (Admins Only)
create policy "Enable delete for admins"
on offering_contributions for delete
using (
    exists (
    select 1 from profiles
    where profiles.id = auth.uid() and profiles.user_role in ('admin', 'super_admin')
  )
);
