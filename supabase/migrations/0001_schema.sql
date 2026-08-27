-- ============================================================================
-- Studio Brutaal — Project Hub · 0001 SCHEMA
-- Relational model for the client-portal MVP.
--
-- Design notes
--  * Every project-scoped child table carries a denormalised `project_id`.
--    RLS then reduces to a single membership check (see 0002_rls.sql) with
--    no joins — fast and hard to get wrong.
--  * Audit columns (created_at / updated_at / created_by) live on every
--    mutable table. `updated_at` is maintained by a trigger.
--  * `profiles` mirrors auth.users 1:1 and is auto-created on signup.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------------
create type user_role         as enum ('admin', 'client');
create type project_status    as enum ('active', 'on_hold', 'completed', 'archived');
create type project_type      as enum (
  'brandfilm','commercial','campaign','employer_branding',
  'recruitment','corporate_film','social_campaign','other');
create type phase_status      as enum ('completed', 'current', 'upcoming');
create type milestone_status  as enum ('completed', 'current', 'upcoming', 'delayed');
create type action_type       as enum ('approval', 'feedback', 'upload', 'information', 'other');
create type action_status     as enum (
  'open','waiting_client','completed','approved','changes_requested','feedback_submitted','cancelled');
create type approval_status   as enum ('pending', 'approved', 'changes_requested');
create type creative_kind     as enum ('concept', 'moodboard', 'treatment', 'script', 'storyboard');
create type creative_status   as enum ('in_development', 'presented', 'feedback', 'approved');
create type document_type     as enum (
  'estimate','signed_estimate','treatment','script','storyboard','callsheet','planning','license','other');
create type document_status   as enum ('draft', 'waiting_approval', 'approved', 'signed', 'latest');
create type deliverable_status as enum ('in_progress', 'review', 'final');
create type feedback_status   as enum ('open', 'in_review', 'resolved');
create type notification_type as enum (
  'approval_request','feedback_deadline','new_version','planning_update','action_required','general');
create type asset_parent      as enum ('creative', 'document', 'deliverable');

-- ---------------------------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- PROFILES — one row per auth user
-- ---------------------------------------------------------------------------
create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  full_name       text,
  role            user_role not null default 'client',
  phone           text,
  organization_id uuid,                    -- a client's own company (nullable for admins)
  avatar_initials text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- ORGANIZATIONS — the clients (companies)
-- ---------------------------------------------------------------------------
create table organizations (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  contact_name text,
  email        text,
  phone        text,
  logo_url     text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid references profiles(id)
);

-- profiles.organization_id → organizations.id (added after both exist)
alter table profiles
  add constraint profiles_organization_fk
  foreign key (organization_id) references organizations(id) on delete set null;

-- contacts belonging to a company (many-to-many, usually one)
create table organization_members (
  organization_id uuid not null references organizations(id) on delete cascade,
  profile_id      uuid not null references profiles(id) on delete cascade,
  is_primary      boolean not null default false,
  created_at      timestamptz not null default now(),
  primary key (organization_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- PROJECTS
-- ---------------------------------------------------------------------------
create table projects (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null references organizations(id) on delete restrict,
  name              text not null,
  internal_id       text,                          -- Studio Brutaal project code, e.g. SB-2026-014
  project_manager_id uuid references profiles(id), -- an admin
  status            project_status not null default 'active',
  project_type      project_type not null default 'other',
  description       text,
  start_date        date,
  expected_delivery date,
  current_phase_id  uuid,                          -- → project_phases (set after phases exist)
  template_key      text,                          -- which template generated the phases
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid references profiles(id),
  archived_at       timestamptz
);

-- project access: which client contacts (and admins) can see a project
create table project_members (
  project_id         uuid not null references projects(id) on delete cascade,
  profile_id         uuid not null references profiles(id) on delete cascade,
  is_primary_contact boolean not null default false,
  created_at         timestamptz not null default now(),
  primary key (project_id, profile_id)
);

-- ---------------------------------------------------------------------------
-- PROJECT PHASES (from a template, then editable per project)
-- ---------------------------------------------------------------------------
create table project_phases (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects(id) on delete cascade,
  position    integer not null,          -- 1-based order
  name        text not null,
  status      phase_status not null default 'upcoming',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table projects
  add constraint projects_current_phase_fk
  foreign key (current_phase_id) references project_phases(id) on delete set null;

-- ---------------------------------------------------------------------------
-- MILESTONES (timeline)
-- ---------------------------------------------------------------------------
create table milestones (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  title         text not null,
  description   text,
  milestone_date date,
  status        milestone_status not null default 'upcoming',
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- ACTIONS (Action Required for the client)
-- ---------------------------------------------------------------------------
create table actions (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects(id) on delete cascade,
  title        text not null,
  description  text,
  action_type  action_type not null default 'other',
  status       action_status not null default 'waiting_client',
  deadline     date,
  cta_label    text,                       -- e.g. "Bekijk selectie"
  completed_by uuid references profiles(id),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- CREATIVE ITEMS
-- ---------------------------------------------------------------------------
create table creative_items (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects(id) on delete cascade,
  kind        creative_kind not null default 'concept',
  title       text not null,
  description text,
  status      creative_status not null default 'in_development',
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- DOCUMENTS
-- ---------------------------------------------------------------------------
create table documents (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects(id) on delete cascade,
  name        text not null,
  doc_type    document_type not null default 'other',
  status      document_status not null default 'draft',
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- DELIVERABLES
-- ---------------------------------------------------------------------------
create table deliverables (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects(id) on delete cascade,
  name         text not null,
  format       text,                       -- e.g. "MP4 / H.264"
  aspect_ratio text,                       -- e.g. "16:9"
  status       deliverable_status not null default 'in_progress',
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- ASSET VERSIONS — version history for creative / documents / deliverables.
-- Denormalised project_id for RLS. Exactly one is_current per parent.
-- ---------------------------------------------------------------------------
create table asset_versions (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  parent_type   asset_parent not null,
  parent_id     uuid not null,             -- creative_items / documents / deliverables id
  version_label text not null,             -- "V1", "V2", "FINAL"
  is_current    boolean not null default true,
  storage_path  text,                      -- path inside the private storage bucket
  file_name     text,
  notes         text,
  created_at    timestamptz not null default now(),
  created_by    uuid references profiles(id)
);
create index asset_versions_parent_idx on asset_versions (parent_type, parent_id);

-- ---------------------------------------------------------------------------
-- APPROVALS — a version/item offered for client approval
-- ---------------------------------------------------------------------------
create table approvals (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects(id) on delete cascade,
  title        text not null,             -- "Treatment V2"
  version_label text,                      -- "V2"
  description  text,
  parent_type  asset_parent,              -- optional link to the asset
  parent_id    uuid,
  version_id   uuid references asset_versions(id) on delete set null,
  action_id    uuid references actions(id) on delete set null,
  status       approval_status not null default 'pending',
  approved_by  uuid references profiles(id),
  approved_at  timestamptz,
  decision_note text,                      -- client's note on approve / request changes
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  created_by   uuid references profiles(id)
);

-- ---------------------------------------------------------------------------
-- FEEDBACK — general threaded feedback; structured for future timestamped notes
-- ---------------------------------------------------------------------------
create table feedback (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  parent_type   asset_parent,             -- what the feedback is about (optional)
  parent_id     uuid,
  version_id    uuid references asset_versions(id) on delete set null,
  body          text not null,
  timecode      text,                      -- reserved for future timestamped video feedback
  status        feedback_status not null default 'open',
  is_studio_reply boolean not null default false,
  reply_to      uuid references feedback(id) on delete cascade,
  submitted_by  uuid references profiles(id),
  submitted_at  timestamptz not null default now(),
  resolved_by   uuid references profiles(id),
  resolved_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- ACTIVITY — compact per-project feed
-- ---------------------------------------------------------------------------
create table activity (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references projects(id) on delete cascade,
  message     text not null,             -- "Treatment V2 uploaded"
  actor_id    uuid references profiles(id),
  actor_label text,                       -- denormalised display name at time of event
  created_at  timestamptz not null default now()
);
create index activity_project_idx on activity (project_id, created_at desc);

-- ---------------------------------------------------------------------------
-- NOTIFICATIONS — in-app; e-mail can be layered on later
-- ---------------------------------------------------------------------------
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  project_id  uuid references projects(id) on delete cascade,
  type        notification_type not null default 'general',
  title       text not null,
  body        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_recipient_idx on notifications (recipient_id, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger t_profiles_updated       before update on profiles       for each row execute function set_updated_at();
create trigger t_organizations_updated  before update on organizations  for each row execute function set_updated_at();
create trigger t_projects_updated        before update on projects        for each row execute function set_updated_at();
create trigger t_project_phases_updated  before update on project_phases  for each row execute function set_updated_at();
create trigger t_milestones_updated      before update on milestones      for each row execute function set_updated_at();
create trigger t_actions_updated         before update on actions         for each row execute function set_updated_at();
create trigger t_creative_items_updated  before update on creative_items  for each row execute function set_updated_at();
create trigger t_documents_updated       before update on documents       for each row execute function set_updated_at();
create trigger t_deliverables_updated    before update on deliverables    for each row execute function set_updated_at();
create trigger t_approvals_updated       before update on approvals       for each row execute function set_updated_at();
create trigger t_feedback_updated        before update on feedback        for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a profile whenever a new auth user appears.
-- Role/full_name can be seeded via user metadata; default role = 'client'.
-- ---------------------------------------------------------------------------
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'client')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- helpful indexes
create index projects_org_idx        on projects (organization_id);
create index project_members_pid_idx on project_members (profile_id);
create index phases_project_idx      on project_phases (project_id, position);
create index milestones_project_idx  on milestones (project_id, position);
create index actions_project_idx     on actions (project_id);
create index creative_project_idx    on creative_items (project_id, position);
create index documents_project_idx   on documents (project_id, position);
create index deliverables_project_idx on deliverables (project_id, position);
create index approvals_project_idx   on approvals (project_id);
create index feedback_project_idx    on feedback (project_id, created_at);
