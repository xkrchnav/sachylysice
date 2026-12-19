# AGENTS.md — Šachy Lysice

Guide for anyone (human or AI agent) working on this repository. Read this first.

---

## 1. Project overview

A small, static **Astro** website for a community chess club in Lysice
(Czech Republic): <https://www.sachylysice.cz>. The club is deliberately *not*
an official chess club — no ELO ratings, no federation tables, just friendly
tournaments for locals.

The site is a **news / reportage site**, not a club brochure. Its job is to
answer, in this order:

1. **What is the next tournament?** (hero: headline, date, one action, a photo)
2. **What just happened?** (the latest tournament report is the feature)
3. **What did it look like?** (a short row of photographs)
4. **Who are we? / How do I reach you?** (one statement band + contact footer)

All user-facing copy is **Czech**. Documentation (this file, code comments) may
be English.

---

## 2. Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Astro 7 (static output, Vite 8) | no SSR adapter |
| Content | Astro Content Collections + `glob` loader | `reports`, `tournaments` |
| Markdown | MDX (`@astrojs/mdx`) | plain `.md` is also supported for reports |
| Styling | **Vanilla CSS**, *not* Tailwind | tokens + base in `BaseLayout.astro`, scoped `<style>` per component |
| Images | `astro:assets` `<Image />` | WebP + sizing at build time |
| Fonts | **self-hosted** in `public/fonts/` | Newsreader (display) + Hanken Grotesk (body); `@font-face` in `BaseLayout` |
| Language | TypeScript (`astro/tsconfigs/strict`) | |
| SEO | `@astrojs/sitemap`, schema.org JSON-LD in `src/lib/schema.ts` | |
| Package manager | **npm** (`package-lock.json`) | `pnpm` is not installed |
| Node | `>=22.23.4` (Astro 7 engine); CI uses 24 | local dev was on v25 |
| Deploy | GitHub Pages via Actions | `www.sachylysice.cz` (`public/CNAME`) |

There is **no test runner** and **no CSS framework**. Do not add Tailwind or a
UI library unless the owner explicitly asks. JavaScript on the page is limited
to the theme switcher (inline in `BaseLayout`) and the report lightbox.

`playwright` is a devDependency, used ad hoc for screenshot checks. `npm ci`
uses the lockfile — do not re-resolve it with a plain `npm i <pkg>` (it will
bump Playwright and its browser download).

---

## 3. Commands

```bash
npm install          # dependencies
npm run dev          # dev server at http://localhost:4321
npm run build        # production build into ./dist  ← must pass before commit
npm run preview      # preview the built site
npm run optimize-images   # regenerate favicons from logo.png + compress public/
npm run check        # astro check (type-check); @astrojs/check + TypeScript 6 are devDependencies
```

### Definition of done

1. `npm run build` completes without errors.
2. `npm run check` reports 0 errors, 0 warnings, 0 hints.
   (TypeScript is pinned to 6.x because `@astrojs/check@0.9.12` does not accept
   TypeScript 7 yet — revisit when the check package supports it.)
3. The affected pages were opened at mobile (~375 px) **and** desktop (~1280 px).
4. Internal links resolve: `/reporty/…`, `/galerie/`, `/o-nas/`, `/turnaj/…`,
   `/#kontakt` and `#obsah` targets.
5. One `<h1>` per page, sensible heading order, alt text on every image.
6. If the design changed: run Hallmark's linter against the production preview
   (see §11) and fix every Floor `FAIL`.

There is no `npm test`.

---

## 4. Project structure

```text
sachylysice/
├── AGENTS.md                     ← this file
├── astro.config.mjs              site URL, mdx + sitemap integrations (no filters)
├── package.json / package-lock.json
├── tsconfig.json                 extends astro/tsconfigs/strict
├── wrangler.jsonc                optional Cloudflare Pages config
├── DEPLOY.md                     deployment handbook (GitHub Pages primary)
├── README.md                     short project readme (Czech)
├── public/
│   ├── fonts/                    4 woff2 files: Newsreader + Hanken Grotesk (latin, latin-ext)
│   ├── og/sachylysice.jpg        default OG image (scripts/make-og.cjs)
│   ├── favicon.png, apple-touch-icon.png   generated from src/assets/images/logo.png
│   ├── CNAME, robots.txt
├── scripts/
│   ├── make-og.cjs               regenerates public/og/sachylysice.jpg
│   └── optimize-images.mjs       favicons from logo.png + compresses public/ images
├── .github/workflows/astro.yml   CI: build + deploy to GitHub Pages (branch master)
├── .carrd/                       original Carrd export — gitignored, not referenced, safe to delete
└── src/
    ├── assets/images/            source images, optimised by astro:assets
    │   ├── jarni/                Spring Awakening 2026 photos
    │   ├── zimni/                Christmas 2025 photo
    │   ├── gallery01..03/        photo sets used in older reports
    │   └── logo.png              the town crest: favicon source AND the small header logo (via <Image>)
    ├── components/
    │   ├── Nav.astro             header: crest (h 44px) + wordmark, 4 links, ThemeToggle, skip link
    │   ├── ThemeToggle.astro     text button Auto / Světlý / Tmavý; cycles the theme
    │   ├── Footer.astro          dark walnut band, id="kontakt": contacts + footer nav
    │   ├── TournamentHero.astro  next-event hero: h1, yellow date mark, one sentence, actions, photo
    │   ├── LatestReport.astro    featured newest report + ruled list of older reports
    │   ├── GalleryTeaser.astro   4-photo row from the newest report that has a gallery
    │   ├── AboutSection.astro    maple band: "Hrajeme pro radost, ne o ELO." + link to /o-nas/
    │   └── mdx/                  components usable inside MDX reports
    │       ├── Gallery.astro     <Gallery label="…">figure…</Gallery>
    │       ├── Lightbox.astro    click-to-zoom for report images (the only per-page JS)
    │       ├── HighlightBox.astro
    │       ├── LichessBoard.astro  official lichess game replay / analysis iframe
    │       └── ResultsTable.astro
    ├── content/
    │   ├── reports/              ← drop a new tournament report here (.md/.mdx)
    │   └── tournaments/          ← one JSON file per tournament
    ├── content.config.ts         collection schemas
    ├── layouts/
    │   └── BaseLayout.astro      <head>/SEO, fonts, tokens, base CSS, prose/MDX styles
    ├── lib/
    │   ├── reports.ts            sorted reports, latest report, gallery source, date formats
    │   ├── tournaments.ts        next upcoming tournament
    │   ├── site.ts               site name, URL, description, contacts
    │   └── schema.ts             schema.org JSON-LD builders
    └── pages/
        ├── index.astro           homepage: hero → latest report → gallery → about band
        ├── reporty/index.astro   all reports
        ├── reporty/[slug].astro  single report (lightbox, prev/next pager)
        ├── galerie/index.astro   photo gallery across reports
        ├── turnaj/[slug].astro   tournament detail (data-driven)
        └── o-nas/index.astro     about us
```

There are **no redirect pages** (`/kronika/…`, the old tournament landing page
and `public/_redirects` are gone). Every page is a real page; removed URLs
simply 404. Do not reintroduce redirect stubs, `Redirect.astro`, or a sitemap
filter without the owner asking.

### Naming

- Files/folders: **kebab-case**; Astro components: **PascalCase**.
- URLs are **Czech, lowercase, hyphenated, trailing slash**: `/reporty/`,
  `/reporty/predvanocni-sachovy-turnaj-2026/`.
- A report slug comes from its **file name** (glob loader `id`), so the file
  name *is* the public URL. Renaming changes a live URL.
- **No ordinal tournament names.** Only the very first edition keeps its
  "První" (`První předvánoční turnaj 2025`). Every later tournament gets a
  unique name with its year: `Předvánoční šachový turnaj 2026`,
  `Jarní šachové probuzení 2026`, `Jarní šachové probuzení 2027`. Never "II.",
  "třetí", "druhý ročník". Applies to `title` in `tournaments/*.json`, the
  `tournament` label and report titles.
- **Every tournament is a report.** There are no per-tournament landing
  pages. The tournament JSON only feeds the hero and `/turnaj/[slug]/` while
  the event is upcoming; afterwards the report in `src/content/reports/` is
  the only page about it.

---

## 5. Content collections

Schemas live in `src/content.config.ts`; typed helpers in `src/lib/`.

### 5.1 `reports` — tournament reports (Markdown/MDX)

One file per report. The homepage feature and archive order by `date`; a new
file appears everywhere automatically.

```yaml
---
title: "Předvánoční turnaj v Lysickém Jablíčku: Hodiny na mobilech, táta z Košic a šest kol bez pauzy"
date: 2026-12-12                 # YYYY-MM-DD, date of the event
intro: "Jedna věta do výpisu a na kartu na homepage (cca 120–160 znaků)."
photo: "../../assets/images/zimni/DSC_7937.jpg"   # optional cover, 3:2
tournament: "Předvánoční šachový turnaj 2026"     # optional, clean event name
draft: false                                      # optional, true = hidden in prod
gallery:                                          # optional, powers /galerie/ and the teaser
  - src: "../../assets/images/zimni/DSC_7937.jpg"
    alt: "Hráči u šachovnic v Lidovém domě"
---
```

| Field | Required | Notes |
| --- | --- | --- |
| `title` | yes | report headline; may be longer and more reportage-like than the event name |
| `date` | yes | ISO date; drives ordering |
| `intro` | yes | 1–2 sentences, the standfirst and `<meta description>` |
| `photo` | no | cover image; falls back to the first gallery photo; without either the feature shows as a text-only story |
| `gallery` | no | `{ src, alt }[]`; feeds the homepage teaser and `/galerie/` |
| `tournament` | no | clean event name with year; shown in meta lines and gallery headings (hidden when identical to `title`) |
| `draft` | no | `true` hides the report in production builds |

`title` carries the voice, `tournament` the clean name. Unfinished reports stay
in `reports/` with `draft: true` (there is no drafts folder).

Body: plain Markdown is enough (`##`, `**bold**`, lists, `> quotes`). For a
richer report use `.mdx` and import helpers from `src/components/mdx/` (see
the existing reports). Images inside `.mdx` must be imported:

```mdx
import { Image } from "astro:assets";
import Gallery from "../../components/mdx/Gallery.astro";
import foto from "../../assets/images/jarni/IMG_20260412_105405210_HDR.jpg";

<figure class="tournament-hero-img">
  <Image src={foto} alt="…" width={900} />
</figure>
```

### Interactive Lichess boards (optional, for especially interesting games)

`src/components/mdx/LichessBoard.astro` embeds an official lichess.org board
without any new site JavaScript or API key. Import it next to the other MDX
helpers and pass **exactly one** of `game` or `fen`:

```mdx
import LichessBoard from "../../components/mdx/LichessBoard.astro";

{/* Whole game: lichess move replay with player names, result and navigation */}
<LichessBoard
  game="qggIXnwd"
  caption="4. kolo: Zdeněk L. ml. vs Jozef K. – celá partie k přehrání."
/>

{/* A single position: full analysis board with Stockfish, opening explorer
    and tablebase. Visitors can try their own moves. */}
<LichessBoard
  fen="r1bqkb1r/pp2pppp/2np1n2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R b KQkq - 1 6"
  color="black"
  caption="Klíčová pozice: co byste hráli vy?"
/>
```

| Prop | Required | Notes |
| --- | --- | --- |
| `game` | one of these | 8-character lichess game id (`qggIXnwd`) or a game URL (`https://lichess.org/qggIXnwd/white`; the URL's colour sets the default orientation). |
| `fen` | one of these | Position in FEN, with spaces or underscores, 4 or 6 fields. Underscores are also accepted. |
| `color` | no | `white` or `black`; board orientation. Defaults to the URL's colour for a game, side to move for a FEN. |
| `caption` | recommended | Short Czech caption under the board; also the iframe's accessible name. |
| `label` | no | Override the iframe's accessible title when the caption alone would be unclear. |

- **`game`** = the whole game: embedded lichess PGN viewer (moves, players,
  navigation). It does **not** run an engine; the "Otevřít partii na Lichess"
  link under the board goes to the full analysis page.
- **`fen`** = a position from the game (or a puzzle): the fully featured
  lichess analysis board with Stockfish evaluation, opening explorer and
  tablebase. This is the mode where visitors can play alternatives and see
  whether they would win or draw. Get the FEN from lichess: open the game,
  click *Analysis board*, then *FEN & PGN* → copy the FEN.
- The embedded analysis board accepts only a position, **not** a PGN move
  history (as of December 2026, see
  [lichess-org/lila#17926](https://github.com/lichess-org/lila/issues/17926)). So a full game
  needs `game`; a "what would you play here?" moment needs `fen`.
- A report can use either mode several times, but use them selectively for
  games/moments that deserve it. Don't embed every game in a results table.
- Both modes load the iframe lazily from `lichess.org` (third-party content;
  the visitor's browser contacts lichess) and always render a plain link to
  the full board as a fallback for blocked embeds. Appearance is
  `theme=brown&bg=system`, so it follows the visitor's OS colour scheme rather
  than the site's manual theme toggle. No site-side script is added.
- Sizes are handled by the component: game replay = 10:11 (official lichess
  ratio) with a 24rem minimum; analysis = 39rem tall so the whole board,
  engine and FEN/PGN fields fit at the report's 44rem column. On phones the
  board stays fully visible and lichess's lower panels scroll inside the frame.

Rules for report bodies:

- Never `#` in the body — the page supplies the `<h1>`. Use `##` for sections.
- Write Czech with **non-breaking spaces** in dates/prepositions:
  `12.&nbsp;12.&nbsp;2026`, `v&nbsp;Lysicích`. Preserve diacritics.
- No inline styles; use existing classes (`tournament-hero-img`,
  `img-float-right`, `clearfix`, `card`, `highlight-box`, `.gallery`,
  `.table-wrapper`) which are styled globally under `.prose` in `BaseLayout`.
- Emoji in the owner's copy are copy, not icons — leave them.

### 5.2 `tournaments` — upcoming events (JSON)

`src/content/tournaments/<slug>.json`. The `upcoming` entry with the earliest
`date` (undated sorts last) becomes the hero and `/turnaj/<slug>/`.

```json
{
  "title": "Jarní šachové probuzení 2027",
  "status": "upcoming",
  "date": null,
  "dateNote": "Termín bude brzy upřesněn",
  "time": "Začínáme dopoledne, přesný čas upřesníme",
  "venue": "Lysické Jablíčko",
  "address": "Halasova 102, 679 71 Lysice",
  "entry": "Vstup zdarma",
  "capacity": "16 hráčů",
  "tempo": "Rapid 15+10",
  "system": "Švýcarský systém",
  "lead": "Jarní turnaj v Lysickém Jablíčku pro každého, kdo si chce zahrát.",
  "ctaLabel": "Chci hrát",
  "ctaHref": "mailto:info@sachylysice.cz?subject=Jarní šachové probuzení 2027 – přihláška",
  "secondaryCtaLabel": "Podrobnosti o turnaji",
  "secondaryCtaHref": "/turnaj/jarni-sachove-probuzeni-2027/",
  "image": "../../assets/images/jarni/IMG_20260412_101753800_HDR.jpg",
  "imageAlt": "Šachovnice připravené na turnaj v Lysickém Jablíčku",
  "imageCaption": "Z Jarního šachového probuzení 2026"
}
```

- The file name is the slug: `jarni-sachove-probuzeni-2027.json` →
  `/turnaj/jarni-sachove-probuzeni-2027/`. Full name + year, no ordinals.
- `lead` is the hero's **one sentence** — keep it to roughly 12 words. Details
  belong on the tournament page (`time`, `tempo`, `system`, …).
- `dateNote` is the human-readable date. With no fixed date keep
  `"date": null` and `"dateNote": "Termín bude brzy upřesněn"` — never invent a
  date. With a date set (e.g. `"2027-04-11"`), the hero shows it as a
  `<time>` mark, the Event JSON-LD is emitted, and `dateNote` should be updated.
- `ctaHref` may be `mailto:`, `tel:`, `sms:` or an internal path. Internal
  paths must keep the trailing slash.
- `imageCaption` is the small line under the photo: a fact, not a sales line.

### 5.3 Adding a report in 30 seconds

1. Copy photos into `src/assets/images/<event>/` (JPG, ≥ 1600 px wide, no
   spaces in file names).
2. Create `src/content/reports/<event-slug>.mdx` with the frontmatter above.
3. Paste the text below the frontmatter, start at `##`.
4. `npm run build` → appears at `/reporty/<event-slug>/`, on `/reporty/`, in the
   homepage "Poslední report" block and (with `gallery`) on `/galerie/`.

---

## 6. Design system

The look is a small newspaper for a village chess club, printed on warm paper
with a wooden chessboard: paper, ink, maple and walnut, one green from the
town, one yellow square. Nothing else. The design was rebuilt after
[Hallmark](https://github.com/nutlope/hallmark) (an anti-AI-slop design skill);
its "Floor" rules below are binding.

### Palette (tokens in `src/layouts/BaseLayout.astro`: `:root` + `[data-theme="dark"]`)

Light is the default; dark is the same board after dark. Only the values that
change are repeated under `[data-theme="dark"]`.

| Token | Light | Dark | Where |
| --- | --- | --- | --- |
| `--color-paper` | `#faf8f2` | `#15100c` | page background |
| `--color-paper-2` | `#f3eee2` | `#211a14` | subtle surfaces (highlight-box, image placeholder, table strip) |
| `--color-band` / `--color-band-ink` / `--color-band-soft` | `#f0d9b5` / `#221b14` / `#4c4237` | `#2b2118` / `#f4ecdc` / `#cdbfa8` | the about band: maple by day, dark wood by night |
| `--color-walnut` | `#a9713f` | `#b98555` | blockquote rule, wood accent |
| `--color-walnut-deep` | `#57381f` | `#231710` | footer band |
| `--color-on-walnut` / `--color-on-walnut-soft` | `#faf8f2` / `#e9dcc0` | `#f4ecdc` / `#d9c9a8` | footer and lightbox text |
| `--color-ink` / `--color-ink-soft` / `--color-muted` | `#221b14` / `#4c4237` / `#6c6255` | `#f4ecdc` / `#cdbfa8` / `#a19279` | headings / secondary text / dates, captions |
| `--color-green` / `--color-green-hover` / `--color-on-green` | `#1c6b2f` / `#145224` / `#faf8f2` | `#7ac592` / `#a3dbaf` / `#0f2318` | links, primary button (a step darker than lysice.cz's `#1e821e`) |
| `--color-yellow` / `--color-on-yellow` | `#f5e13f` / `#221b14` | same | the "next move" highlight: the `.mark` around the date note, the active-nav underline, footer hover |
| `--color-rule` | `#e0d8c8` | `#3b2e22` | hairlines |
| `--color-overlay` | `rgba(34, 27, 20, .94)` | `rgba(8, 6, 4, .95)` | lightbox backdrop |

Rules: no hex/rgb/`font-family` literals outside the token block (only
`@font-face` names); every pair must stay readable in **both** themes (ink on
paper 16:1 both, green on paper 6.2:1 light / 9.2:1 dark, ink on yellow
12.7:1, paper on walnut-deep 9:1 light / 14.9:1 dark). Components use semantic
tokens only: never `--color-paper` for text on a fixed dark surface (the
lightbox uses `--color-on-walnut`), never a raw hex. The about band uses the
`--color-band*` trio, not `--color-ink`, so it can flip with the theme.

### Theme (auto → light → dark)

`ThemeToggle.astro` is a small outlined text button at the right of the header
(label **Auto**, **Světlý**, or **Tmavý**; no emoji icons). It cycles
Auto → Světlý → Tmavý; the choice lives in `localStorage.theme` (`auto` is the
default and follows `prefers-color-scheme`). The inline anti-flash script in
`BaseLayout`'s `<head>` resolves the mode to
`<html data-theme="light|dark" data-theme-mode="auto|light|dark">` before first
paint, listens for system changes while in auto, and updates the button label
and `aria-label`. Keep that script inline (`is:inline`) and keep
`<meta name="color-scheme" content="light dark">`. Without JavaScript the page
is simply the light theme.

### Type

- **Display** `--font-display`: **Newsreader**, 500, sentence case, tight
  leading (1.0–1.1) and -0.015 em tracking; sizes `--step-4` (hero/page h1),
  `--step-3` (section h2), `--step-2` (item titles), `--step-1` (lede).
- **Body** `--font-body`: **Hanken Grotesk** 400; `--step-0` = 17 px at
  line-height 1.6; labels/dates `--step--1` = 14 px, sentence case.
- Both are self-hosted variable woff2 in `public/fonts/` (latin + latin-ext),
  declared once in `BaseLayout`; keep the two preload links for latin-ext.
- No uppercase/tracked labels anywhere. No eyebrow before a heading. No
  middle-dot meta strings (`A · B`), no arrow glued to link text
  (`Více →`), no emoji as icons.

### Space and shape

- Spacing scale `--space-1` … `--space-9` (`--space-7` 3rem, `--space-8`
  4rem, `--space-9` clamp(4.5rem, 9vw, 8rem)). The section rhythm is **one
  top padding per section** (`.latest`, `.photos` use `--space-9` top and no
  bottom) so gaps don't double. The maple about band and dark walnut footer
  are full-bleed and carry their own padding.
- `--container` 76rem, `--gutter` clamp(1.25rem, 4vw, 2.5rem); prose/narrow
  pages use `.container--narrow` (48rem) and `.prose` (max-width 44rem).
- `--radius` 2px everywhere. No shadows, no cards-in-cards, no gradient
  backgrounds, no hover scale/zoom on images. Hover = underline thickness or
  colour change on text only.
- Buttons: `.btn .btn--primary` (solid green, min-height 2.875rem, square) and
  `.btn .btn--text` (underlined green text). One primary per screen.
- Focus: global `:focus-visible { outline: 2px solid var(--color-green);
  outline-offset: 3px }`, instant, never animated. Footer/lightbox override
  the ring colour to yellow.
- `html, body { overflow-x: clip }`. Reduced-motion media query kills
  transitions and smooth scroll.

### Hallmark Floor rules used here (do not regress)

- One `<h1>`; the hero shows headline, one sentence and action above 1280×800.
- No eyebrow, no tracked caps, no arrow links, no middle dots, no emoji icons.
- Hero: `TournamentHero` = h1 left + `hero__when` (the yellow `<mark>` and the
  sentence in **one** `<p>`) + actions at the baseline right + photo below.
  Keep the date + sentence in one block (sloplint gate 58 counts blocks).
- Every image-bearing grid uses `minmax(0, 1fr)`; display headings have
  `overflow-wrap: break-word; min-width: 0` (global h1–h4 rule).
- No `transition: all`; animate only colour/background/underline; all
  transitions are off under `prefers-reduced-motion`.
- No newsletter form, no signup band, no auth. The page ends on the footer
  with contacts (id `kontakt`) — a contact, not a lead form. The theme toggle
  is plain text (`Auto` / `Světlý` / `Tmavý`), not an emoji icon.
- The header logo is the original town crest (`logo.png` → `<Image>` at 36×44,
  2× density, `alt=""` because the wordmark names the link); it is not a drawn
  mark. The old 2×2 CSS checkerboard is gone.
- Measured type: prose 45–75 ch (`--measure: 65ch`), mobile body 17 px.
- A waiver for a Reflex gate is a comment in the CSS that names the gate and
  the reason (see the `waive 49b` in `BaseLayout`'s style header).

### Global classes (BaseLayout)

`.container`, `.container--narrow`, `.section`, `.section-head` (h2 + link
row with a rule), `.page-head` (archive heading), `.page-head__lede`,
`.mark`, `.btn` (+ `--primary`, `--text`), `.prose` and its MDX helpers
(`.tournament-hero-img`, `.gallery`, `.img-float-right`, `.clearfix`,
`.card`, `.highlight-box`, `.table-wrapper`), `.skip`.

Component-specific styles stay scoped in the component's `<style>`. The
header/footer colours live in `Nav.astro`/`Footer.astro` (tokens only).

---

## 7. JavaScript

Two small scripts, nothing more:

- **Theme** — inline `is:inline` in `BaseLayout`'s `<head>` (the anti-flash
  script; see §6 Theme) plus the `ThemeToggle` button. Cycle:
  auto → light → dark → auto; stored in `localStorage.theme`; `auto` follows
  `prefers-color-scheme` and reacts to its changes.
- **Lightbox** — `src/components/mdx/Lightbox.astro`: click any image inside
  `.prose` to open; Esc/arrows/backdrop close. It attaches to `[data-lightbox]`
  or `.prose`.

There is no newsletter script and no analytics. Don't add client-side
JavaScript for reveals or animations — the content must be visible with
scripting off (without JS the page is the light theme, the toggle is inert).

---

## 8. SEO

- `site` URL is `https://sachylysice.cz` in `astro.config.mjs`; canonicals are
  built in `BaseLayout` and end with `/`. Internal links always end with `/`.
- Pages pass `title`, `description`, `ogImage`, `ogType`, `jsonLd` to
  `BaseLayout`. Default OG image `/og/sachylysice.jpg`.
- JSON-LD builders in `src/lib/schema.ts`: `organizaceSchema`, `webSchema`,
  `eventSchema(turnaj)` (returns `null` while the date is TBD), `articleSchema(report)`,
  wrapped by `graph()` into `@graph`. Homepage = Organization + WebSite;
  report = Article; tournament page = Event (only with a date).
- `sitemap-index.xml` is generated from `astro.config.mjs` with plain
  `sitemap()` — no filter, no redirects.
- Moved URLs: we don't keep redirects. Remove the old page; old links 404.

---

## 9. Leftover files and maintenance

- **`public/fonts/`** — 4 woff2 files, self-hosted; loaded by `@font-face` in
  `BaseLayout`. Don't replace with a Google Fonts `<link>`.
- **`scripts/optimize-images.mjs`** (`npm run optimize-images`) regenerates
  `public/favicon.png` and `public/apple-touch-icon.png` from
  `src/assets/images/logo.png` and compresses large images in `public/`.
  The same `logo.png` is the small crest in the site header (`Nav.astro`).
- **`scripts/make-og.cjs`** regenerates `public/og/sachylysice.jpg`.
- **`.carrd/`** — original Carrd export, gitignored, not referenced by the
  build; safe to delete (left on disk for reference).
- **`playwright`** in `devDependencies` is for ad-hoc screenshots only; the
  lockfile pins it and its browsers may not match a fresh `npm i`.

---

## 10. Git and deployment

- Default branch `master`; pushing triggers `.github/workflows/astro.yml`
  (build + GitHub Pages).
- One logical change per commit, Czech or English, imperative mood
  (`report: přidán Předvánoční šachový turnaj 2026`).
- Never commit `dist/`, `.astro/`, `node_modules/`, `.carrd/` or `.hallmark/`.
- Run `npm run build` locally before pushing.

---

## 11. Design sweep with Hallmark (optional but useful)

The homepage is checked against Hallmark's sloplint (the rules in §6 are its
Floor). With a production preview running (`npm run preview -- --port 4322`):

```bash
# once: a throw-away puppeteer-core to drive the installed Chrome
npm i --no-save --package-lock=false puppeteer-core
# get the single-file linter from github.com/nutlope/hallmark (skills/hallmark/scripts/)
CHROME_PATH=<path-to-chrome.exe> node sloplint.mjs --url http://localhost:4322/ --render
```

Last run on `/`: **0 FAIL, 3 REFLEX 49b** (long report headlines wrap on small
screens; waived in the CSS stamp header), 0 WARN. Inner pages only trip the
length/photo-density heuristics meant for landing pages; the archive, gallery
and long reports are intentionally lists and long reads. Remember to run
`npm ci` afterwards if you installed puppeteer-core (it re-resolves
Playwright otherwise), and delete the `.hallmark/` screenshots folder.
