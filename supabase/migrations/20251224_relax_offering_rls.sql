-- FIX RLS: Allow updating even if is_admin_entry is true
-- But we might want to restrict modifying 'amount_paid' if not admin?
-- For now, let's just Open the Update policy to allow collaboration.

alter table offering_contributions enable row level security;

drop policy if exists "Enable update for admins and own residence" on offering_contributions;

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
     -- Residence check: Must match email (Member ownership)
     -- REMOVED: is_admin_entry = false condition to allow editing
     exists (
       select 1 from residence_members rm
       join residences r on r.id = rm.residence_id
       where rm.id = offering_contributions.member_id
       and r.email = auth.jwt()->>'email'
     )
  )
);
