/**
 * Hand-authored types mirroring the database schema (0001_schema.sql).
 * Kept deliberately small and readable; regenerate with the Supabase CLI
 * later if desired.
 */

export type UserRole = "admin" | "client";
export type ProjectStatus = "active" | "on_hold" | "completed" | "archived";
export type ProjectType =
  | "brandfilm" | "commercial" | "campaign" | "employer_branding"
  | "recruitment" | "corporate_film" | "social_campaign" | "other";
export type PhaseStatus = "completed" | "current" | "upcoming";
export type MilestoneStatus = "completed" | "current" | "upcoming" | "delayed";
export type ActionType = "approval" | "feedback" | "upload" | "information" | "other";
export type ActionStatus =
  | "open" | "waiting_client" | "completed" | "approved"
  | "changes_requested" | "feedback_submitted" | "cancelled";
export type ApprovalStatus = "pending" | "approved" | "changes_requested";
export type CreativeKind = "concept" | "moodboard" | "treatment" | "script" | "storyboard";
export type CreativeStatus = "in_development" | "presented" | "feedback" | "approved";
export type DocumentType =
  | "estimate" | "signed_estimate" | "treatment" | "script"
  | "storyboard" | "callsheet" | "planning" | "license" | "other";
export type DocumentStatus = "draft" | "waiting_approval" | "approved" | "signed" | "latest";
export type DeliverableStatus = "in_progress" | "review" | "final";
export type FeedbackStatus = "open" | "in_review" | "resolved";
export type NotificationType =
  | "approval_request" | "feedback_deadline" | "new_version"
  | "planning_update" | "action_required" | "general";
export type AssetParent = "creative" | "document" | "deliverable";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  phone: string | null;
  organization_id: string | null;
  avatar_initials: string | null;
};

export type Organization = {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  logo_url: string | null;
  created_at: string;
};

export type Project = {
  id: string;
  organization_id: string;
  name: string;
  internal_id: string | null;
  project_manager_id: string | null;
  status: ProjectStatus;
  project_type: ProjectType;
  description: string | null;
  start_date: string | null;
  expected_delivery: string | null;
  current_phase_id: string | null;
  template_key: string | null;
  created_at: string;
  archived_at: string | null;
};

export type ProjectPhase = {
  id: string; project_id: string; position: number; name: string; status: PhaseStatus;
};
export type Milestone = {
  id: string; project_id: string; title: string; description: string | null;
  milestone_date: string | null; status: MilestoneStatus; position: number;
};
export type ActionItem = {
  id: string; project_id: string; title: string; description: string | null;
  action_type: ActionType; status: ActionStatus; deadline: string | null;
  cta_label: string | null; completed_by: string | null; completed_at: string | null;
};
export type CreativeItem = {
  id: string; project_id: string; kind: CreativeKind; title: string;
  description: string | null; status: CreativeStatus; position: number;
};
export type DocumentItem = {
  id: string; project_id: string; name: string; doc_type: DocumentType;
  status: DocumentStatus; position: number;
};
export type Deliverable = {
  id: string; project_id: string; name: string; format: string | null;
  aspect_ratio: string | null; status: DeliverableStatus; position: number;
};
export type AssetVersion = {
  id: string; project_id: string; parent_type: AssetParent; parent_id: string;
  version_label: string; is_current: boolean; storage_path: string | null;
  file_name: string | null; notes: string | null; created_at: string;
};
export type Approval = {
  id: string; project_id: string; title: string; version_label: string | null;
  description: string | null; parent_type: AssetParent | null; parent_id: string | null;
  version_id: string | null; action_id: string | null; status: ApprovalStatus;
  approved_by: string | null; approved_at: string | null; decision_note: string | null;
  created_at: string;
};
export type Feedback = {
  id: string; project_id: string; parent_type: AssetParent | null; parent_id: string | null;
  version_id: string | null; body: string; timecode: string | null; status: FeedbackStatus;
  is_studio_reply: boolean; reply_to: string | null; submitted_by: string | null;
  submitted_at: string; resolved_by: string | null; resolved_at: string | null;
};
export type Activity = {
  id: string; project_id: string; message: string; actor_id: string | null;
  actor_label: string | null; created_at: string;
};
export type Notification = {
  id: string; recipient_id: string; project_id: string | null; type: NotificationType;
  title: string; body: string | null; read_at: string | null; created_at: string;
};
