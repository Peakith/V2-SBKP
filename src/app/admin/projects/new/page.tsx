import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createProject } from "@/app/admin/actions";
import { Field, Input, Textarea, Select, Panel } from "@/components/admin-ui";
import { Label } from "@/components/ui";
import { PROJECT_TEMPLATES, PROJECT_TYPES } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const admin = await requireAdmin();
  const supabase = createSupabaseServerClient();
  const [{ data: orgs }, { data: admins }] = await Promise.all([
    supabase.from("organizations").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name").eq("role", "admin").order("full_name"),
  ]);

  const noClients = !orgs || orgs.length === 0;

  return (
    <main className="sb-wrap max-w-3xl py-10 sm:py-14">
      <Link href="/admin" className="sb-mono text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] hover:text-yellow">← Projecten</Link>
      <Label className="mt-6">Nieuw project</Label>
      <h1 className="sb-display mt-2 mb-8 text-[clamp(30px,5vw,52px)]">Project aanmaken</h1>

      {noClients ? (
        <Panel title="Eerst een klant nodig">
          <p className="text-[var(--dim)]">
            Je hebt nog geen klanten. <Link href="/admin/clients/new" className="text-yellow underline">Maak eerst een klant aan</Link>.
          </p>
        </Panel>
      ) : (
        <form action={createProject} className="flex flex-col gap-6">
          <Panel title="Basis">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Klant *">
                <Select name="organization_id" required defaultValue="">
                  <option value="" disabled>Kies klant…</option>
                  {orgs!.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
              </Field>
              <Field label="Projectnaam *"><Input name="name" required placeholder="Jeugdbrandweer Campagne 2026" /></Field>
              <Field label="Interne project-ID"><Input name="internal_id" placeholder="SB-2026-014" /></Field>
              <Field label="Projectmanager">
                <Select name="project_manager_id" defaultValue={admin.id}>
                  {(admins ?? []).map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                </Select>
              </Field>
              <Field label="Startdatum"><Input name="start_date" type="date" /></Field>
              <Field label="Verwachte oplevering"><Input name="expected_delivery" type="date" /></Field>
              <Field label="Projecttype">
                <Select name="project_type" defaultValue="campaign">
                  {PROJECT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Select>
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Omschrijving"><Textarea name="description" placeholder="Korte omschrijving van het project…" /></Field>
            </div>
          </Panel>

          <Panel title="Projecttemplate" hint="genereert de fases automatisch">
            <div className="grid gap-3 sm:grid-cols-2">
              {PROJECT_TEMPLATES.map((t, i) => (
                <label key={t.key} className="flex cursor-pointer flex-col gap-2 border border-[var(--line)] p-4 has-[:checked]:border-yellow">
                  <span className="flex items-center gap-2.5">
                    <input type="radio" name="template_key" value={t.key} defaultChecked={i === 0} className="accent-[var(--yellow)]" />
                    <span className="font-display text-sm font-bold uppercase tracking-tight">{t.label}</span>
                  </span>
                  <span className="text-sm text-[var(--dim)]">{t.description}</span>
                  <span className="sb-mono text-[10px] uppercase tracking-[0.12em] text-[var(--faint)]">
                    {t.phases.length} fases · {t.phases.join(" · ")}
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-sm text-[var(--faint)]">
              De fases worden na aanmaken automatisch aangemaakt en zijn per project aanpasbaar.
            </p>
          </Panel>

          <div className="flex gap-3">
            <button className="sb-btn sb-btn--solid" type="submit">Project aanmaken →</button>
            <Link href="/admin" className="sb-btn">Annuleren</Link>
          </div>
        </form>
      )}
    </main>
  );
}
