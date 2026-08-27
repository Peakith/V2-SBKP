"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function currentUser() {
  const supabase = createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Niet ingelogd.");
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  return { supabase, userId: user.id, name: profile?.full_name ?? "Klant" };
}

/** Client approves an item. Records who/when and advances any linked action. */
export async function approveApproval(input: { approvalId: string; projectId: string; note?: string }) {
  const { supabase, userId, name } = await currentUser();
  const now = new Date().toISOString();

  const { data: approval, error } = await supabase
    .from("approvals")
    .update({
      status: "approved",
      approved_by: userId,
      approved_at: now,
      decision_note: input.note || null,
    })
    .eq("id", input.approvalId)
    .select("title, action_id, version_label")
    .single();
  if (error) return { ok: false, error: error.message };

  if (approval?.action_id) {
    await supabase.from("actions").update({
      status: "approved", completed_by: userId, completed_at: now,
    }).eq("id", approval.action_id);
  }

  await supabase.from("activity").insert({
    project_id: input.projectId,
    message: `${approval?.title ?? "Item"} goedgekeurd door ${name}`,
    actor_id: userId,
    actor_label: name,
  });

  revalidatePath(`/portal/${input.projectId}`);
  return { ok: true };
}

/** Client requests changes instead of approving. Note is required. */
export async function requestChanges(input: { approvalId: string; projectId: string; note: string }) {
  const { supabase, userId, name } = await currentUser();

  const { data: approval, error } = await supabase
    .from("approvals")
    .update({ status: "changes_requested", decision_note: input.note })
    .eq("id", input.approvalId)
    .select("title, action_id")
    .single();
  if (error) return { ok: false, error: error.message };

  if (approval?.action_id) {
    await supabase.from("actions").update({ status: "changes_requested" }).eq("id", approval.action_id);
  }

  // record the request as feedback too, so the studio sees the reasoning
  await supabase.from("feedback").insert({
    project_id: input.projectId,
    body: `Wijziging gevraagd op ${approval?.title ?? "item"}: ${input.note}`,
    status: "open",
    submitted_by: userId,
  });

  await supabase.from("activity").insert({
    project_id: input.projectId,
    message: `Wijziging gevraagd op ${approval?.title ?? "item"} door ${name}`,
    actor_id: userId, actor_label: name,
  });

  revalidatePath(`/portal/${input.projectId}`);
  return { ok: true };
}

/** Client submits general feedback (optionally on a specific asset). */
export async function submitFeedback(input: {
  projectId: string; body: string;
  parentType?: "creative" | "document" | "deliverable"; parentId?: string;
}) {
  const { supabase, userId, name } = await currentUser();
  if (!input.body.trim()) return { ok: false, error: "Feedback mag niet leeg zijn." };

  const { error } = await supabase.from("feedback").insert({
    project_id: input.projectId,
    body: input.body.trim(),
    parent_type: input.parentType ?? null,
    parent_id: input.parentId ?? null,
    status: "open",
    submitted_by: userId,
  });
  if (error) return { ok: false, error: error.message };

  await supabase.from("activity").insert({
    project_id: input.projectId,
    message: `Feedback gegeven door ${name}`,
    actor_id: userId, actor_label: name,
  });

  revalidatePath(`/portal/${input.projectId}`);
  return { ok: true };
}
