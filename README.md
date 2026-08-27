# Studio Brutaal — Project Hub

Een premium **client portal** waarmee Studio Brutaal filmproducties met echte
klanten kan begeleiden. Twee kanten:

- **Client Portal** — de klant ziet in één oogopslag: waar staat mijn project,
  wat gebeurt er nu, moet ik iets doen, en wat komt hierna.
- **Studio Brutaal Admin** — één omgeving om klanten en projecten te beheren,
  zonder informatie dubbel in te voeren.

> "Wij maken films voor merken die niet te negeren zijn." — _Lef loont._

Dit is de MVP: een serieus product dat naar productie kan, gebouwd bovenop de
visuele richting van het V1-prototype (bewaard in [`prototype/`](./prototype)).

---

## Stack

| Laag        | Keuze                                        |
| ----------- | -------------------------------------------- |
| Framework   | Next.js 14 (App Router) + TypeScript         |
| Styling     | Tailwind CSS + design tokens van het merk    |
| Data / auth | Supabase (Postgres, Auth, Storage, RLS)      |
| Hosting     | Vercel-ready                                  |

Geen data of secrets in de frontend: alle toegang loopt via Supabase Row Level
Security, bestanden via een private Storage-bucket met signed URLs.

---

## Snel starten

Volledige stap-voor-stap staat in **[SETUP.md](./SETUP.md)**. Kort:

```bash
# 1. Dependencies
npm install

# 2. Supabase project aanmaken → migraties draaien (supabase/migrations/*)
#    daarna .env.local vullen (zie .env.example)
cp .env.example .env.local   # en invullen

# 3. Demo data laden
node supabase/seed/seed.mjs

# 4. Draaien
npm run dev                  # http://localhost:3000
```

### Demo logins

Na het seeden (password óf magic link werkt):

| Rol    | E-mail                  | Wachtwoord          |
| ------ | ----------------------- | ------------------- |
| Admin  | `lars@studiobrutaal.nl` | `studiobrutaal2026` |
| Klant  | `teun@vrmwb.nl`         | `welkom2026`        |
| Klant  | `mila@noorderlicht.nl`  | `welkom2026`        |

---

## Projectstructuur

```
src/
  app/
    login/                 magic-link + wachtwoord login
    auth/                  callback + signout
    portal/                CLIENT PORTAL
      page.tsx             multi-project landing (Actief / Archief)
      [projectId]/         volledige projectpagina + client-acties
    admin/                 STUDIO BRUTAAL ADMIN
      page.tsx             projecten-dashboard
      clients/new/         klant aanmaken
      projects/new/        project aanmaken (met template)
      projects/[id]/       project beheren (alle quick actions)
      actions.ts           admin server actions (met admin-guard)
  components/              gedeelde UI (design system)
  lib/
    supabase/              server / browser / admin / middleware clients
    queries.ts             data-loading (RLS-scoped)
    types.ts               DB types
    status.ts              enum → NL labels + pill-varianten
    templates.ts           projecttemplates (fases)
supabase/
  migrations/              0001 schema · 0002 RLS · 0003 storage
  seed/seed.mjs            demo data
prototype/index.html       het originele V1-prototype (referentie)
```

## Beveiliging in het kort

- Niet-ingelogde gebruikers zien **niets** — middleware + RLS.
- Een klant ziet uitsluitend projecten waaraan die gekoppeld is (`project_members`).
- Admin-routes zijn afgeschermd voor clients (middleware + `requireAdmin`).
- De service-role key wordt **alleen** server-side gebruikt, nooit in de client.
- Bestanden staan in een private bucket; toegang per project via RLS.

Zie [SETUP.md](./SETUP.md) voor deploy naar Vercel.
