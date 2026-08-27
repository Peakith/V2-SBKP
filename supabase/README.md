# Supabase — database & seed

## Migraties (op volgorde uitvoeren)

| Bestand              | Inhoud                                            |
| -------------------- | ------------------------------------------------- |
| `0001_schema.sql`    | Tabellen, enums, relaties, audit-triggers, auto-profile op signup |
| `0002_rls.sql`       | Row Level Security: helpers + policies per tabel   |
| `0003_storage.sql`   | Private bucket `project-files` + storage policies  |

Draai ze in de Supabase **SQL Editor** in deze volgorde, of via de CLI met
`supabase db push`.

## Seed

```bash
node seed/seed.mjs
```

Vereist `NEXT_PUBLIC_SUPABASE_URL` en `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`
(of in de shell). Maakt demo-users, klanten en projecten aan. Herhaalbaar.

## Datamodel in het kort

- `profiles` — 1:1 met `auth.users`, met `role` (`admin` | `client`).
- `organizations` — de klanten (bedrijven); `organization_members` = contacten.
- `projects` — kern; `project_members` bepaalt wie het project mag zien.
- Project-scoped kindtabellen dragen een gedenormaliseerde `project_id`, zodat
  RLS één simpele membership-check is (`can_access_project`).
- `project_phases`, `milestones`, `actions`, `approvals`, `creative_items`,
  `documents`, `deliverables`, `asset_versions`, `feedback`, `activity`,
  `notifications`.

## Toegangsmodel

- **Admin** (`is_admin`): lezen én schrijven op alles.
- **Client**: leest alleen data van projecten waar die lid van is; mag
  goedkeuren/feedback geven op die projecten. Alles anders is geblokkeerd.
- **Anoniem**: geen toegang tot enige projectdata.
