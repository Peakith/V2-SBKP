import Link from "next/link";
import type { PillVariant } from "@/lib/status";

/* ---------------- Status pill ---------------- */
export function Pill({
  label,
  variant = "default",
  className = "",
}: {
  label: string;
  variant?: PillVariant;
  className?: string;
}) {
  const v =
    variant === "yellow" ? "sb-pill--yellow"
    : variant === "ok" ? "sb-pill--ok"
    : variant === "faint" ? "sb-pill--faint"
    : "";
  return (
    <span className={`sb-pill ${v} ${className}`}>
      {variant !== "yellow" && <span className="dot" />}
      {label}
    </span>
  );
}

/* ---------------- Section header ---------------- */
export function SectionHeader({
  index,
  title,
  action,
}: {
  index?: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex items-baseline gap-4 sm:mb-11">
      {index && <span className="sb-mono pt-1.5 text-xs tracking-wide text-[var(--faint)]">{index}</span>}
      <h2 className="sb-display m-0 text-[clamp(26px,4.4vw,52px)] leading-[0.94]">{title}</h2>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

/* ---------------- Label ---------------- */
export function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`sb-label ${className}`}>{children}</div>;
}

/* ---------------- Buttons ---------------- */
type BtnProps = {
  children: React.ReactNode;
  solid?: boolean;
  block?: boolean;
  sm?: boolean;
  className?: string;
};

export function LinkButton({
  href, children, solid, block, sm, className = "", ...rest
}: BtnProps & { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <Link
      href={href}
      className={`sb-btn ${solid ? "sb-btn--solid" : ""} ${block ? "sb-btn--block" : ""} ${sm ? "sb-btn--sm" : ""} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}

export function Button({
  children, solid, block, sm, className = "", ...rest
}: BtnProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`sb-btn ${solid ? "sb-btn--solid" : ""} ${block ? "sb-btn--block" : ""} ${sm ? "sb-btn--sm" : ""} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------------- Cinematic frame ---------------- */
export function CinematicFrame({
  ratio = "16/9",
  labels = [],
  centerLabel,
  showPlay = true,
  className = "",
}: {
  ratio?: string;
  labels?: string[]; // [tl, tr, bl, br]
  centerLabel?: string;
  showPlay?: boolean;
  className?: string;
}) {
  const [tl, tr, bl, br] = labels;
  return (
    <div className={`sb-frame ${className}`} style={{ aspectRatio: ratio }}>
      <div className="bars" />
      <div className="grain" />
      <span className="corner" style={{ top: 10, left: 10, borderRight: 0, borderBottom: 0 }} />
      <span className="corner" style={{ top: 10, right: 10, borderLeft: 0, borderBottom: 0 }} />
      <span className="corner" style={{ bottom: 10, left: 10, borderRight: 0, borderTop: 0 }} />
      <span className="corner" style={{ bottom: 10, right: 10, borderLeft: 0, borderTop: 0 }} />
      {tl && <span className="tc" style={{ top: 12, left: 14 }}>{tl}</span>}
      {tr && <span className="tc" style={{ top: 12, right: 14, color: "var(--yellow)" }}>{tr}</span>}
      {bl && <span className="tc" style={{ bottom: 12, left: 14 }}>{bl}</span>}
      {br && <span className="tc" style={{ bottom: 12, right: 14 }}>{br}</span>}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center">
        {showPlay && (
          <span className="mb-1 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--line-2)]">
            <svg width="20" height="20" viewBox="0 0 20 20" style={{ marginLeft: 3 }}>
              <path d="M5 3l12 7-12 7z" fill="var(--paper)" />
            </svg>
          </span>
        )}
        {centerLabel && (
          <span className="sb-mono text-[11px] uppercase tracking-[0.2em] text-[var(--faint)]">{centerLabel}</span>
        )}
      </div>
    </div>
  );
}

/* ---------------- Avatar ---------------- */
export function Avatar({ initials, className = "" }: { initials: string; className?: string }) {
  return (
    <span
      className={`flex items-center justify-center border border-[var(--line-2)] bg-[var(--ink-2)] font-display font-extrabold text-yellow ${className}`}
    >
      {initials}
    </span>
  );
}

/* ---------------- Empty state ---------------- */
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border border-[var(--line)] px-6 py-12 text-center">
      <div className="sb-display mb-2 text-lg text-[var(--dim)]">{title}</div>
      {children && <p className="mx-auto max-w-sm text-sm text-[var(--faint)]">{children}</p>}
    </div>
  );
}
