/**
 * Studio Brutaal — Project Hub · DEMO SEED
 * ---------------------------------------------------------------------------
 * Populates a Supabase project with realistic demo data so the full experience
 * can be tested end-to-end.
 *
 * Run AFTER applying the migrations (0001–0003):
 *     node supabase/seed/seed.mjs
 *
 * Requires in .env.local (or the shell env):
 *     NEXT_PUBLIC_SUPABASE_URL
 *     SUPABASE_SERVICE_ROLE_KEY   (server-only; bypasses RLS — never ship to client)
 *
 * Idempotent-ish: it deletes the demo auth users (by email) and their data
 * before re-inserting, so it can be re-run safely.
 * ---------------------------------------------------------------------------
 * Demo logins (email + password; magic link also works):
 *     admin  →  lars@studiobrutaal.nl     / studiobrutaal2026
 *     client →  teun@vrmwb.nl             / welkom2026        (VRMWB, primary)
 *     client →  sanne@vrmwb.nl            / welkom2026        (VRMWB, 2nd contact)
 *     client →  mila@noorderlicht.nl      / welkom2026        (Noorderlicht)
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// ---- load .env.local manually (no dependency) ----------------------------
const __dirname = dirname(fileURLToPath(import.meta.url));
try {
  const envPath = join(__dirname, "..", "..", ".env.local");
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  /* env may come from the shell instead */
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !KEY) {
  console.error("✕ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  console.error("  Fill in .env.local (see .env.example) before seeding.");
  process.exit(1);
}

const db = createClient(URL, KEY, { auth: { autoRefreshToken: false, persistSession: false } });

const iso = (d) => d; // dates passed as 'YYYY-MM-DD' strings
const ok = (label) => (res) => {
  if (res.error) {
    console.error(`✕ ${label}:`, res.error.message);
    process.exit(1);
  }
  return res.data;
};

// ---- users ---------------------------------------------------------------
const USERS = [
  { email: "lars@studiobrutaal.nl", password: "studiobrutaal2026", full_name: "Lars Klis", role: "admin", phone: "+31 6 19965084", initials: "LK" },
  { email: "teun@vrmwb.nl", password: "welkom2026", full_name: "Teun de Wit", role: "client", phone: "+31 6 21114455", initials: "TW" },
  { email: "sanne@vrmwb.nl", password: "welkom2026", full_name: "Sanne Vos", role: "client", phone: "+31 6 33220099", initials: "SV" },
  { email: "mila@noorderlicht.nl", password: "welkom2026", full_name: "Mila Berg", role: "client", phone: "+31 6 40551122", initials: "MB" },
];

async function resetUser(u) {
  // find & delete existing auth user with this email (cascades to profile + data)
  const { data } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = data?.users?.find((x) => x.email === u.email);
  if (existing) await db.auth.admin.deleteUser(existing.id);

  const created = ok(`create user ${u.email}`)(
    await db.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.full_name, role: u.role },
    })
  );
  const id = created.user.id;
  // the on_auth_user_created trigger made the profile; enrich it
  ok(`profile ${u.email}`)(
    await db.from("profiles").update({
      full_name: u.full_name,
      role: u.role,
      phone: u.phone,
      avatar_initials: u.initials,
    }).eq("id", id)
  );
  return id;
}

async function main() {
  console.log("→ Seeding Studio Brutaal demo data…");

  const ids = {};
  for (const u of USERS) ids[u.email] = await resetUser(u);
  console.log("  ✓ users");

  // ---- organizations -----------------------------------------------------
  const vrmwb = ok("org vrmwb")(
    await db.from("organizations").insert({
      name: "Veiligheidsregio Midden- en West-Brabant",
      contact_name: "Teun de Wit",
      email: "teun@vrmwb.nl",
      phone: "+31 76 529 5000",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );
  const noorderlicht = ok("org noorderlicht")(
    await db.from("organizations").insert({
      name: "Noorderlicht Ventures",
      contact_name: "Mila Berg",
      email: "mila@noorderlicht.nl",
      phone: "+31 20 210 3040",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );

  // profiles → their company + org_members
  await db.from("profiles").update({ organization_id: vrmwb.id }).in("id", [ids["teun@vrmwb.nl"], ids["sanne@vrmwb.nl"]]);
  await db.from("profiles").update({ organization_id: noorderlicht.id }).eq("id", ids["mila@noorderlicht.nl"]);
  ok("org_members")(await db.from("organization_members").insert([
    { organization_id: vrmwb.id, profile_id: ids["teun@vrmwb.nl"], is_primary: true },
    { organization_id: vrmwb.id, profile_id: ids["sanne@vrmwb.nl"], is_primary: false },
    { organization_id: noorderlicht.id, profile_id: ids["mila@noorderlicht.nl"], is_primary: true },
  ]));
  console.log("  ✓ organizations");

  // ========================================================================
  // PROJECT 1 — Jeugdbrandweer Campagne 2026 (rich; fills every section)
  // ========================================================================
  const p1 = ok("project jeugdbrandweer")(
    await db.from("projects").insert({
      organization_id: vrmwb.id,
      name: "Jeugdbrandweer Campagne 2026",
      internal_id: "SB-2026-014",
      project_manager_id: ids["lars@studiobrutaal.nl"],
      status: "active",
      project_type: "campaign",
      description:
        "Wervingscampagne voor de jeugdbrandweer waarin we de wereld van gaming tegenover echte actie zetten. Hero film plus social cutdowns.",
      start_date: "2026-08-12",
      expected_delivery: "2026-09-18",
      template_key: "film_production",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );

  // members (two contacts on this project)
  ok("p1 members")(await db.from("project_members").insert([
    { project_id: p1.id, profile_id: ids["teun@vrmwb.nl"], is_primary_contact: true },
    { project_id: p1.id, profile_id: ids["sanne@vrmwb.nl"], is_primary_contact: false },
  ]));

  // phases — matches the prototype stepper exactly (Productie = current)
  const phaseNames = ["Strategie", "Concept", "Pre-productie", "Productie", "Post-productie", "Oplevering", "Evaluatie"];
  const phaseStatus = ["completed", "completed", "completed", "current", "upcoming", "upcoming", "upcoming"];
  const phaseRows = ok("p1 phases")(await db.from("project_phases").insert(
    phaseNames.map((name, i) => ({ project_id: p1.id, position: i + 1, name, status: phaseStatus[i] }))
  ).select());
  const currentPhase = phaseRows.find((r) => r.status === "current");
  await db.from("projects").update({ current_phase_id: currentPhase.id }).eq("id", p1.id);

  // milestones (timeline)
  ok("p1 milestones")(await db.from("milestones").insert([
    { project_id: p1.id, position: 1, title: "Kick-off", milestone_date: "2026-08-12", status: "completed", description: "Startbijeenkomst en scope." },
    { project_id: p1.id, position: 2, title: "Conceptpresentatie", milestone_date: "2026-08-18", status: "completed", description: "Presentatie van het creatieve concept." },
    { project_id: p1.id, position: 3, title: "Pre-productie", milestone_date: "2026-08-25", status: "completed", description: "Casting, locatiescouting, planning." },
    { project_id: p1.id, position: 4, title: "Draaidag", milestone_date: "2026-09-04", status: "current", description: "Opname hero film en social cutdowns in Breda." },
    { project_id: p1.id, position: 5, title: "First cut", milestone_date: "2026-09-12", status: "upcoming", description: "Eerste montage ter review." },
    { project_id: p1.id, position: 6, title: "Final delivery", milestone_date: "2026-09-18", status: "upcoming", description: "Oplevering finale bestanden." },
  ]));

  // action required (casting approval) — links to an approval below
  const castAction = ok("p1 action")(
    await db.from("actions").insert({
      project_id: p1.id,
      title: "Casting goedkeuren",
      description: "We hebben drie kandidaten geselecteerd voor de hoofdrol. Bekijk de selectie en geef je voorkeur door zodat we de cast kunnen vastleggen voor de draaidag.",
      action_type: "approval",
      status: "waiting_client",
      deadline: "2026-08-31",
      cta_label: "Bekijk selectie",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );

  // creative items
  const concept = ok("p1 creative concept")(
    await db.from("creative_items").insert({
      project_id: p1.id, kind: "concept", position: 1, status: "approved",
      title: "Dit is geen game",
      description: "Een campagne waarin we de wereld van gaming tegenover echte actie zetten. Geen respawns. Geen tweede leven. Geen controller. Dit is echt.",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );
  const treatment = ok("p1 creative treatment")(
    await db.from("creative_items").insert({
      project_id: p1.id, kind: "treatment", position: 2, status: "feedback",
      title: "Treatment — Dit is geen game",
      description: "Visuele richting, referentiebeelden, toon en opbouw van de hero film plus social cutdowns.",
      created_by: ids["lars@studiobrutaal.nl"],
    }).select().single()
  );

  // treatment versions (V1 archived, V2 current)
  const treatmentV1 = ok("treatment v1")(await db.from("asset_versions").insert({
    project_id: p1.id, parent_type: "creative", parent_id: treatment.id,
    version_label: "V1", is_current: false, file_name: "treatment_v1.pdf", notes: "Eerste opzet.",
    created_by: ids["lars@studiobrutaal.nl"],
  }).select().single());
  const treatmentV2 = ok("treatment v2")(await db.from("asset_versions").insert({
    project_id: p1.id, parent_type: "creative", parent_id: treatment.id,
    version_label: "V2", is_current: true, file_name: "treatment_v2.pdf", notes: "Verwerkte feedback ronde 1.",
    created_by: ids["lars@studiobrutaal.nl"],
  }).select().single());

  // approvals — casting (pending, tied to the action) + treatment V2 (pending)
  ok("p1 approvals")(await db.from("approvals").insert([
    {
      project_id: p1.id, title: "Casting selectie", version_label: null,
      description: "Drie kandidaten voor de hoofdrol jeugdleider.",
      action_id: castAction.id, status: "pending", created_by: ids["lars@studiobrutaal.nl"],
    },
    {
      project_id: p1.id, title: "Treatment V2", version_label: "V2",
      description: "Definitief treatment ter goedkeuring voordat we de draaidag vastleggen.",
      parent_type: "creative", parent_id: treatment.id, version_id: treatmentV2.id,
      status: "pending", created_by: ids["lars@studiobrutaal.nl"],
    },
  ]));

  // documents
  ok("p1 documents")(await db.from("documents").insert([
    { project_id: p1.id, position: 1, name: "Offerte", doc_type: "signed_estimate", status: "signed" },
    { project_id: p1.id, position: 2, name: "Treatment", doc_type: "treatment", status: "approved" },
    { project_id: p1.id, position: 3, name: "Draaiplanning", doc_type: "planning", status: "latest" },
    { project_id: p1.id, position: 4, name: "Callsheets", doc_type: "callsheet", status: "latest" },
  ]));

  // deliverables
  ok("p1 deliverables")(await db.from("deliverables").insert([
    { project_id: p1.id, position: 1, name: "Hero Film", format: "MP4 / H.264", aspect_ratio: "16:9", status: "in_progress" },
    { project_id: p1.id, position: 2, name: "Social Cutdown 01", format: "MP4 / H.264", aspect_ratio: "9:16", status: "in_progress" },
    { project_id: p1.id, position: 3, name: "Social Cutdown 02", format: "MP4 / H.264", aspect_ratio: "9:16", status: "in_progress" },
    { project_id: p1.id, position: 4, name: "Social Cutdown 03", format: "MP4 / H.264", aspect_ratio: "1:1", status: "in_progress" },
  ]));

  // feedback thread (client + studio reply, resolved)
  const fb1 = ok("p1 feedback")(await db.from("feedback").insert({
    project_id: p1.id, parent_type: "creative", parent_id: treatment.id, version_id: treatmentV1.id,
    body: "Sterk concept. Kan de opening iets korter en de overgang naar de echte actie eerder komen?",
    status: "resolved", submitted_by: ids["teun@vrmwb.nl"],
    resolved_by: ids["lars@studiobrutaal.nl"], resolved_at: new Date().toISOString(),
  }).select().single());
  ok("p1 feedback reply")(await db.from("feedback").insert({
    project_id: p1.id, parent_type: "creative", parent_id: treatment.id,
    body: "Helder, verwerkt in V2 — de opening is 8 seconden korter en de reveal komt eerder.",
    status: "resolved", is_studio_reply: true, reply_to: fb1.id, submitted_by: ids["lars@studiobrutaal.nl"],
  }));

  // activity
  ok("p1 activity")(await db.from("activity").insert([
    { project_id: p1.id, message: "Treatment V2 geüpload", actor_id: ids["lars@studiobrutaal.nl"], actor_label: "Lars Klis", created_at: daysAgo(0) },
    { project_id: p1.id, message: "Casting selectie klaargezet ter goedkeuring", actor_id: ids["lars@studiobrutaal.nl"], actor_label: "Lars Klis", created_at: daysAgo(1) },
    { project_id: p1.id, message: "Draaidag bevestigd op 4 september", actor_id: ids["lars@studiobrutaal.nl"], actor_label: "Lars Klis", created_at: daysAgo(2) },
    { project_id: p1.id, message: "Pre-productie afgerond", actor_id: ids["lars@studiobrutaal.nl"], actor_label: "Lars Klis", created_at: daysAgo(3) },
  ]));

  // notifications for the primary contact
  ok("p1 notifications")(await db.from("notifications").insert([
    { recipient_id: ids["teun@vrmwb.nl"], project_id: p1.id, type: "approval_request", title: "Casting ter goedkeuring", body: "Bekijk de selectie en geef je voorkeur door. Deadline 31 augustus." },
    { recipient_id: ids["teun@vrmwb.nl"], project_id: p1.id, type: "new_version", title: "Treatment V2 klaargezet", body: "De nieuwe versie van het treatment staat klaar." },
  ]));

  console.log("  ✓ project 1 — Jeugdbrandweer Campagne 2026");

  // ========================================================================
  // PROJECT 2 — VRMWB, completed & archived (tests Archive on the landing)
  // ========================================================================
  const p2 = ok("project 2")(await db.from("projects").insert({
    organization_id: vrmwb.id, name: "Brandweer Recruitment 2025", internal_id: "SB-2025-031",
    project_manager_id: ids["lars@studiobrutaal.nl"], status: "archived", project_type: "recruitment",
    description: "Recruitmentfilm voor de vrijwillige brandweer.", start_date: "2025-03-01",
    expected_delivery: "2025-05-20", template_key: "film_production", archived_at: new Date("2025-06-01").toISOString(),
    created_by: ids["lars@studiobrutaal.nl"],
  }).select().single());
  ok("p2 members")(await db.from("project_members").insert({ project_id: p2.id, profile_id: ids["teun@vrmwb.nl"], is_primary_contact: true }));
  const p2phases = ok("p2 phases")(await db.from("project_phases").insert(
    phaseNames.map((name, i) => ({ project_id: p2.id, position: i + 1, name, status: "completed" }))
  ).select());
  await db.from("projects").update({ current_phase_id: p2phases[p2phases.length - 1].id }).eq("id", p2.id);
  ok("p2 deliverables")(await db.from("deliverables").insert([
    { project_id: p2.id, position: 1, name: "Recruitment Film", format: "MP4 / H.264", aspect_ratio: "16:9", status: "final" },
    { project_id: p2.id, position: 2, name: "Social Teaser", format: "MP4 / H.264", aspect_ratio: "9:16", status: "final" },
  ]));
  console.log("  ✓ project 2 — Brandweer Recruitment 2025 (archived)");

  // ========================================================================
  // PROJECT 3 — Noorderlicht brandfilm (second client, early phase)
  // ========================================================================
  const p3 = ok("project 3")(await db.from("projects").insert({
    organization_id: noorderlicht.id, name: "Noorderlicht Brandfilm", internal_id: "SB-2026-021",
    project_manager_id: ids["lars@studiobrutaal.nl"], status: "active", project_type: "brandfilm",
    description: "Brandfilm die de nieuwe positionering van Noorderlicht Ventures neerzet.",
    start_date: "2026-08-01", expected_delivery: "2026-10-15", template_key: "campaign",
    created_by: ids["lars@studiobrutaal.nl"],
  }).select().single());
  ok("p3 members")(await db.from("project_members").insert({ project_id: p3.id, profile_id: ids["mila@noorderlicht.nl"], is_primary_contact: true }));
  const camNames = ["Ambitie", "Richting", "Concept", "Campagne-ontwikkeling", "Pre-productie", "Productie", "Post-productie", "Launch", "Impact"];
  const camStatus = ["completed", "current", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"];
  const p3phases = ok("p3 phases")(await db.from("project_phases").insert(
    camNames.map((name, i) => ({ project_id: p3.id, position: i + 1, name, status: camStatus[i] }))
  ).select());
  await db.from("projects").update({ current_phase_id: p3phases.find((r) => r.status === "current").id }).eq("id", p3.id);
  ok("p3 action")(await db.from("actions").insert({
    project_id: p3.id, title: "Treatment goedkeuren", action_type: "approval", status: "waiting_client",
    description: "Eerste treatment ter goedkeuring.", deadline: "2026-09-05", cta_label: "Bekijk treatment",
    created_by: ids["lars@studiobrutaal.nl"],
  }));
  ok("p3 milestones")(await db.from("milestones").insert([
    { project_id: p3.id, position: 1, title: "Kick-off", milestone_date: "2026-08-01", status: "completed" },
    { project_id: p3.id, position: 2, title: "Conceptrichting", milestone_date: "2026-08-28", status: "current" },
    { project_id: p3.id, position: 3, title: "Draaidagen", milestone_date: "2026-09-25", status: "upcoming" },
  ]));
  ok("p3 notifications")(await db.from("notifications").insert({
    recipient_id: ids["mila@noorderlicht.nl"], project_id: p3.id, type: "action_required",
    title: "Treatment ter goedkeuring", body: "Het eerste treatment staat klaar.",
  }));
  console.log("  ✓ project 3 — Noorderlicht Brandfilm");

  console.log("\n✓ Seed complete.\n");
  console.log("  Demo logins (password or magic link):");
  console.log("    admin   lars@studiobrutaal.nl   / studiobrutaal2026");
  console.log("    client  teun@vrmwb.nl           / welkom2026");
  console.log("    client  mila@noorderlicht.nl    / welkom2026\n");
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
