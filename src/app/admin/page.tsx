import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Label, Pill, LinkButton, EmptyState } from "@/components/ui";
import { PROJECT_TYPE_LABEL } from "@/lib/status";
import { formatDateShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase
    .from("projects")
    .select(`
      id, name, status, project_type, expected_delivery,
      organization:organizations(name),
      current_phase:project_phases!projects_current_phase_fk(name),
      actions(title, status, deadline),
      approvals(title, status)
    `)
    .order("created_at", { ascending: false });

  const projects = (data ?? []).map((p: any) => {
    const openAction = (p.actions ?? []).find((a: any) =>
      ["open", "waiting_client", "changes_requested"].includes(a.status));
    const pendingApproval = (p.approvals ?? []).find((a: any) => a.status === "pending");
    return {
      ...p,
      nextAction: openAction?.title ?? (pendingApproval ? `Goedkeuring: ${pendingApproval.title}` : null),
      deadline: openAction?.deadline ?? null,
    };
  });

  const active = projects.filter((p) => p.status === "active" || p.status === "on_hold");
  const archived = projects.filter((p) => p.status === "archived" || p.status === "completed");

  return (
    <main className="sb-wrap py-10 sm:py-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Label>Studio Brutaal — Admin</Label>
          <h1 className="sb-display mt-2 text-[clamp(32px,6vw,64px)]">Projecten</h1>
        </div>
        <div className="flex gap-3">
          <LinkButton href="/admin/clients/new">+ Nieuwe klant</LinkButton>
          <LinkButton href="/admin/projects/new" solid>+ Nieuw project</LinkButton>
        </div>
      </div>

      {active.length === 0 && archived.length === 0 ? (
        <EmptyState title="Nog geen projecten">
          Maak je eerste klant en project aan om te beginnen.
        </EmptyState>
      ) : (
        <ProjectTable rows={active} />
      )}

      {archived.length > 0 && (
        <>
          <h2 className="sb-display mb-4 mt-14 text-xl text-[var(--dim)]">Archief</h2>
          <ProjectTable rows={archived} muted />
        </>
      )}
    </main>
  );
}

function ProjectTable({ rows, muted }: { rows: any[]; muted?: boolean }) {
  return (
    <div className="border border-[var(--line)]">
      {/* header */}
      <div className="hidden grid-cols-[1.4fr_1fr_0.8fr_1.2fr_auto] gap-4 border-b border-[var(--line)] px-5 py-3 sm:grid">
        {["Project", "Klant", "Fase", "Volgende actie", ""].map((h) => (
          <span key={h} className="sb-label">{h}</span>
        ))}
      </div>
      {rows.map((p) => (
        <Link
          key={p.id}
          href={`/admin/projects/${p.id}`}
          className="grid grid-cols-1 gap-2 border-t border-[var(--line)] px-5 py-4 transition-colors first:border-t-0 hover:bg-[var(--ink-2)] sm:grid-cols-[1.4fr_1fr_0.8fr_1.2fr_auto] sm:items-center sm:gap-4 sm:first:border-t-0"
        >
          <div className={`font-display text-lg font-bold uppercase tracking-tight ${muted ? "text-[var(--dim)]" : ""}`}>
            {p.name}
            <span className="sb-mono ml-2 hidden text-[10px] font-normal tracking-[0.12em] text-[var(--faint)] sm:inline">
              {PROJECT_TYPE_LABEL[p.project_type as keyof typeof PROJECT_TYPE_LABEL]}
            </span>
          </div>
          <div className="text-sm text-[var(--dim)]">{p.organization?.name}</div>
          <div className="sb-mono text-[11px] uppercase tracking-[0.12em] text-[var(--dim)]">{p.current_phase?.name ?? "—"}</div>
          <div className="flex items-center gap-2">
            {p.nextAction ? (
              <>
                <span className="text-sm">{p.nextAction}</span>
                {p.deadline && <Pill label={formatDateShort(p.deadline)} variant="yellow" />}
              </>
            ) : (
              <span className="sb-mono text-[11px] uppercase tracking-[0.12em] text-[var(--faint)]">—</span>
            )}
          </div>
          <span className="sb-mono hidden text-sm text-[var(--faint)] sm:inline">→</span>
        </Link>
      ))}
    </div>
  );
}
