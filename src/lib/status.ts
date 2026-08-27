/**
 * Central mapping of enum values → Dutch labels + pill styling.
 * "yellow" variant is reserved for current / action-needed / important states.
 */
import type {
  PhaseStatus, MilestoneStatus, ActionStatus, ApprovalStatus,
  CreativeStatus, DocumentStatus, DeliverableStatus, ProjectStatus, ProjectType,
} from "./types";

export type PillVariant = "yellow" | "ok" | "faint" | "default";

type Entry = { label: string; variant: PillVariant };

export const PHASE: Record<PhaseStatus, Entry> = {
  completed: { label: "Afgerond", variant: "ok" },
  current: { label: "Nu bezig", variant: "yellow" },
  upcoming: { label: "Volgt", variant: "faint" },
};

export const MILESTONE: Record<MilestoneStatus, Entry> = {
  completed: { label: "Afgerond", variant: "ok" },
  current: { label: "Nu", variant: "yellow" },
  upcoming: { label: "Gepland", variant: "faint" },
  delayed: { label: "Uitgesteld", variant: "yellow" },
};

export const ACTION: Record<ActionStatus, Entry> = {
  open: { label: "Open", variant: "yellow" },
  waiting_client: { label: "Wacht op jullie", variant: "yellow" },
  completed: { label: "Afgerond", variant: "ok" },
  approved: { label: "Goedgekeurd", variant: "ok" },
  changes_requested: { label: "Wijziging gevraagd", variant: "yellow" },
  feedback_submitted: { label: "Feedback gegeven", variant: "ok" },
  cancelled: { label: "Vervallen", variant: "faint" },
};

export const APPROVAL: Record<ApprovalStatus, Entry> = {
  pending: { label: "Wacht op goedkeuring", variant: "yellow" },
  approved: { label: "Goedgekeurd", variant: "ok" },
  changes_requested: { label: "Wijziging gevraagd", variant: "yellow" },
};

export const CREATIVE: Record<CreativeStatus, Entry> = {
  in_development: { label: "In ontwikkeling", variant: "faint" },
  presented: { label: "Gepresenteerd", variant: "ok" },
  feedback: { label: "Feedback", variant: "yellow" },
  approved: { label: "Goedgekeurd", variant: "ok" },
};

export const DOCUMENT: Record<DocumentStatus, Entry> = {
  draft: { label: "Concept", variant: "faint" },
  waiting_approval: { label: "Wacht op goedkeuring", variant: "yellow" },
  approved: { label: "Goedgekeurd", variant: "ok" },
  signed: { label: "Getekend", variant: "ok" },
  latest: { label: "Laatste versie", variant: "ok" },
};

export const DELIVERABLE: Record<DeliverableStatus, Entry> = {
  in_progress: { label: "In productie", variant: "faint" },
  review: { label: "Ter review", variant: "yellow" },
  final: { label: "Final", variant: "yellow" },
};

export const PROJECT: Record<ProjectStatus, Entry> = {
  active: { label: "Actief", variant: "yellow" },
  on_hold: { label: "On hold", variant: "faint" },
  completed: { label: "Afgerond", variant: "ok" },
  archived: { label: "Gearchiveerd", variant: "faint" },
};

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  brandfilm: "Brandfilm",
  commercial: "Commercial",
  campaign: "Campaign",
  employer_branding: "Employer Branding",
  recruitment: "Recruitment",
  corporate_film: "Corporate Film",
  social_campaign: "Social Campaign",
  other: "Overig",
};
