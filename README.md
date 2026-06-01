# Steven & Stephanie — Wedding Website

A trilingual (English / Spanish / Portuguese) wedding website with a public
guest-facing site and a password-gated admin for the couple.

- **Public site** (`/`) — single long-scroll page: hero + live countdown, our
  story, schedule, travel, RSVP form, registry link-out, curated photo
  slideshow, footer. Language switcher in the nav.
- **Admin** (`/admin`) — Supabase-Auth–gated dashboard with **RSVPs**,
  **Guests** (CSV import + invite list), **Seating** (drag-and-drop chart),
  and **Content** (edit nearly all public copy in all three languages).

**Stack:** Vite + React 18 · Supabase (Auth, Postgres, RLS, Storage) ·
`framer-motion` · `@dnd-kit` · `react-router-dom`. Plain CSS (no framework) —
design tokens live in `src/styles/global.css`.

Aesthetic: elegant & classic — warm ivory, bordeaux + gold accents, serif
typography (Marcellus / Cormorant Garamond / Italianno).

---

## Quick start

```bash
npm install
cp .env.example .env   # fill in your Supabase URL + anon key
npm run dev            # → http://localhost:5173  ( /  and  /admin )
npm run build          # production build into dist/
```

### Environment

`.env` (see `.env.example`):

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

---

## Supabase setup

1. Create a Supabase project.
2. Run the full **`supabase/schema.sql`** in the SQL editor. It creates:
   - `rsvps` — guest responses (anon may INSERT; couple has full access).
   - `tables_config`, `seat_assignments` — the seating planner.
   - `guests` — the **master invite list** (who you invited), populated by the
     CSV importer. Authenticated-only.
   - `site_content` — per-language **copy overrides** keyed by dot-path
     (`hero.kicker`, …). Anon may READ; couple may write.
   - `site_config` — single-value **settings** (`weddingDate`, `registryUrl`,
     `photoShareUrl`, `photoShareQrUrl`). Anon may READ; couple may write.
3. **Storage:** create a **public** bucket named `gallery` for the curated
   slideshow. You upload the hand-picked photos there.
4. **Auth → Users:** add logins for the couple (e.g. Steven & Stephanie). These
   gate `/admin`. (Email + password sign-in.)

> RLS model: guests (anon) may only **insert RSVPs** and **read** `site_content`
> / `site_config`. Everything else is authenticated-only.

---

## Admin dashboard

Open `/admin` and sign in with a Supabase Auth user. Tabs:

### RSVPs
Response stats, meal breakdown, full table, and **Export CSV**.

### Guests — CSV import + invite list
Import your invite list **in whatever column format you already have**:

1. **Upload** a `.csv` (or paste CSV text). Nothing leaves the browser until you import.
2. **Map columns** — one dropdown per canonical field
   (*name, email, party_size, group_name, lang, side, notes*). The mapping is
   **auto-guessed** from your headers (e.g. `Guest Name → name`,
   `E-mail → email`, `# in party → party_size`, `Idioma → lang`); override any guess.
   Toggle “first row is data” if your file has no header row.
3. **Preview** the first rows using our field names + total count.
4. **Options** — default language, default party size, and **Append** vs
   **Replace** (Replace wipes the list first, behind a confirm). Blank-name rows
   are skipped; non-numeric party sizes coerce to `1`.
5. **Import** — batched inserts with a progress + summary line.

Below the importer, the **invite list** is a searchable table with inline
delete, **Add guest** manually, and **Download CSV** export.

### Seating
Drag guest chips from the **Unassigned** pool onto tables; over-capacity tables
turn red; assignments persist instantly. Use **Seat by: RSVPs / Invite list** to
plan from confirmed RSVPs (default) or the full invite list. The two sources are
kept separate so switching never blends pools.

### Content — edit public copy, no redeploy
Edit **almost every public-facing string** in all three languages:

- A language sub-switcher (EN / ES / PT) at the top.
- Fields grouped by section (Hero, Countdown, Navigation, Our Story, Schedule,
  Travel, RSVP, Registry, Photos, Footer), each showing its current effective
  value with a **modified** indicator.
- **Debounced autosave** to `site_content` (shows “saved ✓”).
- **Reset** any field to its file default.
- **Copy EN → ES/PT** to bootstrap a translation, then edit.

Edits write to `site_content`; the public site deep-merges overrides over the
defaults in `src/i18n/translations.js`, so a missing/blank override always falls
back to the built-in copy — the site can never blank out.

**Settings** (top of the Content tab, shared across languages, stored in
`site_config`):

| Key               | Controls                                             |
| ----------------- | ---------------------------------------------------- |
| `weddingDate`     | The hero **countdown target** (ISO 8601).            |
| `registryUrl`     | The **Registry** button link.                        |
| `photoShareUrl`   | The guest **photo-share** link wrapping the QR.      |
| `photoShareQrUrl` | The **QR image** URL shown in the Photos section.    |

Each has a safe code fallback, so the site works before you set them.

---

## Project structure

```
src/
├── main.jsx                     # BrowserRouter > LangProvider > App
├── App.jsx                      # routes: "/" → Home, "/admin" → Admin
├── styles/global.css            # design tokens (CSS vars), .btn, .container…
├── i18n/
│   ├── translations.js          # EN/ES/PT default copy (canonical keys)
│   ├── editableKeys.js          # registry of editable keys → Content editor
│   └── LangContext.jsx          # LangProvider; t() + cfg(); merges DB overrides
├── lib/
│   ├── supabase.js              # shared client
│   └── csv.js                   # parseCsv / toCsv / guessMapping (pure)
├── components/
│   ├── Navbar / Hero / Story / Schedule / Travel / Rsvp / Registry / Gallery / Footer
│   ├── Reveal.jsx               # framer-motion whileInView wrapper
│   └── admin/
│       ├── GuestImport.jsx      # CSV upload → map → preview → import
│       ├── GuestList.jsx        # searchable invite list + manual add + export
│       └── ContentEditor.jsx    # per-language copy + settings editor
└── pages/
    ├── Home.jsx                 # composes the public sections
    └── Admin.jsx                # auth gate + dashboard (RSVPs/Guests/Seating/Content)
```

---

## How the seating planner works

When someone RSVPs “yes” with a party size, the admin lazily creates one
draggable chip per head (`Maria`, `Maria (2)`, …). Add tables, then drag chips
from the **Unassigned** pool onto them. Over-capacity tables turn red. Everything
persists to Supabase instantly, so the couple can plan from different devices and
see the same state.

---

## Deploy (Vercel)

```bash
npm i -g vercel    # if needed
vercel
```

Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the project’s
environment variables. `vercel.json` rewrites all routes to `index.html` so
`/admin` survives a refresh. Point your custom domain at the deployment.

---

## Design principle

**Build the experience, outsource the transactions.** The registry and open
guest-photo uploads are deliberate link-outs to third parties (MyRegistry,
Dearest/Wedibox), not features built here. No payments, gift fulfillment, or
guest-upload pipeline.
