/**
 * Přezdívka pro výsledky a žebříček. Když hráč nechá pole prázdné, vytvoří se
 * z křestního jména a počátečního písmene příjmení: „Jan Novák“ → „Jan N.“.
 *
 * Stejný algoritmus je i v apps-script/prihlasky/Code.gs – při změně upravte
 * oba soubory.
 */

/** Tituly a přívlastky, které do veřejného jména nepatří. */
const VYJIMKY = new Set([
  "ing",
  "mgr",
  "mudr",
  "judr",
  "phdr",
  "rndr",
  "bc",
  "bca",
  "dis",
  "csc",
  "dr",
  "prof",
  "doc",
  "mba",
  "phd",
  "dba",
  "ml",
  "st",
  "mladsi",
  "starsi",
  "jun",
  "sen",
]);

/** Klíč pro porovnávání jmen bez diakritiky, velikosti písmen a interpunkce. */
export function klicPrezdivky(hodnota: string): string {
  return String(hodnota ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function navrhVerejnehoJmena(jmeno: string): string {
  const slova = String(jmeno ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (slova.length === 0) return "";

  const bezTitulu = slova.filter((slovo) => !VYJIMKY.has(klicPrezdivky(slovo)));
  const jmena = bezTitulu.length > 0 ? bezTitulu : slova;

  const krestni = jmena[0];
  const prijmeni = jmena.length > 1 ? jmena[jmena.length - 1] : "";
  const prvni = krestni.charAt(0).toUpperCase() + krestni.slice(1);

  if (!prijmeni) return prvni;

  const iniciala = prijmeni.charAt(0).toUpperCase();
  return `${prvni} ${iniciala}.`;
}
