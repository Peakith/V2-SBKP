import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { getFullProject } from "@/lib/queries";
import { TopBar } from "@/components/TopBar";
import { SectionNav } from "@/components/SectionNav";
import { ViewerButton } from "@/components/ViewerButton";
import { Pill, Label, SectionHeader, Avatar, EmptyState } from "@/components/ui";
import { ApprovalCard, FeedbackForm } from "./ClientBits";
import { formatDateLong, formatDateShort, relativeDay } from "@/lib/format";
import {
  PHASE, MILESTONE, DELIVERABLE, DOCUMENT, CREATIVE,
} from "@/lib/status";
import type {
  ProjectPhase, Milestone, Deliverable, DocumentItem, CreativeItem, Activity,
} from "@/lib/types";

export default async function ProjectOverview({ params }: { params: { projectId: string } }) {
  await requireProfile();
  const data = await getFullProject(params.projectId);
  if (!data) notFound();

  const {
    project, organization, manager, phases, milestones, actions, approvals,
    creative, documents, deliverables, feedback, activity, contacts,
  } = data;

  const currentPhase = phases.find((p) => p.id === project.current_phase_id) ?? phases.find((p) => p.status === "current");
  const pendingApprovals = approvals.filter((a) => a.status === "pending");
  const coveredActionIds = new Set(pendingApprovals.map((a) => a.action_id).filter(Boolean));
  const openActions = actions.filter(
    (a) => ["open", "waiting_client", "changes_requested"].includes(a.status) && !coveredActionIds.has(a.id)
  );
  const hasActionRequired = pendingApprovals.length > 0 || openActions.length > 0;

  const nextMilestone = milestones.find((m) => m.status === "current") ?? milestones.find((m) => m.status === "upcoming");
  const concept = creative.find((c) => c.kind === "concept");
  const feedbackItem = creative.find((c) => c.status === "feedback") ?? creative.find((c) => c.kind === "treatment");
  const primaryContact = contacts.find((c) => c.role === "client") ?? contacts[0];

  const navItems = [
    hasActionRequired ? { id: "action", label: "Actie" } : null,
    { id: "next", label: "Next up" },
    { id: "progress", label: "Voortgang" },
    { id: "timeline", label: "Timeline" },
    { id: "creative", label: "Creative" },
    { id: "feedback", label: "Feedback" },
    { id: "files", label: "Files" },
    { id: "docs", label: "Docs" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <>
      <TopBar homeHref="/portal" center={<SectionNav items={navItems} />} />

      {/* ================= HERO ================= */}
      <div className="sb-wrap">
        <section className="border-b border-[var(--line)] py-12 sm:py-16 lg:py-24">
          <div className="mb-8 flex flex-wrap items-baseline gap-x-5 gap-y-2.5 sm:mb-10">
            <span className="sb-mono text-[clamp(12px,1.4vw,14px)] uppercase tracking-[0.2em]">{organization.name}</span>
            <Label>Studio Brutaal — Project Hub</Label>
          </div>
          <h1 className="sb-display m-0 text-[clamp(38px,10vw,120px)] leading-[0.88]">{project.name}</h1>

          <div className="mt-9 grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] sm:mt-12 sm:grid-cols-4">
            <MetaCell label="Status">
              <span className="inline-flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-[0.14em] text-yellow">
                <span className="h-2 w-2 animate-pulse rounded-full bg-yellow" />
                {currentPhase?.name ?? "—"}
              </span>
            </MetaCell>
            <MetaCell label="Projectmanager">{manager?.full_name ?? "—"}</MetaCell>
            <MetaCell label="E-mail">
              {manager?.email ? <a className="hover:text-yellow" href={`mailto:${manager.email}`}>{manager.email}</a> : "—"}
            </MetaCell>
            <MetaCell label="Projectcode"><span className="sb-mono">{project.internal_id ?? "—"}</span></MetaCell>
          </div>
        </section>
      </div>

      {/* ================= 1. ACTION REQUIRED ================= */}
      {hasActionRequired && (
        <div className="sb-wrap" id="action">
          <section className="border-b border-[var(--line)] py-14 sm:py-20">
            <SectionHeader index="/01" title="Actie nodig" />
            <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-2">
              {pendingApprovals.map((a) => (
                <ApprovalCard key={a.id} approval={a} />
              ))}
              {openActions.map((a) => (
                <div key={a.id} className="relative flex flex-col gap-4 bg-[var(--ink)] p-6 sm:p-8">
                  <span className="absolute inset-y-0 left-0 w-1 bg-yellow" />
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 bg-yellow" />
                    <span className="sb-mono text-xs font-bold uppercase tracking-[0.2em] text-yellow">Action required</span>
                  </div>
                  <div className="sb-display text-[clamp(20px,2.6vw,28px)]">{a.title}</div>
                  {a.description && <p className="max-w-prose text-[var(--dim)]">{a.description}</p>}
                  {a.deadline && (
                    <span className="sb-mono inline-flex w-fit items-center gap-2 bg-[var(--yellow-w)] px-2.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-yellow">
                      Deadline — {formatDateShort(a.deadline)}
                    </span>
                  )}
                  <div className="mt-auto pt-2">
                    <ViewerButton
                      label={a.cta_label ?? "Bekijk"}
                      solid
                      kicker="Action required"
                      title={a.title}
                      frameLabels={[a.title.toUpperCase(), "STUDIO BRUTAAL", "", project.internal_id ?? ""]}
                    >
                      <p className="text-[var(--dim)]">{a.description}</p>
                      <p className="mt-3 text-sm text-[var(--faint)]">
                        Neem voor deze actie contact op met je projectmanager, of reageer via de feedbacksectie.
                      </p>
                    </ViewerButton>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================= 2. NEXT UP ================= */}
      <div className="sb-wrap" id="next">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/02" : "/01"} title="Next up" />
          {nextMilestone ? (
            <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] lg:grid-cols-2">
              <div className="flex flex-col gap-5 bg-[var(--ink)] p-6 sm:p-10">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 bg-[var(--dim)]" />
                  <span className="sb-mono text-xs font-bold uppercase tracking-[0.2em]">Next up</span>
                </div>
                <div>
                  <Label>{nextMilestone.title}</Label>
                  <div className="sb-display mt-1.5 text-[clamp(24px,3.4vw,36px)]">
                    {formatDateLong(nextMilestone.milestone_date)}
                  </div>
                </div>
                {nextMilestone.description && <p className="text-[var(--dim)]">{nextMilestone.description}</p>}
                <div className="mt-auto pt-2">
                  <ViewerButton
                    label="Bekijk planning"
                    kicker="Next up — Productie"
                    title={nextMilestone.title}
                    frameLabels={["PLANNING", formatDateShort(nextMilestone.milestone_date).toUpperCase(), "", project.internal_id ?? ""]}
                  >
                    <p className="text-[var(--paper)]">{nextMilestone.title} — {formatDateLong(nextMilestone.milestone_date)}</p>
                    {nextMilestone.description && <p className="mt-2 text-[var(--dim)]">{nextMilestone.description}</p>}
                    <p className="mt-4 text-sm text-[var(--faint)]">
                      De volledige planning en callsheets verschijnen hier zodra ze definitief zijn.
                    </p>
                  </ViewerButton>
                </div>
              </div>
              <div className="hidden bg-[var(--ink)] p-3 lg:block">
                <div className="sb-frame h-full" style={{ minHeight: 240 }}>
                  <div className="bars" /><div className="grain" />
                  <span className="tc" style={{ top: 14, left: 16 }}>NEXT MILESTONE</span>
                  <span className="tc" style={{ top: 14, right: 16, color: "var(--yellow)" }}>
                    {formatDateShort(nextMilestone.milestone_date).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState title="Nog niets ingepland">De eerstvolgende mijlpaal verschijnt hier.</EmptyState>
          )}
        </section>
      </div>

      {/* ================= 3. PROGRESS (stepper) ================= */}
      <div className="sb-wrap" id="progress">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/03" : "/02"} title="Voortgang" />
          <Stepper phases={phases} />
        </section>
      </div>

      {/* ================= 4. TIMELINE ================= */}
      <div className="sb-wrap" id="timeline">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/04" : "/03"} title="Timeline" />
          {milestones.length ? <Timeline milestones={milestones} /> : <EmptyState title="Nog geen mijlpalen" />}
        </section>
      </div>

      {/* ================= 5. CREATIVE ================= */}
      <div className="sb-wrap" id="creative">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/05" : "/04"} title="Creative" />
          {concept || creative.length ? (
            <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
              <div>
                {concept ? (
                  <>
                    <Label>Concept</Label>
                    <div className="sb-display my-3.5 text-[clamp(30px,5vw,60px)]">{concept.title}</div>
                    {concept.description && <p className="max-w-[46ch] text-[17px] text-[var(--dim)]">{concept.description}</p>}
                  </>
                ) : (
                  <div className="sb-display text-3xl">{creative[0]?.title}</div>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  {creative.map((c) => (
                    <ViewerButton
                      key={c.id}
                      label={`Open ${c.kind === "concept" ? "concept" : c.kind}`}
                      kicker={`Creative — ${CREATIVE[c.status].label}`}
                      title={c.title}
                      frameLabels={[c.kind.toUpperCase(), "MOODBOARD", "", project.internal_id ?? ""]}
                    >
                      <div className="mb-4"><Pill label={CREATIVE[c.status].label} variant={CREATIVE[c.status].variant} /></div>
                      {c.description && <p className="text-[var(--dim)]">{c.description}</p>}
                    </ViewerButton>
                  ))}
                </div>
              </div>
              <ViewerFrameStatic internalId={project.internal_id} title={concept?.title ?? "Moodboard"} />
            </div>
          ) : (
            <EmptyState title="Creative volgt">Het creatieve concept verschijnt hier zodra het klaarstaat.</EmptyState>
          )}
        </section>
      </div>

      {/* ================= 6. FEEDBACK ================= */}
      <div className="sb-wrap" id="feedback">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/06" : "/05"} title={feedbackItem?.title ?? "Feedback"} />
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
            <div className="sb-frame" style={{ aspectRatio: "16/9" }}>
              <div className="bars" /><div className="grain" />
              <span className="tc" style={{ top: 12, left: 14 }}>{(feedbackItem?.title ?? "REVIEW").toUpperCase()}</span>
              <span className="tc" style={{ top: 12, right: 14, color: "var(--yellow)" }}>REVIEW</span>
              <span className="tc" style={{ bottom: 12, left: 14 }}>STUDIO BRUTAAL</span>
              <span className="tc" style={{ bottom: 12, right: 14 }}>{project.internal_id}</span>
            </div>
            <div className="flex flex-col justify-center gap-5">
              <div className="flex flex-wrap gap-x-6 gap-y-4">
                <div>
                  <Label>Status</Label>
                  <div className="sb-display mt-1 text-lg text-yellow">
                    {feedbackItem ? CREATIVE[feedbackItem.status].label : "Klaar voor feedback"}
                  </div>
                </div>
              </div>
              <div>
                <Label className="mb-2.5 block">Jullie feedback</Label>
                <FeedbackForm
                  projectId={project.id}
                  parentType={feedbackItem ? "creative" : undefined}
                  parentId={feedbackItem?.id}
                />
              </div>
            </div>
          </div>

          {feedback.length > 0 && (
            <div className="mt-10">
              <Label className="mb-4 block">Feedback historie</Label>
              <div className="flex flex-col gap-px border border-[var(--line)] bg-[var(--line)]">
                {feedback.map((f) => (
                  <div key={f.id} className="bg-[var(--ink)] px-5 py-4">
                    <div className="mb-1.5 flex items-center gap-3">
                      <span className={`sb-mono text-[11px] uppercase tracking-[0.14em] ${f.is_studio_reply ? "text-yellow" : "text-[var(--dim)]"}`}>
                        {f.is_studio_reply ? "Studio Brutaal" : "Klant"}
                      </span>
                      {f.status === "resolved" && <Pill label="Verwerkt" variant="ok" />}
                    </div>
                    <p className="text-[var(--paper)]">{f.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ================= 7. FILES / DELIVERABLES ================= */}
      <div className="sb-wrap" id="files">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/07" : "/06"} title="Deliverables" />
          {deliverables.length ? <DeliverablesGrid deliverables={deliverables} internalId={project.internal_id} /> : (
            <EmptyState title="Deliverables">Finale bestanden verschijnen hier zodra ze klaar zijn.</EmptyState>
          )}
        </section>
      </div>

      {/* ================= 8. DOCUMENTS ================= */}
      <div className="sb-wrap" id="docs">
        <section className="border-b border-[var(--line)] py-14 sm:py-20">
          <SectionHeader index={hasActionRequired ? "/08" : "/07"} title="Documents" />
          {documents.length ? <DocumentsList documents={documents} /> : (
            <EmptyState title="Documenten">Offertes, treatments en planningen verschijnen hier.</EmptyState>
          )}
        </section>
      </div>

      {/* ================= ACTIVITY (compact, subtle) ================= */}
      {activity.length > 0 && (
        <div className="sb-wrap">
          <section className="border-b border-[var(--line)] py-12">
            <Label className="mb-5 block">Recente activiteit</Label>
            <ActivityFeed activity={activity} />
          </section>
        </div>
      )}

      {/* ================= 9. CONTACT ================= */}
      <div className="sb-wrap" id="contact">
        <section className="py-14 sm:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <Label className="mb-4 block">Project contact</Label>
              <h2 className="sb-display text-[clamp(38px,8vw,84px)]">
                Vragen?
                <br />
                <span className="text-yellow">Bel Lars.</span>
              </h2>
              <p className="mt-5 max-w-[40ch] text-[17px] text-[var(--dim)]">
                Geen ticketsysteem, geen wachtrij. Je hebt één vast aanspreekpunt die het hele project kent.
              </p>
            </div>
            {manager && (
              <div className="flex flex-col gap-1.5 border border-[var(--line)] p-6 sm:p-8">
                <Avatar initials={manager.avatar_initials ?? "LK"} className="mb-3.5 h-14 w-14 text-xl" />
                <div className="sb-display text-2xl">{manager.full_name}</div>
                <div className="sb-mono mb-3.5 text-xs uppercase tracking-[0.14em] text-[var(--dim)]">
                  Projectmanager — Studio Brutaal
                </div>
                {manager.email && (
                  <div className="flex items-center gap-2.5 text-[16px]">
                    <Label className="min-w-[64px]">Mail</Label>
                    <a className="hover:text-yellow" href={`mailto:${manager.email}`}>{manager.email}</a>
                  </div>
                )}
                {manager.phone && (
                  <div className="flex items-center gap-2.5 text-[16px]">
                    <Label className="min-w-[64px]">Tel</Label>
                    <a className="hover:text-yellow" href={`tel:${manager.phone.replace(/\s/g, "")}`}>{manager.phone}</a>
                  </div>
                )}
                {manager.email && (
                  <div className="mt-5">
                    <a className="sb-btn sb-btn--block" href={`mailto:${manager.email}`}>Stuur een bericht →</a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <footer className="sb-wrap pb-16 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-6">
          <span className="font-display text-[13px] font-black uppercase tracking-tight">Studio Brutaal</span>
          <span className="sb-mono text-[11px] uppercase tracking-[0.1em] text-[var(--faint)]">
            Lef loont — Strategie · Concept · Campagne · Film
          </span>
        </div>
      </footer>
    </>
  );
}

/* ---------------- server subcomponents ---------------- */

function MetaCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-[var(--ink)] p-4 sm:p-5">
      <div className="sb-label mb-1.5">{label}</div>
      <div className="text-[16px] font-medium">{children}</div>
    </div>
  );
}

function Stepper({ phases }: { phases: ProjectPhase[] }) {
  return (
    <div className="grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
      {phases.map((p, i) => {
        const meta = PHASE[p.status];
        const isCurrent = p.status === "current";
        return (
          <div
            key={p.id}
            className={`relative flex min-h-[118px] flex-col gap-2.5 p-4 pb-5 pt-5 ${isCurrent ? "bg-[var(--ink-2)]" : "bg-[var(--ink)]"}`}
          >
            <span className={`absolute left-0 top-0 h-[3px] w-full ${p.status === "completed" ? "bg-[var(--line-2)]" : isCurrent ? "bg-yellow" : "bg-transparent"}`} />
            <div className={`sb-mono text-xs tracking-wide ${isCurrent ? "text-yellow" : p.status === "completed" ? "text-[var(--dim)]" : "text-[var(--faint)]"}`}>
              {String(i + 1).padStart(2, "0")}
            </div>
            <div className={`font-display text-sm font-bold uppercase leading-tight tracking-tight ${p.status === "upcoming" ? "text-[var(--faint)]" : "text-[var(--paper)]"}`}>
              {p.name}
            </div>
            <div className={`sb-mono mt-auto text-[10px] uppercase tracking-[0.16em] ${isCurrent ? "text-yellow" : p.status === "completed" ? "text-[var(--dim)]" : "text-[var(--faint)]"}`}>
              {meta.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Timeline({ milestones }: { milestones: Milestone[] }) {
  return (
    <div className="flex flex-col">
      {milestones.map((m, i) => {
        const meta = MILESTONE[m.status];
        const isCurrent = m.status === "current";
        return (
          <div
            key={m.id}
            className={`grid grid-cols-1 gap-x-8 gap-y-1.5 py-5 sm:grid-cols-[120px_1fr] ${i > 0 ? "border-t border-[var(--line)]" : ""}`}
          >
            <div className={`sb-mono pt-0.5 text-sm tracking-wide ${isCurrent ? "text-yellow" : "text-[var(--dim)]"}`}>
              {formatDateShort(m.milestone_date)}
            </div>
            <div className="flex items-start gap-4">
              <span
                className={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                  m.status === "completed" ? "border-[var(--dim)] bg-[var(--dim)]"
                  : isCurrent ? "border-yellow bg-yellow shadow-[0_0_0_4px_var(--yellow-w)]"
                  : "border-[var(--line-2)] bg-[var(--ink)]"
                }`}
              />
              <div>
                <h3 className={`font-display text-[clamp(17px,2.2vw,22px)] font-bold uppercase leading-tight tracking-tight ${m.status === "upcoming" ? "text-[var(--faint)]" : ""}`}>
                  {m.title}
                </h3>
                <span className={`sb-mono mt-1.5 inline-block text-[10px] uppercase tracking-[0.16em] ${isCurrent ? "text-yellow" : m.status === "completed" ? "text-[var(--dim)]" : "text-[var(--faint)]"}`}>
                  {meta.label}
                </span>
                {m.description && <p className="mt-1.5 max-w-prose text-sm text-[var(--dim)]">{m.description}</p>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DeliverablesGrid({ deliverables, internalId }: { deliverables: Deliverable[]; internalId: string | null }) {
  return (
    <div className="grid grid-cols-1 gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
      {deliverables.map((d) => {
        const meta = DELIVERABLE[d.status];
        const isFinal = d.status === "final";
        return (
          <div key={d.id} className="flex min-h-[220px] flex-col gap-3.5 bg-[var(--ink)] p-5">
            <div className="sb-frame relative min-h-[96px] flex-1">
              <div className="grain" />
              <span className="sb-mono absolute bottom-2 left-2.5 text-[10px] tracking-[0.12em] text-[var(--dim)]">{d.aspect_ratio}</span>
            </div>
            <div className="font-display text-base font-bold uppercase leading-tight tracking-tight">{d.name}</div>
            <div className="flex items-center justify-between gap-2">
              <Pill label={meta.label} variant={meta.variant} />
              {isFinal ? (
                <ViewerButton
                  label="Download"
                  kicker={`Deliverable — ${d.aspect_ratio}`}
                  title={d.name}
                  frameLabels={[d.name.toUpperCase(), d.aspect_ratio ?? "", "FINAL", internalId ?? ""]}
                >
                  <p className="text-[var(--paper)]">{d.name} — {d.format}</p>
                  <p className="mt-3 text-sm text-[var(--faint)]">
                    In deze MVP wordt de download voorbereid zodra het bestand via Supabase Storage is gekoppeld.
                  </p>
                </ViewerButton>
              ) : (
                <span className="sb-mono text-sm text-[var(--faint)]">↗</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DocumentsList({ documents }: { documents: DocumentItem[] }) {
  return (
    <div className="border border-[var(--line)]">
      {documents.map((d, i) => {
        const meta = DOCUMENT[d.status];
        return (
          <div key={d.id} className={`grid grid-cols-[26px_1fr_auto] items-center gap-4 px-5 py-4 sm:px-6 ${i > 0 ? "border-t border-[var(--line)]" : ""}`}>
            <span className="sb-mono text-[13px] text-[var(--faint)]">▦</span>
            <div className="font-display text-base font-semibold uppercase tracking-tight">{d.name}</div>
            <Pill label={meta.label} variant={meta.variant} />
          </div>
        );
      })}
    </div>
  );
}

function ActivityFeed({ activity }: { activity: Activity[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {activity.map((a) => (
        <div key={a.id} className="flex items-baseline gap-4">
          <span className="sb-mono w-20 shrink-0 text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">
            {relativeDay(a.created_at)}
          </span>
          <span className="text-sm text-[var(--dim)]">{a.message}</span>
        </div>
      ))}
    </div>
  );
}

function ViewerFrameStatic({ internalId, title }: { internalId: string | null; title: string }) {
  return (
    <div className="sb-frame" style={{ aspectRatio: "4/5" }}>
      <div className="bars" /><div className="grain" />
      <span className="tc" style={{ top: 12, left: 14 }}>MOODBOARD</span>
      <span className="tc" style={{ top: 12, right: 14, color: "var(--yellow)" }}>● REC</span>
      <span className="tc" style={{ bottom: 12, left: 14 }}>{title.toUpperCase().slice(0, 20)}</span>
      <span className="tc" style={{ bottom: 12, right: 14 }}>{internalId}</span>
    </div>
  );
}
