# Šachy Lysice

Statický web šachové komunity v Lysicích na Blanensku:
<https://www.sachylysice.cz>. Hrajeme pro radost, ne pro ELO.

Postaveno na **Astro 7** (statický výstup) s obsahovými kolekcemi a vanilla
CSS. Design stojí na dřevěné šachovnici: papír, inkoust, javor a ořech, jedna
zelená z lysice.cz a jeden žlutý čtverec pro „další tah“. Písma (Newsreader,
Hanken Grotesk) jsou self-hostovaná v `public/fonts/`.

V hlavičce je malý městský znak (stejný obrázek jako favicon) před názvem.
Web má **světlý i tmavý motiv**: výchozí je `Auto` (řídí se nastavením
systému), tlačítko v hlavičce přepíná Auto → Světlý → Tmavý a volbu si
pamatuje v prohlížeči. Bez JavaScriptu se zobrazí světlá varianta.

Návod pro vývojáře a AI agenty (konvence, paleta, designová pravidla, jak
přidat report) je v [AGENTS.md](AGENTS.md).

## Rychlý start

```bash
npm install       # závislosti
npm run dev       # http://localhost:4321
npm run build     # produkční build do ./dist
npm run preview   # náhled produkčního buildu
```

`npm run check` spustí typovou kontrolu (`astro check`; `@astrojs/check` a
TypeScript 6 jsou v devDependencies). Testovací runner projekt nemá.

Astro 7 vyžaduje Node `>=22.23.4` (CI používá Node 24).

## Co kde je

| Cesta | Co to je |
| --- | --- |
| `src/pages/` | domovská stránka, `/reporty/`, `/zebricek/`, `/turnaj/…`, `/o-nas/` |
| `src/components/` | sekce homepage (`TournamentHero`, `LatestReport`, `ZebricekTeaser`, `GalleryTeaser`, `AboutSection`), hlavička a patička, MDX komponenty včetně `StandingsTable` |
| `src/content/reports/` | **reporty z turnajů**: jeden `.md`/`.mdx` soubor = jeden článek |
| `src/content/tournaments/` | JSON s nejbližší akcí (hero a `/turnaj/<slug>/`) |
| `src/layouts/BaseLayout.astro` | `<head>`, SEO, fonty, tokeny a základní CSS |
| `src/lib/` | reporty, turnaje, údaje o webu, nastavení žebříčku (`zebricek.ts`), JSON-LD |
| `src/data/zebricek.json` | startovní pořadí hráčů žebříčku (a volitelné výsledky) |
| `src/assets/images/` | fotky (Astro je při buildu převede na WebP) |
| `public/` | favicony, `og/`, `fonts/`, `CNAME`, `robots.txt` |
| `apps-script/prihlasky/` | Google Apps Script pro přihlášky na turnaje → Google Sheets |

## Přidání reportu

1. Fotky zkopírujte do `src/assets/images/<akce>/` (bez mezer v názvech).
2. Vytvořte `src/content/reports/<slug>.mdx` s frontmatterem (`title`, `date`,
   `intro`, `photo`, `gallery`) — šablonu a pravidla najdete v AGENTS.md §5.
3. `npm run build`.

Report se sám objeví na `/reporty/<slug>/`, v archivu, v bloku „Poslední
report“ na homepage a (pokud má `gallery`) v pásu fotek na homepage. Samostatná
stránka galerie neexistuje – fotky jsou vždy součástí svého reportu.

Výsledkové tabulky reportů se nesázejí ručně: pořadí použijte přes komponentu
`StandingsTable` (jednotné sloupce Pořadí / Hráč / Body a medaile pro první tři
místa). Podrobnosti jsou v AGENTS.md §5.1.

## Přihlášky na turnaje

Na stránce turnaje je minimalistický formulář s povinným jménem, e-mailem,
telefonem a souhlasem GDPR. Přezdívka do žebříčku je nepovinná – když ji hráč
nevyplní, vytvoří se z křestního jména a iniciály příjmení (`Jan N.`) a při
kolizi s hráčem v tabulce nebo v žebříčku dostane číslo. Odesílá se do Google
Apps Scriptu, který přidá řádek do připravené Google tabulky. Skript a návod
k nasazení jsou v
[`apps-script/prihlasky/README.md`](apps-script/prihlasky/README.md).

Adresa Apps Scriptu se webu předává při buildu jako `PUBLIC_PRIHLASKY_ENDPOINT`
(lokálně v `.env`, na GitHubu jako Actions variable). Bez ní se formulář
nezobrazí a „Chci hrát“ použije záložní e-mailový odkaz.

## Žebříček

Stránka `/zebricek/` je pohodová **přelízačka pro Lysice a okolí** bez
formulářů, tabů a Síně slávy. Nahoře je tabulka pořadí (výchozí pořadí 29 hráčů podle
dosavadních turnajů), pod ní sbalený postup výzvy a kompletní pravidla
a dole box pro přidání. Pořadí hráčů se mění přehozením řádků v souboru
`src/data/zebricek.json`; žádné body se nepočítají. Kdo se chce přidat nebo
poslat výsledek, napíše na společný e-mail; odkaz na Lichess tým je v boxu na
stránce i v patičce webu. Nastavení (e-mail, Lichess tým) je v
`src/lib/zebricek.ts`, podrobnosti v AGENTS.md §5.4.

## Nasazení

Push do `master` spustí GitHub Actions (`.github/workflows/astro.yml`) a web
se nasadí na GitHub Pages s doménou `www.sachylysice.cz`. Podrobnosti a
alternativa přes Cloudflare Pages jsou v [DEPLOY.md](DEPLOY.md).
