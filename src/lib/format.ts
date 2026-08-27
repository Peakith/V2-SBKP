/** Small display helpers. Dutch locale throughout. */

const MONTHS = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december",
];

/** "2026-09-04" → "4 september 2026" */
export function formatDateLong(d: string | null | undefined): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "—";
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
}

/** "2026-09-04" → "4 sep" */
export function formatDateShort(d: string | null | undefined): string {
  if (!d) return "—";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "—";
  return `${dt.getDate()} ${MONTHS[dt.getMonth()].slice(0, 3)}`;
}

/** Relative bucket label for the activity feed. */
export function relativeDay(d: string): string {
  const dt = new Date(d);
  const now = new Date();
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const diff = Math.round(
    (startOfDay(now).getTime() - startOfDay(dt).getTime()) / 86_400_000
  );
  if (diff <= 0) return "Vandaag";
  if (diff === 1) return "Gisteren";
  return formatDateShort(d);
}

export function initials(name: string | null | undefined): string {
  if (!name) return "··";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
