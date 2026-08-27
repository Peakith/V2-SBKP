import { redirect } from "next/navigation";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { getVisibleProjects } from "@/lib/queries";
import { TopBar } from "@/components/TopBar";
import { Pill, Label, EmptyState } from "@/components/ui";
import { PROJECT } from "@/lib/status";

export default async function PortalLanding() {
  const profile = await requireProfile();
  const projects = await getVisibleProjects();

  const active = projects.filter((p) => p.status === "active" || p.status === "on_hold");
  const archived = projects.filter((p) => p.status === "archived" || p.status === "completed");

  // Single active project → go straight in.
  if (active.length === 1 && archived.length === 0) {
    redirect(`/portal/${active[0].id}`);
  }

  const firstName = (profile.full_name ?? "").split(" ")[0] || "welkom";

  return (
    <>
      <TopBar userName={profile.full_name} tag="Client Portal" homeHref="/portal" />
      <main className="sb-wrap py-12 sm:py-20">
        <Label>Welkom terug</Label>
        <h1 className="sb-display mt-3 text-[clamp(40px,9vw,96px)]">{firstName}.</h1>

        <section className="mt-14">
          <div className="mb-6 flex items-baseline gap-3">
            <h2 className="sb-display text-2xl">Actieve projecten</h2>
            <span className="sb-mono text-xs text-[var(--faint)]">{active.length}</span>
          </div>

          {active.length === 0 ? (
            <EmptyState title="Nog geen actieve projecten">
              Zodra Studio Brutaal een project voor je klaarzet, verschijnt het hier.
            </EmptyState>
          ) : (
            <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
              {active.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </section>

        {archived.length > 0 && (
          <section className="mt-14">
            <div className="mb-6 flex items-baseline gap-3">
              <h2 className="sb-display text-2xl text-[var(--dim)]">Archief</h2>
              <span className="sb-mono text-xs text-[var(--faint)]">{archived.length}</span>
            </div>
            <div className="grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
              {archived.map((p) => (
                <ProjectCard key={p.id} p={p} muted />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function ProjectCard({ p, muted }: { p: any; muted?: boolean }) {
  return (
    <Link
      href={`/portal/${p.id}`}
      className="group flex flex-col gap-4 bg-[var(--ink)] p-6 transition-colors hover:bg-[var(--ink-2)] sm:p-8"
    >
      <div className="flex items-start justify-between gap-3">
        <Label>{p.organization?.name}</Label>
        {p.open_action_count > 0 ? (
          <Pill label={`${p.open_action_count} actie${p.open_action_count > 1 ? "s" : ""}`} variant="yellow" />
        ) : (
          <Pill label={PROJECT[p.status as keyof typeof PROJECT].label} variant={PROJECT[p.status as keyof typeof PROJECT].variant} />
        )}
      </div>
      <div className={`sb-display text-[clamp(22px,3vw,30px)] ${muted ? "text-[var(--dim)]" : ""}`}>
        {p.name}
      </div>
      <div className="mt-auto flex items-center justify-between">
        <span className="sb-mono text-[11px] uppercase tracking-[0.14em] text-[var(--faint)]">
          {p.current_phase?.name ?? "—"}
        </span>
        <span className="sb-mono text-sm text-[var(--faint)] transition-colors group-hover:text-yellow">→</span>
      </div>
    </Link>
  );
}
