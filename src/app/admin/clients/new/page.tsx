import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/app/admin/actions";
import { Field, Input, Panel } from "@/components/admin-ui";
import { Label } from "@/components/ui";

export default async function NewClientPage() {
  await requireAdmin();
  return (
    <main className="sb-wrap max-w-2xl py-10 sm:py-14">
      <Link href="/admin" className="sb-mono text-[11px] uppercase tracking-[0.14em] text-[var(--faint)] hover:text-yellow">← Projecten</Link>
      <Label className="mt-6">Nieuwe klant</Label>
      <h1 className="sb-display mt-2 mb-8 text-[clamp(30px,5vw,52px)]">Klant aanmaken</h1>

      <form action={createClient} className="flex flex-col gap-6">
        <Panel title="Bedrijf">
          <div className="flex flex-col gap-4">
            <Field label="Bedrijfsnaam *"><Input name="name" required placeholder="Veiligheidsregio Midden- en West-Brabant" /></Field>
            <Field label="Telefoon"><Input name="phone" placeholder="+31 76 529 5000" /></Field>
          </div>
        </Panel>

        <Panel title="Primaire contactpersoon" hint="krijgt toegang tot de portal">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Naam"><Input name="contact_name" placeholder="Teun de Wit" /></Field>
            <Field label="E-mail"><Input name="email" type="email" placeholder="teun@bedrijf.nl" /></Field>
          </div>
          <p className="mt-3 text-sm text-[var(--faint)]">
            Als je naam én e-mail invult, wordt er een client-account aangemaakt. Die persoon logt in via een
            magic link — geen wachtwoord nodig.
          </p>
        </Panel>

        <div className="flex gap-3">
          <button className="sb-btn sb-btn--solid" type="submit">Klant aanmaken →</button>
          <Link href="/admin" className="sb-btn">Annuleren</Link>
        </div>
      </form>
    </main>
  );
}
