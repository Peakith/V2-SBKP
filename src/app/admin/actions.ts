"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getTemplate } from "@/lib/templates";
import { initials } from "@/lib/format";

/** Verify the caller is an admin; return their session client + identity. */
async function guard() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");
  const { data: profile } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
  if (profile?.role !== "admin") throw new Error("Geen toegang.");
  return { supabase, userId: user.id, name: profile.full_name ?? "Studio Brutaal" };
}

async function logActivity(projectId: string, message: string, actorId: string, actorLabel: string) {
  const supabase = createSupabaseServerClient();
  await supabase.from("activity").insert({ project_id: projectId, message, actor_id: actorId, actor_label: actorLabel });
}

/** Find an existing profile by email, or create a client login (service role). */
async function ensureContact(email: string, fullName: string, organizationId: string) {
  const admin = createSupabaseAdminClient();
  const email_l = email.trim().toLowerCase();

  // already a profile?
  const { data: existing } = await admin.from("profiles").select("id").eq("email", email_l).maybeSingle();
  let profileId = existing?.id as string | undefined;

  if (!profileId) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email: email_l,
      email_confirm: true, // they sign in via magic link
      user_metadata: { full_name: fullName, role: "client" },
    });
    if (error) throw new Error(`Contact aanmaken mislukt: ${error.message}`);
    profileId = created.user.id;
  }

  await admin.from("profiles").update({
    full_name: fullName, role: "client", organization_id: organizationId,
    avatar_initials: initials(fullName),
  }).eq("id", profileId);

  await admin.from("organization_members")
    .upsert({ organization_id: organizationId, profile_id: profileId }, { onConflict: "organization_id,profile_id" });

  return profileId;
}

/* ============================ CLIENTS ============================ */
export async function createClient(formData: FormData) {
  const { supabase, userId } = await guard();
  const name = String(formData.get("name") || "").trim();
  const contactName = String(formData.get("contact_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  if (!name) throw new Error("Bedrijfsnaam is verplicht.");

  const { data: org, error } = await supabase.from("organizations").insert({
    name, contact_name: contactName || null, email: email || null, phone: phone || null, created_by: userId,
  }).select("id").single();
  if (error) throw new Error(error.message);

  if (email && contactName) {
    await ensureContact(email, contactName, org.id);
  }

  revalidatePath("/admin");
  redirect(`/admin?created=client`);
}

/* ============================ PROJECTS ============================ */
export async function createProject(formData: FormData) {
  const { supabase, userId, name: actor } = await guard();

  const organization_id = String(formData.get("organization_id") || "");
  const pname = String(formData.get("name") || "").trim();
  const internal_id = String(formData.get("internal_id") || "").trim();
  const project_manager_id = String(formData.get("project_manager_id") || "") || userId;
  const project_type = String(formData.get("project_type") || "other");
  const start_date = String(formData.get("start_date") || "") || null;
  const expected_delivery = String(formData.get("expected_delivery") || "") || null;
  const description = String(formData.get("description") || "").trim();
  const templateKey = String(formData.get("template_key") || "film_production");
  if (!organization_id || !pname) throw new Error("Klant en projectnaam zijn verplicht.");

  const { data: project, error } = await supabase.from("projects").insert({
    organization_id, name: pname, internal_id: internal_id || null,
    project_manager_id, project_type: project_type as any, description: description || null,
    start_date, expected_delivery, template_key: templateKey, status: "active", created_by: userId,
  }).select("id").single();
  if (error) throw new Error(error.message);

  // generate phases from the template; first phase = current
  const template = getTemplate(templateKey);
  if (template) {
    const rows = template.phases.map((n, i) => ({
      project_id: project.id, position: i + 1, name: n, status: i === 0 ? "current" : "upcoming",
    }));
    const { data: phases } = await supabase.from("project_phases").insert(rows).select("id, position");
    const first = phases?.find((p) => p.position === 1);
    if (first) await supabase.from("projects").update({ current_phase_id: first.id }).eq("id", project.id);
  }

  // link an existing contact from the org (all its members) to the project
  const { data: members } = await supabase.from("organization_members")
    .select("profile_id, is_primary").eq("organization_id", organization_id);
  if (members?.length) {
    await supabase.from("project_members").upsert(
      members.map((m) => ({ project_id: project.id, profile_id: m.profile_id, is_primary_contact: m.is_primary })),
      { onConflict: "project_id,profile_id" }
    );
  }

  await logActivity(project.id, "Project aangemaakt", userId, actor);
  redirect(`/admin/projects/${project.id}`);
}

export async function setCurrentPhase(projectId: string, phaseId: string) {
  const { supabase, userId, name } = await guard();
  const { data: phases } = await supabase.from("project_phases").select("id, position, name").eq("project_id", projectId).order("position");
  const target = phases?.find((p) => p.id === phaseId);
  if (!target || !phases) return;
  for (const p of phases) {
    const status = p.position < target.position ? "completed" : p.position === target.position ? "current" : "upcoming";
    await supabase.from("project_phases").update({ status }).eq("id", p.id);
  }
  await supabase.from("projects").update({ current_phase_id: phaseId }).eq("id", projectId);
  await logActivity(projectId, `Fase gewijzigd naar ${target.name}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function updateProjectStatus(projectId: string, status: string) {
  const { supabase, userId, name } = await guard();
  const patch: Record<string, unknown> = { status };
  if (status === "archived") patch.archived_at = new Date().toISOString();
  await supabase.from("projects").update(patch).eq("id", projectId);
  await logActivity(projectId, `Projectstatus: ${status}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath("/admin");
}

export async function archiveProject(projectId: string) {
  await updateProjectStatus(projectId, "archived");
}

/* thin FormData wrappers so plain <form> posts can drive these */
export async function setPhaseForm(formData: FormData) {
  await setCurrentPhase(String(formData.get("project_id")), String(formData.get("phase_id")));
}
export async function setStatusForm(formData: FormData) {
  await updateProjectStatus(String(formData.get("project_id")), String(formData.get("status")));
}

/* ============================ CONTENT ============================ */
export async function addMilestone(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const title = String(formData.get("title") || "").trim();
  if (!title) return;
  const { count } = await supabase.from("milestones").select("*", { count: "exact", head: true }).eq("project_id", projectId);
  await supabase.from("milestones").insert({
    project_id: projectId, title,
    description: String(formData.get("description") || "") || null,
    milestone_date: String(formData.get("milestone_date") || "") || null,
    status: String(formData.get("status") || "upcoming") as any,
    position: (count ?? 0) + 1, created_by: userId,
  });
  await logActivity(projectId, `Mijlpaal toegevoegd: ${title}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function addAction(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const title = String(formData.get("title") || "").trim();
  if (!title) return;
  await supabase.from("actions").insert({
    project_id: projectId, title,
    description: String(formData.get("description") || "") || null,
    action_type: String(formData.get("action_type") || "other") as any,
    deadline: String(formData.get("deadline") || "") || null,
    cta_label: String(formData.get("cta_label") || "") || null,
    status: "waiting_client", created_by: userId,
  });
  await logActivity(projectId, `Actie voor klant: ${title}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function addCreativeItem(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const title = String(formData.get("title") || "").trim();
  if (!title) return;
  const { count } = await supabase.from("creative_items").select("*", { count: "exact", head: true }).eq("project_id", projectId);
  await supabase.from("creative_items").insert({
    project_id: projectId, title,
    kind: String(formData.get("kind") || "concept") as any,
    description: String(formData.get("description") || "") || null,
    status: String(formData.get("status") || "in_development") as any,
    position: (count ?? 0) + 1, created_by: userId,
  });
  await logActivity(projectId, `Creative toegevoegd: ${title}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function addDeliverable(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const dname = String(formData.get("name") || "").trim();
  if (!dname) return;
  const { count } = await supabase.from("deliverables").select("*", { count: "exact", head: true }).eq("project_id", projectId);
  await supabase.from("deliverables").insert({
    project_id: projectId, name: dname,
    format: String(formData.get("format") || "") || null,
    aspect_ratio: String(formData.get("aspect_ratio") || "") || null,
    status: String(formData.get("status") || "in_progress") as any,
    position: (count ?? 0) + 1, created_by: userId,
  });
  await logActivity(projectId, `Deliverable toegevoegd: ${dname}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function addDocument(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const dname = String(formData.get("name") || "").trim();
  if (!dname) return;
  const { count } = await supabase.from("documents").select("*", { count: "exact", head: true }).eq("project_id", projectId);
  await supabase.from("documents").insert({
    project_id: projectId, name: dname,
    doc_type: String(formData.get("doc_type") || "other") as any,
    status: String(formData.get("status") || "draft") as any,
    position: (count ?? 0) + 1, created_by: userId,
  });
  await logActivity(projectId, `Document toegevoegd: ${dname}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

/* ============================ APPROVALS & FEEDBACK ============================ */
export async function requestApproval(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const title = String(formData.get("title") || "").trim();
  if (!title) return;
  const version_label = String(formData.get("version_label") || "") || null;
  const description = String(formData.get("description") || "") || null;

  await supabase.from("approvals").insert({
    project_id: projectId, title, version_label, description, status: "pending", created_by: userId,
  });

  // notify the project's client contacts
  const { data: members } = await supabase.from("project_members")
    .select("profile:profiles(id, role)").eq("project_id", projectId);
  const recipients = (members ?? [])
    .map((m: any) => m.profile).filter((p: any) => p && p.role === "client");
  if (recipients.length) {
    await supabase.from("notifications").insert(recipients.map((p: any) => ({
      recipient_id: p.id, project_id: projectId, type: "approval_request",
      title: "Ter goedkeuring", body: `${title} staat klaar ter goedkeuring.`,
    })));
  }

  await logActivity(projectId, `Goedkeuring gevraagd: ${title}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function studioReply(formData: FormData) {
  const { supabase, userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const body = String(formData.get("body") || "").trim();
  const replyTo = String(formData.get("reply_to") || "") || null;
  if (!body) return;
  await supabase.from("feedback").insert({
    project_id: projectId, body, is_studio_reply: true, reply_to: replyTo, status: "open", submitted_by: userId,
  });
  await logActivity(projectId, `Reactie gegeven door ${name}`, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function resolveFeedback(feedbackId: string, projectId: string) {
  const { supabase, userId, name } = await guard();
  await supabase.from("feedback").update({
    status: "resolved", resolved_by: userId, resolved_at: new Date().toISOString(),
  }).eq("id", feedbackId);
  await logActivity(projectId, "Feedback verwerkt", userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function addUpdate(formData: FormData) {
  const { userId, name } = await guard();
  const projectId = String(formData.get("project_id"));
  const message = String(formData.get("message") || "").trim();
  if (!message) return;
  await logActivity(projectId, message, userId, name);
  revalidatePath(`/admin/projects/${projectId}`);
}
