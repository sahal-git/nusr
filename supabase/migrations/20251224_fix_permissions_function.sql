-- Helper Function to securely check ownership bypassing other RLS
-- This is necessary if RLS on 'residences' or 'residence_members' blocks the check
create or replace function check_offering_member_owner(check_member_id uuid)
returns boolean
language plpgsql
security definer -- Runs with superuser privileges to read tables safely
as $$
begin
  return exists (
    select 1 
    from residence_members rm
    join residences r on r.id = rm.residence_id
    where rm.id = check_member_id
    and r.email = auth.jwt()->>'email'
  );
end;
$$;

-- Apply the Policies using the function
alter table offering_contributions enable row level security;

-- UPDATE POLICY
drop policy if exists "Enable update for admins and own residence" on offering_contributions;

create policy "Enable update for admins and own residence"
on offering_contributions for update
using (
  -- 1. Admin Check
  (select user_role from profiles where id = auth.uid()) in ('admin', 'super_admin')
  OR
  -- 2. Residence Owner Check (via secure function)
  check_offering_member_owner(member_id)
);

-- INSERT POLICY (just in case)
drop policy if exists "Enable insert for admins and own residence" on offering_contributions;

create policy "Enable insert for admins and own residence"
on offering_contributions for insert
with check (
  (select user_role from profiles where id = auth.uid()) in ('admin', 'super_admin')
  OR
  check_offering_member_owner(member_id)
);
