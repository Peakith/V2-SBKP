/** Compact form primitives for the admin. Server-safe (no client JS). */

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="sb-label">{label}</span>
      {children}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`sb-input ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`sb-textarea ${props.className ?? ""}`} />;
}

export function Select({
  children, ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`sb-select ${props.className ?? ""}`}>
      {children}
    </select>
  );
}

/** A titled panel used across the admin project screen. */
export function Panel({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border border-[var(--line)] p-5 sm:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-base font-bold uppercase tracking-tight">{title}</h3>
        {hint && <span className="sb-mono text-[10px] uppercase tracking-[0.14em] text-[var(--faint)]">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
