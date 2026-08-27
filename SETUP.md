# Setup — Studio Brutaal Project Hub

Van leeg Supabase-project naar een draaiende MVP in ~15 minuten.

---

## 1. Supabase project

1. Maak een gratis project op [supabase.com](https://supabase.com).
2. Noteer uit **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**geheim**, alleen server)

## 2. Database migraties

Open **SQL Editor** in Supabase en voer de bestanden in `supabase/migrations/`
**op volgorde** uit (elk in een nieuwe query):

1. `0001_schema.sql` — tabellen, enums, relaties, triggers
2. `0002_rls.sql` — Row Level Security policies
3. `0003_storage.sql` — private bestandsbucket + policies

> Werk je liever met de Supabase CLI? `supabase db push` pakt dezelfde map op.

## 3. Environment variables

```bash
cp .env.example .env.local
```

Vul `.env.local` met de waarden uit stap 1. `.env.local` staat in `.gitignore`
en mag nooit gecommit worden.

## 4. Auth-instellingen

In **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` (lokaal) of je Vercel-URL (productie).
- **Redirect URLs**: voeg `http://localhost:3000/auth/callback` toe
  (en je productie-variant `https://…/auth/callback`).

Magic links werken meteen met Supabase's ingebouwde mail (met rate limits). Voor
productie: koppel een eigen SMTP-provider onder **Authentication → Emails**.

## 5. Demo data

```bash
node supabase/seed/seed.mjs
```

Dit maakt de demo-gebruikers, twee klanten en drie projecten aan (waaronder de
volledig gevulde *Jeugdbrandweer Campagne 2026*). Het script is herhaalbaar: het
verwijdert de demo-users op e-mail en zet alles opnieuw klaar.

## 6. Draaien

```bash
npm install
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

Log in als **admin** (`lars@studiobrutaal.nl` / `studiobrutaal2026`) of als
**klant** (`teun@vrmwb.nl` / `welkom2026`). Beide accounts kunnen ook via magic
link inloggen.

---

## De volledige testflow (Definition of Done)

1. Log in als **admin** → dashboard met projecten.
2. **Nieuwe klant** aanmaken (met contactpersoon = automatisch client-login).
3. **Nieuw project** aanmaken → kies een template → fases worden gegenereerd.
4. Voeg **mijlpalen** toe, zet een **creative/treatment** klaar.
5. Vraag **goedkeuring** (approval) → de klant krijgt een notificatie.
6. Log in als **klant** → je ziet meteen **Actie nodig**.
7. Open het item, **keur goed** (of vraag wijziging).
8. Terug als **admin** → de goedkeuring is zichtbaar met wie/wanneer.
9. Voeg een **first cut** / deliverable toe, klant geeft **feedback**.
10. Admin markeert feedback als **verwerkt**.
11. Zet finale **deliverables** op *Final*, klant kan downloaden.
12. **Archiveer** het project → het verschijnt onder Archief.

---

## Deploy naar Vercel

1. Push de repo naar GitHub (al gedaan).
2. [vercel.com](https://vercel.com) → **Add New → Project** → kies deze repo.
3. Framework preset **Next.js** (auto-herkend). Build command / output: default.
4. Zet onder **Environment Variables** dezelfde vier keys als in `.env.local`,
   met `NEXT_PUBLIC_SITE_URL` op je Vercel-URL.
5. **Deploy.** Voeg daarna de Vercel-URL toe aan Supabase → Auth → Redirect URLs.

De service-role key blijft server-side (Vercel serverless functions); hij wordt
nooit naar de browser gestuurd.

---

## Bestandsuploads (Storage)

Het schema en de Storage-policies zijn klaar: een private bucket `project-files`
met paden `<<project_id>>/…`, waar alleen admins schrijven en klanten uitsluitend
bestanden van hún projecten kunnen lezen (via signed URLs). Het koppelen van een
echte upload-knop aan `asset_versions.storage_path` is de eerstvolgende stap na
deze MVP — de datalaag ligt er al voor.

## Handige commando's

```bash
npm run dev        # lokaal draaien
npm run build      # productie build (valideert types + lint)
npm run typecheck  # alleen TypeScript
node supabase/seed/seed.mjs   # demo data (opnieuw) laden
```
