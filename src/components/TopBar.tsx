import Link from "next/link";

/** Fixed top bar. `center` slot is used by the project page for section nav. */
export function TopBar({
  userName,
  tag,
  homeHref = "/",
  center,
}: {
  userName?: string | null;
  tag?: string;
  homeHref?: string;
  center?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-50 h-16 border-b border-[var(--line)] bg-[rgba(10,10,8,0.82)] backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-content items-center gap-4 px-5 sm:px-8 lg:px-14">
        <Link href={homeHref} className="flex shrink-0 items-center gap-2.5">
          <span className="h-2.5 w-2.5 bg-yellow" />
          <span className="font-display text-[15px] font-black uppercase tracking-tight">Studio Brutaal</span>
        </Link>

        {center && <div className="min-w-0 flex-1">{center}</div>}

        <div className={`flex items-center gap-3 ${center ? "" : "ml-auto"}`}>
          {tag && (
            <span className="sb-mono hidden border border-[var(--line)] px-2.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--faint)] sm:inline">
              {tag}
            </span>
          )}
          {userName && (
            <span className="sb-mono hidden text-[11px] uppercase tracking-[0.12em] text-[var(--dim)] md:inline">
              {userName}
            </span>
          )}
          <form action="/auth/signout" method="post">
            <button className="sb-mono text-[11px] uppercase tracking-[0.14em] text-[var(--dim)] transition-colors hover:text-yellow">
              Uitloggen
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
