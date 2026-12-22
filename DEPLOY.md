# Šachy Lysice: nasazení

## Požadavky

- [Node.js](https://nodejs.org/) 20+ a npm
- účet na GitHubu s tímto repozitářem

## Lokální vývoj

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # produkční build do ./dist
npm run preview    # náhled produkčního buildu
```

## GitHub Pages (produkce)

Nasazení je plně automatické přes GitHub Actions
(`.github/workflows/astro.yml`). Každý push do větve `master` spustí build a
deploy, ruční krok není potřeba.

1. V repozitáři → **Settings → Pages → Source** zvolte **GitHub Actions**.
2. Pushněte do `master`:

   ```bash
   git add -A
   git commit -m "report: přidán Předvánoční šachový turnaj 2026"
   git push origin master
   ```

3. První deploy trvá přibližně 1–2 minuty.

### Vlastní doména (www.sachylysice.cz)

`public/CNAME` obsahuje `www.sachylysice.cz`, GitHub Pages ji převezmou
automaticky. V DNS (Wedos) nastavte:

| Typ | Název | Hodnota | TTL |
| --- | --- | --- | --- |
| `ALIAS` | `@` | `<username>.github.io` | 300 |
| `CNAME` | `www` | `<username>.github.io` | 300 |

Pak v **Settings → Pages → Custom domain** zadejte `www.sachylysice.cz`,
počkejte na zelené „DNS check passed“ a zapněte **Enforce HTTPS**.

Anti-spam záznamy e-mailu (na doméně není schránka):

| Typ | Název | Hodnota | TTL |
| --- | --- | --- | --- |
| `TXT` | `@` | `v=spf1 -all` | 300 |
| `TXT` | `_dmarc` | `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s;` | 300 |

### Žádná přesměrování

Web záměrně nemá přesměrovávací stránky ani pravidla v `_redirects`. Staré
adresy (`/kronika/…`, dřívější landing page turnaje) po redesignu vracejí 404.
Kořen `sachylysice.cz` je samozřejmě dostupný.

## Přihlášky na turnaje (Google Sheets)

Formulář na stránce turnaje posílá přihlášky přímo do Google Apps Scriptu,
který zapisuje řádky do připravené tabulky (`Datum`, `Turnaj`, `Zadane_Jmeno`,
`Zadany_Email`, `Zadany_Telefon`, `Zadany_Nick`, `Souhlas_GDPR`).
Skript a podrobný návod jsou v [`apps-script/prihlasky/`](apps-script/prihlasky/README.md).

1. V tabulce otevřete **Rozšíření → Apps Script**, vložte `Code.gs` a nasaďte
   ho jako webovou aplikaci (*Spustit jako: já*, *Kdo má přístup: Kdokoli*).
   Zkopírujte URL končící na `/exec`.
2. V GitHubu **Settings → Secrets and variables → Actions → Variables** přidejte
   proměnnou `PUBLIC_PRIHLASKY_ENDPOINT` s touto URL (není to tajemství,
   adresa je ve zdrojáku stránky).
3. Znovu spusťte workflow, případně pushněte do `master`. Workflow proměnnou
   předá do `astro build`.

Lokálně stačí mít stejnou proměnnou v `.env` (vzor je v `.env.example`).
Dokud proměnná chybí, formulář se nezobrazí a „Chci hrát“ vede na záložní
e-mail z turnajového JSONu. Po zapnutí vede „Chci hrát“ jednoznačně na
formulář. Skript zapisuje jen do sloupců A:G; ruční sloupce `Stav`,
`Hrac_ID`, `Verejne_Jmeno` nechává být a používá je jen pro kontrolu
jedinečnosti přezdívky.

## Alternativa: Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Build command `npm run build`, output directory `dist`.
3. `wrangler.jsonc` už na `./dist` ukazuje; ruční deploy:

   ```bash
   npm run build
   npx wrangler pages deploy ./dist
   ```

## Struktura projektu

Přehled složek a pravidel je v [AGENTS.md](AGENTS.md). Ve zkratce:

```text
src/pages/                domovská stránka, reporty, žebříček, turnaj, o-nas
src/components/           sekce homepage, hlavička/patička, přihláška, MDX komponenty
src/lib/prihlasky.ts      adresa Apps Scriptu a odkazy na přihlášku
src/content/reports/      reporty z turnajů (.md/.mdx)
src/content/tournaments/  nejbližší turnaj (JSON)
src/data/zebricek.json    startovní pořadí hráčů žebříčku
src/layouts/BaseLayout.astro   SEO + fonty + tokeny + základní CSS
src/lib/                  reporty, turnaje, site, žebříček, schema.org JSON-LD
src/assets/images/        fotky (Astro je optimalizuje na WebP)
apps-script/prihlasky/    Google Apps Script pro přihlášky do Google Sheets
public/                   favicony, og/, fonts/, CNAME, robots.txt
```

## Klíčová rozhodnutí

- **Statický výstup** bez serveru a adaptéru, ideální pro GitHub Pages nebo
  Cloudflare Pages.
- **Obsahové kolekce** (`reports`, `tournaments`): nový report je nový
  Markdown soubor, žádný zásah do kódu.
- **Obrázky přes `astro:assets`**: automatický WebP a responzivní velikosti
  při buildu.
- **Vanilla CSS a tokeny** v `BaseLayout.astro` (papír, inkoust, javor, ořech,
  zelená, žlutá). Žádný Tailwind, žádné stíny ani karty.
- **Self-hostovaná písma** Newsreader (display) a Hanken Grotesk (text) jako
  woff2 v `public/fonts/`, preload jen pro latin-ext.
- **Minimální JavaScript**: přepínač motivu, lightbox v reportech a potvrzení
  přihlášky přímo na stránce. Formulář přihlášky funguje i bez JavaScriptu,
  žádná animace při scrollu ani analytics.
- **Sémantické HTML** a JSON-LD (`Organization`, `WebSite`, `Article`,
  `Event`) pro vyhledávače.
- **Designová pravidla** podle Hallmarku jsou v AGENTS.md §6 (žádné
  „eyebrow“ štítky, šipky v odkazech, tečky mezi metadaty, emoji jako ikony).
