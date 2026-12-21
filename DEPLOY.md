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
src/components/           sekce homepage, hlavička/patička, MDX komponenty
src/content/reports/      reporty z turnajů (.md/.mdx)
src/content/tournaments/  nejbližší turnaj (JSON)
src/data/zebricek.json    startovní pořadí hráčů žebříčku
src/layouts/BaseLayout.astro   SEO + fonty + tokeny + základní CSS
src/lib/                  reporty, turnaje, site, žebříček, schema.org JSON-LD
src/assets/images/        fotky (Astro je optimalizuje na WebP)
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
- **Minimální JavaScript**: jediný skript je lightbox v reportech. Žádný
  přepínač motivu, žádný newsletter formulář, žádná animace při scrollu.
- **Sémantické HTML** a JSON-LD (`Organization`, `WebSite`, `Article`,
  `Event`) pro vyhledávače.
- **Designová pravidla** podle Hallmarku jsou v AGENTS.md §6 (žádné
  „eyebrow“ štítky, šipky v odkazech, tečky mezi metadaty, emoji jako ikony).
