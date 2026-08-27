import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getFullProject } from "@/lib/queries";
import { Field, Input, Textarea, Select, Panel } from "@/components/admin-ui";
import { Label, Pill, LinkButton } from "@/components/ui";
import { formatDateShort, relativeDay } from "@/lib/format";
import {
  PHASE, MILESTONE, ACTION, APPROVAL, CREATIVE, DOCUMENT, DELIVERABLE, PROJECT,
} from "@/lib/status";
import {
  setPhaseForm, setStatusForm, addAction, addMilestone, addCreativeItem,
  addDeliverable, addDocument, requestApproval, studioReply, resolveFeedback, addUpdate,
} from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminProject({ params }: { params: { id: string } }) {
  await requireAdmin();
  const data = await getFullProject(params.id);
  if (!data) notFound();
  const { project, organization, phases, milestones, actions, approvals, creative, documents, deliverables, feedback, activity } = data;
  const pid = project.id;
  const hidden = <input type="hidden" name="project_id" value={pid} />;

  return (
    <main className="sb-wrap py-8 sm:py-12">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin" className="sb-mono text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] hover:text-yellow">← Projecten</Link>
          <Label className="mt-4">{organization.name}</Label>
          <h1 className="sb-display mt-1.5 text-[clamp(28px,5vw,56px)]">{project.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Pill label={PROJECT[project.status].label} variant={PROJECT[project.status].variant} />
            <span className="sb-mono text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">{project.internal_id}</span>
          </div>
        </div>
        <LinkButton href={`/portal/${pid}`} target="_blank">Bekijk als klant ↗</LinkButton>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {/* -------- Phase & status -------- */}
        <Panel title="Fase & status" hint="wat de klant als status ziet">
          <div className="flex flex-col gap-4">
            <form action={setPhaseForm} className="flex items-end gap-2">
              {hidden}
              <div className="flex-1"><Field label="Huidige fase">
                <Select name="phase_id" defaultValue={project.current_phase_id ?? ""}>
                  {phases.map((p) => <option key={p.id} value={p.id}>{p.position}. {p.name} — {PHASE[p.status].label}</option>)}
                </Select>
              </Field></div>
              <button className="sb-btn sb-btn--sm">Zet</button>
            </form>
            <form action={setStatusForm} className="flex items-end gap-2">
              {hidden}
              <div className="flex-1"><Field label="Projectstatus">
                <Select name="status" defaultValue={project.status}>
                  <option value="active">Actief</option>
                  <option value="on_hold">On hold</option>
                  <option value="completed">Afgerond</option>
                  <option value="archived">Gearchiveerd</option>
                </Select>
              </Field></div>
              <button className="sb-btn sb-btn--sm">Zet</button>
            </form>
          </div>
        </Panel>

        {/* -------- Update / activity -------- */}
        <Panel title="Update plaatsen" hint="verschijnt in de activity feed">
          <form action={addUpdate} className="flex items-end gap-2">
            {hidden}
            <div className="flex-1"><Field label="Bericht"><Input name="message" placeholder="Bijv. First cut geüpload" /></Field></div>
            <button className="sb-btn sb-btn--sm sb-btn--solid">Plaats</button>
          </form>
          <div className="mt-4 flex max-h-40 flex-col gap-2 overflow-y-auto">
            {activity.map((a) => (
              <div key={a.id} className="flex items-baseline gap-3">
                <span className="sb-mono w-16 shrink-0 text-[10px] uppercase tracking-[0.12em] text-[var(--faint)]">{relativeDay(a.created_at)}</span>
                <span className="text-sm text-[var(--dim)]">{a.message}</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* -------- Actions -------- */}
        <Panel title="Acties voor klant">
          <ListOrEmpty empty="Nog geen acties.">
            {actions.map((a) => (
              <Row key={a.id} title={a.title} meta={a.deadline ? `Deadline ${formatDateShort(a.deadline)}` : undefined}>
                <Pill label={ACTION[a.status].label} variant={ACTION[a.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={addAction} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Titel"><Input name="title" placeholder="Casting goedkeuren" required /></Field>
            <Field label="Omschrijving"><Textarea name="description" className="min-h-[72px]" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <Select name="action_type" defaultValue="approval">
                  <option value="approval">Approval</option>
                  <option value="feedback">Feedback</option>
                  <option value="upload">Upload</option>
                  <option value="information">Information</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field label="Deadline"><Input name="deadline" type="date" /></Field>
            </div>
            <Field label="CTA-label"><Input name="cta_label" placeholder="Bekijk selectie" /></Field>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Actie toevoegen</button>
          </form>
        </Panel>

        {/* -------- Approvals -------- */}
        <Panel title="Approvals">
          <ListOrEmpty empty="Nog geen goedkeuringen gevraagd.">
            {approvals.map((a) => (
              <Row key={a.id} title={a.title} meta={a.approved_at ? `Door akkoord ${formatDateShort(a.approved_at)}` : undefined}>
                <Pill label={APPROVAL[a.status].label} variant={APPROVAL[a.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={requestApproval} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <div className="grid grid-cols-[1fr_90px] gap-3">
              <Field label="Titel"><Input name="title" placeholder="Treatment" required /></Field>
              <Field label="Versie"><Input name="version_label" placeholder="V2" /></Field>
            </div>
            <Field label="Omschrijving"><Textarea name="description" className="min-h-[64px]" /></Field>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Goedkeuring vragen</button>
          </form>
        </Panel>

        {/* -------- Milestones -------- */}
        <Panel title="Timeline / mijlpalen">
          <ListOrEmpty empty="Nog geen mijlpalen.">
            {milestones.map((m) => (
              <Row key={m.id} title={m.title} meta={formatDateShort(m.milestone_date)}>
                <Pill label={MILESTONE[m.status].label} variant={MILESTONE[m.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={addMilestone} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Titel"><Input name="title" placeholder="Draaidag" required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Datum"><Input name="milestone_date" type="date" /></Field>
              <Field label="Status">
                <Select name="status" defaultValue="upcoming">
                  <option value="completed">Afgerond</option>
                  <option value="current">Nu</option>
                  <option value="upcoming">Gepland</option>
                  <option value="delayed">Uitgesteld</option>
                </Select>
              </Field>
            </div>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Mijlpaal toevoegen</button>
          </form>
        </Panel>

        {/* -------- Creative -------- */}
        <Panel title="Creative">
          <ListOrEmpty empty="Nog geen creative items.">
            {creative.map((c) => (
              <Row key={c.id} title={c.title} meta={c.kind}>
                <Pill label={CREATIVE[c.status].label} variant={CREATIVE[c.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={addCreativeItem} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Titel"><Input name="title" placeholder="Dit is geen game" required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Soort">
                <Select name="kind" defaultValue="concept">
                  <option value="concept">Concept</option>
                  <option value="moodboard">Moodboard</option>
                  <option value="treatment">Treatment</option>
                  <option value="script">Script</option>
                  <option value="storyboard">Storyboard</option>
                </Select>
              </Field>
              <Field label="Status">
                <Select name="status" defaultValue="in_development">
                  <option value="in_development">In ontwikkeling</option>
                  <option value="presented">Gepresenteerd</option>
                  <option value="feedback">Feedback</option>
                  <option value="approved">Goedgekeurd</option>
                </Select>
              </Field>
            </div>
            <Field label="Omschrijving"><Textarea name="description" className="min-h-[64px]" /></Field>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Creative toevoegen</button>
          </form>
        </Panel>

        {/* -------- Deliverables -------- */}
        <Panel title="Deliverables">
          <ListOrEmpty empty="Nog geen deliverables.">
            {deliverables.map((d) => (
              <Row key={d.id} title={d.name} meta={d.aspect_ratio ?? undefined}>
                <Pill label={DELIVERABLE[d.status].label} variant={DELIVERABLE[d.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={addDeliverable} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Naam"><Input name="name" placeholder="Hero Film" required /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Format"><Input name="format" placeholder="MP4" /></Field>
              <Field label="Ratio"><Input name="aspect_ratio" placeholder="16:9" /></Field>
              <Field label="Status">
                <Select name="status" defaultValue="in_progress">
                  <option value="in_progress">In productie</option>
                  <option value="review">Ter review</option>
                  <option value="final">Final</option>
                </Select>
              </Field>
            </div>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Deliverable toevoegen</button>
          </form>
        </Panel>

        {/* -------- Documents -------- */}
        <Panel title="Documenten">
          <ListOrEmpty empty="Nog geen documenten.">
            {documents.map((d) => (
              <Row key={d.id} title={d.name}>
                <Pill label={DOCUMENT[d.status].label} variant={DOCUMENT[d.status].variant} />
              </Row>
            ))}
          </ListOrEmpty>
          <form action={addDocument} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Naam"><Input name="name" placeholder="Draaiplanning" required /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <Select name="doc_type" defaultValue="other">
                  <option value="estimate">Offerte</option>
                  <option value="signed_estimate">Getekende offerte</option>
                  <option value="treatment">Treatment</option>
                  <option value="script">Script</option>
                  <option value="storyboard">Storyboard</option>
                  <option value="callsheet">Callsheet</option>
                  <option value="planning">Planning</option>
                  <option value="license">Licentie</option>
                  <option value="other">Overig</option>
                </Select>
              </Field>
              <Field label="Status">
                <Select name="status" defaultValue="draft">
                  <option value="draft">Concept</option>
                  <option value="waiting_approval">Wacht op goedkeuring</option>
                  <option value="approved">Goedgekeurd</option>
                  <option value="signed">Getekend</option>
                  <option value="latest">Laatste versie</option>
                </Select>
              </Field>
            </div>
            <button className="sb-btn sb-btn--sm sb-btn--solid self-start">+ Document toevoegen</button>
          </form>
        </Panel>

        {/* -------- Feedback -------- */}
        <Panel title="Feedback">
          <ListOrEmpty empty="Nog geen feedback.">
            {feedback.map((f) => (
              <div key={f.id} className="flex items-start justify-between gap-3 border-b border-[var(--line)] py-2.5 last:border-b-0">
                <div>
                  <span className={`sb-mono text-[10px] uppercase tracking-[0.14em] ${f.is_studio_reply ? "text-yellow" : "text-[var(--dim)]"}`}>
                    {f.is_studio_reply ? "Studio" : "Klant"}
                  </span>
                  <p className="mt-1 text-sm text-[var(--paper)]">{f.body}</p>
                </div>
                {!f.is_studio_reply && f.status !== "resolved" ? (
                  <form action={resolveFeedback.bind(null, f.id, pid)}>
                    <button className="sb-btn sb-btn--sm">Verwerkt</button>
                  </form>
                ) : f.status === "resolved" ? <Pill label="Verwerkt" variant="ok" /> : null}
              </div>
            ))}
          </ListOrEmpty>
          <form action={studioReply} className="mt-4 flex flex-col gap-3 border-t border-[var(--line)] pt-4">
            {hidden}
            <Field label="Reactie naar klant"><Textarea name="body" className="min-h-[64px]" placeholder="Bijv. verwerkt in V2…" /></Field>
            <button className="sb-btn sb-btn--sm self-start">Reageer</button>
          </form>
        </Panel>
      </div>
    </main>
  );
}

/* ---- small server helpers ---- */
function Row({ title, meta, children }: { title: string; meta?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-2.5 last:border-b-0">
      <div className="min-w-0">
        <div className="truncate font-display text-sm font-bold uppercase tracking-tight">{title}</div>
        {meta && <div className="sb-mono text-[10px] uppercase tracking-[0.12em] text-[var(--faint)]">{meta}</div>}
      </div>
      {children}
    </div>
  );
}

function ListOrEmpty({ empty, children }: { empty: string; children: React.ReactNode }) {
  const arr = Array.isArray(children) ? children : [children];
  const has = arr.some(Boolean) && arr.flat().length > 0;
  return has ? <div className="flex flex-col">{children}</div> : <p className="text-sm text-[var(--faint)]">{empty}</p>;
}
