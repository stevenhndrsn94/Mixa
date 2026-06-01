# Wedding Site — Build Spec & Claude Code Handoff

> Project: **Steven & Stephanie** wedding website.
> Stack: **Vite + React 18 + Supabase + Vercel**. Plain CSS (no Tailwind), `framer-motion`, `@dnd-kit`, `react-router-dom`.
> This document is the source of truth for an agentic (Claude Code) build. It describes what already exists and exactly what to build next.

---

## 0. How to use this document

You (Claude Code) are picking up a partially-built project. **Read Section 2 (current state) before writing anything** so you don't duplicate existing components. Sections 4 and 5 are the new work. Section 7 is the task checklist — work through it top to bottom, building and verifying each task before moving on. Run `npm run build` after each feature and fix any errors before continuing.

Design principle for this whole project: **build the experience, outsource the transactions.** The registry and open guest-photo uploads are deliberately link-outs to third parties (MyRegistry, Dearest/Wedibox), not features to build. Do not build payment handling, gift fulfillment, or a guest-upload pipeline.

---

## 1. Product overview

A trilingual (English / Spanish / Portuguese) wedding website with two surfaces:

- **Public site** (`/`) — what guests see. Single long-scroll page: hero + countdown, our story, schedule, travel, RSVP form, registry link-out, curated photo slideshow, footer. Language switcher in the nav.
- **Admin** (`/admin`) — what the couple sees. Password-gated (Supabase Auth). Dashboard with RSVP tracking, meal breakdown, CSV export, and a drag-and-drop seating chart.

Aesthetic: **elegant & classic.** Warm ivory background, bordeaux + gold accents, serif typography (Marcellus display, Cormorant Garamond body, Italianno script). Refined, not maximalist. Generous whitespace, subtle reveal-on-scroll animations.

**Wedding details to keep consistent across all copy:** civil ceremony was April 17, 2026 in Fort Lauderdale; the celebration / Catholic ceremony is June 27, 2026 in Madrid, Spain. Guests speak English, Spanish, and Portuguese.

---

## 2. Current state — WHAT ALREADY EXISTS

Everything below is already implemented and builds cleanly (`npm run build` passes). Do not rebuild these from scratch; extend them.

### File tree
```
wedding/
├── index.html                  # Google Fonts (Marcellus, Cormorant Garamond, Italianno)
├── package.json                # deps listed in Section 3
├── vite.config.js
├── vercel.json                 # SPA rewrite so /admin survives refresh
├── .env.example                # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├── .gitignore
├── README.md                   # setup + deploy instructions
├── supabase/
│   └── schema.sql              # rsvps, tables_config, seat_assignments + RLS
└── src/
    ├── main.jsx                # entry: BrowserRouter > LangProvider > App
    ├── App.jsx                 # routes: "/" -> Home, "/admin" -> Admin
    ├── styles/
    │   └── global.css          # design tokens (CSS vars), .btn, .container, etc.
    ├── i18n/
    │   ├── translations.js     # EN/ES/PT strings, nested object + LANGS array
    │   └── LangContext.jsx     # LangProvider + useLang() hook with t(path) fn
    ├── lib/
    │   └── supabase.js         # createClient from env vars
    ├── components/
    │   ├── Navbar.jsx          # fixed nav, scroll-solidify, lang switcher, mobile burger
    │   ├── Hero.jsx            # full-screen hero + live countdown to WEDDING_DATE
    │   ├── Reveal.jsx          # framer-motion whileInView wrapper
    │   ├── Story.jsx           # timeline of 3 milestones
    │   ├── Schedule.jsx        # 4 event cards
    │   ├── Travel.jsx          # 3 cards (flights, stay, getting around)
    │   ├── Rsvp.jsx            # form -> inserts into supabase `rsvps`
    │   ├── Registry.jsx        # link-out (REGISTRY_URL const)
    │   ├── Gallery.jsx         # slideshow from Storage `gallery` bucket + QR block
    │   └── Footer.jsx
    └── pages/
        ├── Home.jsx            # composes all public sections in order
        └── Admin.jsx           # auth gate + RSVP dashboard + seating chart
```

### Key conventions already established (FOLLOW THESE)

- **Styling**: Each component holds its own styles in an inline `<style>{`...`}</style>` block at the bottom of its JSX. Global tokens/utilities live in `src/styles/global.css`. There is **no CSS framework** — do not add Tailwind. Reuse the CSS variables (`--ivory`, `--bordeaux`, `--gold`, `--ink`, `--serif-display`, etc.) defined in `:root`.
- **i18n**: All guest-facing copy comes from `useLang()` → `t('some.dot.path')`. Strings live in `src/i18n/translations.js` as a nested object keyed by lang (`en`/`es`/`pt`). `t()` resolves a dot-path and falls back to the raw path if missing. **Never hardcode user-facing English in a component** — add a key to all three languages.
- **Supabase access**: import the shared client from `src/lib/supabase.js`. Guest-facing writes (RSVP insert) run as `anon`; everything in `/admin` runs as an authenticated Supabase Auth user.
- **Admin auth**: `Admin.jsx` already has `useSession()`, a `<Login>` component (email+password via `supabase.auth.signInWithPassword`), and a `<Dashboard>` gated behind it. New admin features go **inside `<Dashboard>` as new tabs** — the tab bar pattern is already there (`tab` state, `rsvps`/`seating` buttons).
- **Animation**: wrap sections in `<Reveal>` for the scroll-in effect. Hero uses direct `motion` calls.

### Existing DB schema (`supabase/schema.sql`)
- `rsvps` — id, created_at, name, email, attending (bool), party_size, meal, song, message, lang. Anon can INSERT; authenticated has full access.
- `tables_config` — id, name, capacity, position.
- `seat_assignments` — id, rsvp_id (fk), guest_label, table_id (fk), position.
- Storage: a public bucket named `gallery` for the curated slideshow.

### How the seating planner currently works
When an RSVP with `attending = true` and `party_size = N` loads in the admin, the dashboard lazily creates N `seat_assignments` rows (one chip per head, labeled `Name`, `Name (2)`, …). Chips start in an "Unassigned" pool and are dragged onto tables via `@dnd-kit`. Over-capacity tables turn red. Assignments persist to Supabase on drop.

---

## 3. Dependencies (already in package.json)
```json
"@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities",
"@supabase/supabase-js", "framer-motion",
"react", "react-dom", "react-router-dom"
```
Dev: `@vitejs/plugin-react`, `vite`.

**No new runtime dependency is required for the new features.** Parse CSV by hand (small, controlled input) rather than adding `papaparse`. If you strongly prefer a library, `papaparse` is acceptable, but hand-parsing is fine for comma/quote-escaped CSV and keeps the bundle lean.

---

## 4. NEW FEATURE A — CSV guest import with custom column mapping

### Goal
Steven uploads a CSV of his invite list **in whatever column format he already has** (column names and order are unknown ahead of time). The app must let him map *his* columns onto *our* fields, preview, then import. No fixed format.

### Why a mapping step (do not skip it)
We cannot assume header names. A rigid importer that expects `name,email,party_size` will break on a real spreadsheet that says `Guest Name, E-mail, # in party, Language`. The mapping UI is the whole point of this feature.

### New DB table — add to `supabase/schema.sql`
```sql
-- Master invite list (who we invited), distinct from rsvps (who responded).
create table if not exists public.guests (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,
  email       text,
  party_size  int default 1,
  group_name  text,        -- e.g. "Rodriguez family", "Steven's college friends"
  lang        text default 'en',
  side        text,        -- optional: "bride" | "groom" | "both"
  notes       text
);

alter table public.guests enable row level security;
create policy "authed full access guests"
  on public.guests for all to authenticated using (true) with check (true);
```
Our canonical importable fields: **name (required), email, party_size, group_name, lang, side, notes**.

### UX flow (new "Guests" tab in the admin Dashboard)
1. **Upload** — a file input accepting `.csv`. Also support paste-from-clipboard of CSV text as a nice-to-have. Read with the `FileReader` API client-side; nothing leaves the browser except the final insert.
2. **Parse & detect** — parse the CSV into `{ headers: string[], rows: string[][] }`. Handle quoted fields containing commas and escaped double-quotes (`""`). Assume first row is headers; if Steven says it isn't, let him toggle "first row is data" (then synthesize `Column 1..N` headers).
3. **Map columns** — render one dropdown per *canonical field*. Each dropdown lists the detected CSV headers plus "— ignore —". **Auto-guess** the mapping with a fuzzy match (case-insensitive, ignore spaces/punctuation): e.g. a header matching `/name/` → name, `/e-?mail/` → email, `/party|guests|seats|#/` → party_size, `/group|family|table/` → group_name, `/lang|idioma|língua/` → lang, `/side|bride|groom/` → side. Steven can override any guess. `name` must be mapped before import is allowed.
4. **Preview** — show the first ~10 mapped rows in a table using OUR field names, so he can confirm the mapping looks right. Show a total row count.
5. **Options before import**:
   - Default language for rows where `lang` is unmapped or blank (`en`/`es`/`pt`).
   - Default party_size when unmapped/blank (default `1`; coerce non-numeric to `1`).
   - "Append" vs "Replace existing list" (Replace = `delete from guests` first, behind a confirm).
   - Skip rows with a blank name automatically.
6. **Import** — batch-insert into `guests` (chunk inserts to ~500 rows to stay well within limits). Show progress and a final summary: `Imported X guests · Skipped Y blank rows`.
7. **Guest list view** — after import (and on tab load), show the current `guests` rows in a simple searchable table with inline delete and an "Add guest manually" button. Include a count and a "Download as CSV" export (reuse the CSV-stringify helper already used for RSVP export in `Admin.jsx`).

### Implementation notes
- Put parsing + mapping helpers in a new `src/lib/csv.js` (`parseCsv(text) -> {headers, rows}`, `toCsv(rows) -> string`, `guessMapping(headers) -> {field: headerIndex|null}`). Keep them pure and unit-testable.
- The mapping UI is a new component `src/components/admin/GuestImport.jsx`; the list view is `src/components/admin/GuestList.jsx`. Wire both into a new `Guests` tab in `Admin.jsx`'s `<Dashboard>`.
- All labels/buttons in the admin can stay English (admin is couple-only) — admin copy does NOT need translating. Only the public site is trilingual.
- **Optional tie-in** (do it if cheap): in the seating planner, allow seating imported `guests` (expand by `party_size`) in addition to seating from `rsvps`. Add a toggle "Seat by: RSVPs / Full invite list". Keep RSVP-based seating as the default and existing behavior.

### Acceptance criteria
- Uploading a CSV with arbitrary headers and column order results in correctly mapped guests after the user confirms mapping.
- Headers like `Guest Name`, `E-mail`, `# in party`, `Idioma` are auto-guessed to name/email/party_size/lang.
- Blank-name rows are skipped; non-numeric party sizes coerce to 1.
- Replace mode wipes and re-imports behind a confirm; Append adds.
- `npm run build` passes.

---

## 5. NEW FEATURE B — Full copy customization from the admin

### Goal
Steven wants to edit **almost every piece of public-facing copy himself**, in all three languages, expecting to iterate often. Editing must not require a code change or redeploy.

### Approach: DB-backed overrides merged over the file defaults
Keep `src/i18n/translations.js` as the **default copy** (and the canonical list of editable keys). Add a `site_content` table holding per-language overrides keyed by the same dot-paths. On load, the public site fetches overrides and deep-merges them over the file defaults. Editing copy in the admin writes to `site_content`. This gives instant updates, a safe fallback if a key is missing, and a clear list of what's editable.

### New DB table — add to `supabase/schema.sql`
```sql
create table if not exists public.site_content (
  id          uuid primary key default gen_random_uuid(),
  updated_at  timestamptz not null default now(),
  lang        text not null,    -- en | es | pt
  key         text not null,    -- dot path, e.g. "hero.kicker"
  value       text not null,
  unique (lang, key)
);

alter table public.site_content enable row level security;
-- Public site must READ overrides (anon):
create policy "anyone can read content"
  on public.site_content for select to anon using (true);
-- Couple edits copy (authenticated):
create policy "authed write content"
  on public.site_content for all to authenticated using (true) with check (true);
```

### Wire overrides into i18n (`LangContext.jsx`)
- On mount, `select lang, key, value from site_content`. Build `{ en: {…}, es: {…}, pt: {…} }` of overrides (expand dot-path keys into nested objects, or just resolve at lookup time — either is fine).
- Change the `t(path)` resolver to check overrides for the current lang first, then fall back to the `translations.js` default, then the raw path.
- Expose the loading state so the site can avoid a flash of default copy if desired (a brief skeleton/fade is fine; do not block the whole page for long).
- Provide a way to refresh overrides after an admin edit (e.g. re-fetch, or optimistic local update).

### Editable-keys registry
Create `src/i18n/editableKeys.js` exporting an ordered, grouped list describing every editable string, derived from the shape of `translations.js`. Each entry: `{ key: 'hero.kicker', group: 'Hero', label: 'Kicker line', multiline: false }`. Group headers: Hero, Countdown, Our Story, Schedule, Travel, RSVP, Registry, Photos, Footer. Mark long fields (`story.body`, `*Desc`, `*Body`, `registry.body`, `rsvp.thanks*`) as `multiline: true`. This registry drives the editor UI and documents exactly what copy is customizable. **Cover essentially all keys in `translations.js`** — Steven asked to customize "almost every copy."

### Admin "Content" tab — `src/components/admin/ContentEditor.jsx`
- New `Content` tab in `<Dashboard>`.
- A language sub-switcher (EN/ES/PT) at the top so he edits one language at a time.
- Render fields grouped by `group`, each showing its `label`, the current effective value (override if present, else default) as the input/textarea value, and a subtle "modified" indicator when an override exists.
- Inputs debounce-save to `site_content` (upsert on `(lang, key)`), OR provide an explicit "Save changes" button per group — pick debounced autosave with a small "saved ✓" toast; it matches the "I'll change stuff constantly" workflow.
- Per-field "Reset to default" = delete the override row for that `(lang, key)`.
- A "Copy EN → ES/PT" helper per field (or globally) is a nice-to-have to bootstrap translations; leave the values editable afterward.
- Live preview: a "View site" link that opens `/` in a new tab is sufficient; a true inline preview is optional.

### Things that should ALSO be editable as content (not just the existing strings)
Promote these currently-hardcoded constants into the content/config system so Steven controls them too:
- `REGISTRY_URL` in `Registry.jsx` (the MyRegistry/Zola link).
- The guest photo-share QR (image URL + the provider link) in `Gallery.jsx`.
- `WEDDING_DATE` in `Hero.jsx` (the countdown target) — expose as an editable setting (a single config row; can live in `site_content` with a reserved key like `config.weddingDate`, or a tiny `site_config` table — your call, document it).
- Hotel/venue specifics currently embedded in Travel/Schedule copy are already in `translations.js`, so they're covered by the content editor automatically.

### Acceptance criteria
- Editing any registered key in the Content tab updates the live public site (after refresh) in the chosen language, with defaults intact for untouched keys.
- "Reset to default" removes the override and the file default shows again.
- Missing/blank overrides never blank the site — defaults always backstop.
- Registry URL, countdown date, and photo QR are editable without code changes.
- `npm run build` passes.

---

## 6. Setup / deploy (unchanged, for reference)
1. `npm install`
2. Create a Supabase project; run the full `supabase/schema.sql` (now including `guests`, `site_content`, and any `site_config`).
3. Storage: create a **public** bucket `gallery`.
4. Auth → Users: add logins for Steven & Stephanie (gates `/admin`).
5. `cp .env.example .env` and fill `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
6. `npm run dev` → `/` and `/admin`.
7. Deploy: `vercel`, add the two env vars in project settings. `vercel.json` handles SPA routing.

---

## 7. Task checklist for the agentic build

Work top-to-bottom. After each numbered task: run `npm run build`, fix errors, then commit with a clear message.

**Phase 1 — Schema**
1. Add `guests`, `site_content` (and optional `site_config`) tables + RLS policies to `supabase/schema.sql`. Keep existing tables untouched.

**Phase 2 — CSV import (Feature A)**
2. Create `src/lib/csv.js` with `parseCsv`, `toCsv`, `guessMapping` (pure functions, handle quoted/escaped fields).
3. Build `src/components/admin/GuestImport.jsx`: upload → parse → auto-guessed mapping dropdowns → preview → import options → batched insert → summary.
4. Build `src/components/admin/GuestList.jsx`: searchable table of `guests`, inline delete, manual add, CSV export.
5. Add a **Guests** tab to `<Dashboard>` in `Admin.jsx` wiring 3 + 4.
6. (Optional) Add "Seat by: RSVPs / Invite list" toggle to the seating tab.

**Phase 3 — Copy customization (Feature B)**
7. Create `src/i18n/editableKeys.js` covering ~all keys in `translations.js`, grouped + labeled, multiline flags set.
8. Update `src/i18n/LangContext.jsx` to fetch `site_content`, deep-merge overrides over defaults, resolve overrides first in `t()`, expose a refresh.
9. Build `src/components/admin/ContentEditor.jsx`: per-language editing, grouped fields, debounced autosave (upsert), per-field reset, EN→ES/PT copy helper.
10. Add a **Content** tab to `<Dashboard>` wiring task 9.
11. Promote `REGISTRY_URL`, `WEDDING_DATE`, and the photo-share QR/link into editable config; update `Registry.jsx`, `Hero.jsx`, `Gallery.jsx` to read from it with safe fallbacks.

**Phase 4 — Polish**
12. Update `README.md` documenting the Guests and Content tabs, the new tables, and the editable config keys.
13. Final `npm run build`; manual pass over `/` (all 3 languages) and `/admin` (all tabs).

---

## 8. Guardrails / non-goals
- **Do not** add Tailwind or a component library; match the existing inline-`<style>` + CSS-vars approach.
- **Do not** build a registry, payments, or a guest photo-upload backend — those are intentional third-party link-outs.
- **Do not** translate the admin UI; only the public site is trilingual.
- **Do not** break anon RSVP insert or the authenticated-only read model when adding policies. Guests (anon) may insert RSVPs and read `site_content` only; everything else is authenticated.
- Keep the bundle lean; prefer hand-rolled CSV parsing over new deps.
- Preserve the elegant/classic aesthetic and the existing CSS variables — Steven wants it to feel "very our style," so keep visual cohesion while he iterates on copy.
