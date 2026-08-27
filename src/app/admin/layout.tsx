import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-50 h-16 border-b border-[var(--line)] bg-[rgba(10,10,8,0.82)] backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-content items-center gap-5 px-5 sm:px-8 lg:px-14">
          <Link href="/admin" className="flex shrink-0 items-center gap-2.5">
            <span className="h-2.5 w-2.5 bg-yellow" />
            <span className="font-display text-[15px] font-black uppercase tracking-tight">Studio Brutaal</span>
          </Link>
          <span className="sb-mono hidden border border-[var(--line)] px-2.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-yellow sm:inline">
            Admin
          </span>
          <nav className="ml-auto flex items-center gap-1">
            <Link href="/admin" className="sb-mono px-2.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[var(--dim)] hover:text-[var(--paper)]">Projecten</Link>
            <Link href="/admin/clients/new" className="sb-mono px-2.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[var(--dim)] hover:text-[var(--paper)]">Nieuwe klant</Link>
            <Link href="/admin/projects/new" className="sb-mono px-2.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[var(--dim)] hover:text-[var(--paper)]">Nieuw project</Link>
            <span className="sb-mono ml-2 hidden text-[11px] uppercase tracking-[0.12em] text-[var(--dim)] md:inline">{profile.full_name}</span>
            <form action="/auth/signout" method="post">
              <button className="sb-mono ml-2 text-[11px] uppercase tracking-[0.14em] text-[var(--dim)] hover:text-yellow">Uitloggen</button>
            </form>
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
