-- ============================================================================
-- Studio Brutaal — Project Hub · 0002 ROW LEVEL SECURITY
--
-- Model
--  * Admins (profiles.role = 'admin') can read & write everything.
--  * Clients can only READ data for projects they are a member of
--    (project_members). They may write in a few controlled places:
--      - insert feedback on their projects
--      - update approvals (approve / request changes) on their projects
--      - update actions (mark done) on their projects
--      - mark their own notifications read
--    Server actions further constrain WHICH columns/values are written.
--  * Nothing is readable to anonymous (not-logged-in) users.
--
-- Helper functions are SECURITY DEFINER so they can read profiles/members
-- without recursively triggering the same policies.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function is_admin(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = uid and p.role = 'admin');
$$;

create or replace function can_access_project(uid uuid, pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select is_admin(uid)
      or exists (
        select 1 from project_members m
        where m.project_id = pid and m.profile_id = uid
      );
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table profiles              enable row level security;
alter table organizations         enable row level security;
alter table organization_members  enable row level security;
alter table projects              enable row level security;
alter table project_members       enable row level security;
alter table project_phases        enable row level security;
alter table milestones            enable row level security;
alter table actions               enable row level security;
alter table creative_items        enable row level security;
alter table documents             enable row level security;
alter table deliverables          enable row level security;
alter table asset_versions        enable row level security;
alter table approvals             enable row level security;
alter table feedback              enable row level security;
alter table activity              enable row level security;
alter table notifications         enable row level security;

-- ===========================================================================
-- PROFILES
-- ===========================================================================
create policy profiles_select_self_or_admin on profiles
  for select using (id = auth.uid() or is_admin(auth.uid()));
create policy profiles_update_self on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_all on profiles
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));

-- ===========================================================================
-- ORGANIZATIONS — admins manage; clients read their own company
-- ===========================================================================
create policy organizations_admin_all on organizations
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy organizations_client_read on organizations
  for select using (
    exists (select 1 from organization_members om
            where om.organization_id = organizations.id and om.profile_id = auth.uid())
  );

create policy org_members_admin_all on organization_members
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy org_members_self_read on organization_members
  for select using (profile_id = auth.uid());

-- ===========================================================================
-- PROJECTS — admins all; clients read projects they're a member of
-- ===========================================================================
create policy projects_admin_all on projects
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy projects_client_read on projects
  for select using (can_access_project(auth.uid(), id));

create policy project_members_admin_all on project_members
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy project_members_self_read on project_members
  for select using (profile_id = auth.uid() or is_admin(auth.uid()));

-- ===========================================================================
-- READ-ONLY-for-client project child tables
-- (admins full write; clients read only)
-- ===========================================================================
create policy phases_admin_all on project_phases
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy phases_client_read on project_phases
  for select using (can_access_project(auth.uid(), project_id));

create policy milestones_admin_all on milestones
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy milestones_client_read on milestones
  for select using (can_access_project(auth.uid(), project_id));

create policy creative_admin_all on creative_items
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy creative_client_read on creative_items
  for select using (can_access_project(auth.uid(), project_id));

create policy documents_admin_all on documents
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy documents_client_read on documents
  for select using (can_access_project(auth.uid(), project_id));

create policy deliverables_admin_all on deliverables
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy deliverables_client_read on deliverables
  for select using (can_access_project(auth.uid(), project_id));

create policy versions_admin_all on asset_versions
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy versions_client_read on asset_versions
  for select using (can_access_project(auth.uid(), project_id));

create policy activity_admin_all on activity
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy activity_client_read on activity
  for select using (can_access_project(auth.uid(), project_id));
-- clients may append to the feed for projects they belong to (e.g. an approval)
create policy activity_client_insert on activity
  for insert with check (
    can_access_project(auth.uid(), project_id) and actor_id = auth.uid()
  );

-- ===========================================================================
-- ACTIONS — clients may read and update (mark done) on their projects
-- ===========================================================================
create policy actions_admin_all on actions
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy actions_client_read on actions
  for select using (can_access_project(auth.uid(), project_id));
create policy actions_client_update on actions
  for update using (can_access_project(auth.uid(), project_id))
  with check (can_access_project(auth.uid(), project_id));

-- ===========================================================================
-- APPROVALS — clients read and update the decision on their projects
-- ===========================================================================
create policy approvals_admin_all on approvals
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy approvals_client_read on approvals
  for select using (can_access_project(auth.uid(), project_id));
create policy approvals_client_update on approvals
  for update using (can_access_project(auth.uid(), project_id))
  with check (can_access_project(auth.uid(), project_id));

-- ===========================================================================
-- FEEDBACK — clients read all on their project, insert their own
-- ===========================================================================
create policy feedback_admin_all on feedback
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy feedback_client_read on feedback
  for select using (can_access_project(auth.uid(), project_id));
create policy feedback_client_insert on feedback
  for insert with check (
    can_access_project(auth.uid(), project_id)
    and submitted_by = auth.uid()
    and is_studio_reply = false
  );

-- ===========================================================================
-- NOTIFICATIONS — recipients read & mark their own; admins create
-- ===========================================================================
create policy notifications_admin_all on notifications
  for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy notifications_recipient_read on notifications
  for select using (recipient_id = auth.uid());
create policy notifications_recipient_update on notifications
  for update using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());
