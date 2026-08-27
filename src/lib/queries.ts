import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Project, Organization, Profile, ProjectPhase, Milestone, ActionItem,
  CreativeItem, DocumentItem, Deliverable, Approval, Feedback, Activity,
  AssetVersion, Notification,
} from "@/lib/types";

export type ProjectListItem = Project & {
  organization: Pick<Organization, "id" | "name">;
  current_phase: { name: string } | null;
  open_action_count: number;
};

/** Projects the current user can see (RLS scopes this automatically). */
export async function getVisibleProjects(): Promise<ProjectListItem[]> {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("projects")
    .select(
      `*, organization:organizations(id,name), current_phase:project_phases!projects_current_phase_fk(name),
       actions(id,status)`
    )
    .order("created_at", { ascending: false });

  return (data ?? []).map((p: any) => ({
    ...p,
    organization: p.organization,
    current_phase: p.current_phase,
    open_action_count: (p.actions ?? []).filter((a: any) =>
      ["open", "waiting_client", "changes_requested"].includes(a.status)
    ).length,
  }));
}

export type FullProject = {
  project: Project;
  organization: Organization;
  manager: Profile | null;
  phases: ProjectPhase[];
  milestones: Milestone[];
  actions: ActionItem[];
  approvals: Approval[];
  creative: CreativeItem[];
  documents: DocumentItem[];
  deliverables: Deliverable[];
  versions: AssetVersion[];
  feedback: Feedback[];
  activity: Activity[];
  contacts: Profile[];
};

/** Everything needed to render a project overview. Returns null if no access. */
export async function getFullProject(projectId: string): Promise<FullProject | null> {
  const supabase = createSupabaseServerClient();

  const { data: project } = await supabase
    .from("projects").select("*").eq("id", projectId).single();
  if (!project) return null; // RLS hides projects the user can't see

  const [
    org, phases, milestones, actions, approvals, creative,
    documents, deliverables, versions, feedback, activity, members,
  ] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", project.organization_id).single(),
    supabase.from("project_phases").select("*").eq("project_id", projectId).order("position"),
    supabase.from("milestones").select("*").eq("project_id", projectId).order("position"),
    supabase.from("actions").select("*").eq("project_id", projectId).order("deadline", { nullsFirst: false }),
    supabase.from("approvals").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("creative_items").select("*").eq("project_id", projectId).order("position"),
    supabase.from("documents").select("*").eq("project_id", projectId).order("position"),
    supabase.from("deliverables").select("*").eq("project_id", projectId).order("position"),
    supabase.from("asset_versions").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("feedback").select("*").eq("project_id", projectId).order("submitted_at", { ascending: true }),
    supabase.from("activity").select("*").eq("project_id", projectId).order("created_at", { ascending: false }).limit(12),
    supabase.from("project_members").select("profile:profiles(*)").eq("project_id", projectId),
  ]);

  let manager: Profile | null = null;
  if (project.project_manager_id) {
    const { data } = await supabase.from("profiles").select("*").eq("id", project.project_manager_id).single();
    manager = (data as Profile) ?? null;
  }

  return {
    project,
    organization: org.data as Organization,
    manager,
    phases: (phases.data ?? []) as ProjectPhase[],
    milestones: (milestones.data ?? []) as Milestone[],
    actions: (actions.data ?? []) as ActionItem[],
    approvals: (approvals.data ?? []) as Approval[],
    creative: (creative.data ?? []) as CreativeItem[],
    documents: (documents.data ?? []) as DocumentItem[],
    deliverables: (deliverables.data ?? []) as Deliverable[],
    versions: (versions.data ?? []) as AssetVersion[],
    feedback: (feedback.data ?? []) as Feedback[],
    activity: (activity.data ?? []) as Activity[],
    contacts: (members.data ?? []).map((m: any) => m.profile).filter(Boolean) as Profile[],
  };
}

export async function getUnreadNotifications(): Promise<Notification[]> {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("notifications").select("*").is("read_at", null)
    .order("created_at", { ascending: false }).limit(20);
  return (data ?? []) as Notification[];
}
