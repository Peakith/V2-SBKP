# Studio Brutaal — Project Hub

Prototype (V1) van een premium klantportaal voor filmagency **Studio Brutaal**.
Eén fictief demoproject: *Jeugdbrandweer Campagne 2026* voor Veiligheidsregio
Midden- en West-Brabant.

> "Wij maken films voor merken die niet te negeren zijn." — *Lef loont.*

## Openen

Het is één self-contained bestand. Open gewoon:

```
index.html
```

Dubbelklik het bestand of open het in een browser — geen build, geen server,
geen dependencies. In Claude opent het direct als preview/artifact.

## Wat zit erin

Één uitzonderlijk goede projectpagina die de klant in één oogopslag laat zien:

1. **Waar staan we?** — hero + 6-fase productie-stepper (Strategie → Delivery)
2. **Wat gebeurt er nu?** — *Next up* (draaidag) + verticale project-timeline
3. **Wat moeten wij doen?** — *Action required* (casting goedkeuren) in accentgeel
4. **Wat hierna?** — Creative / treatment, First cut + feedback, Deliverables, Documents

### Interacties (frontend-states, geen backend)
- Scroll-spy navigatie tussen secties
- Treatment / moodboard openen (modal)
- First cut bekijken + feedback typen en versturen → lokale bevestiging
- Casting bekijken, feedback geven én goedkeuren
- Deliverables & documenten openen (mock download)

## Techniek

- Puur HTML + CSS + vanilla JS in `index.html`. Geen framework, geen dependencies.
- Alle klant-/projectdata staat als één `PROJECT` object in het script — later
  eenvoudig te vervangen door echte data of een API.

## Visuele identiteit

- Achtergrond bijna-zwart, gebroken-witte tekst, accent `#DFDC00`
- Typografie: Archivo Expanded (display) · Archivo (body) · Space Mono (labels/data)
- Editorial / cinematic, veel witruimte, sterk grid — geen SaaS-esthetiek

## Bewust NIET in V1

Geen database, auth, login, CMS, API-koppelingen, Moneybird, e-mail of
Vercel-config. Uitsluitend lokale mockdata om UX en vormgeving te testen.
