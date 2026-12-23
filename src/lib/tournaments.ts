import { getCollection, type CollectionEntry } from "astro:content";

export type Tournament = CollectionEntry<"tournaments">;

/**
 * Nejbližší turnaj pro hero banner. Nejdřív se berou budoucí akce s pevným
 * datem, pak akce bez data ("termín bude upřesněn"). Datum se nikdy nedomýšlí.
 */
export async function getNextTournament(): Promise<Tournament | undefined> {
  const upcoming = (
    await getCollection("tournaments", ({ data }) => data.status === "upcoming")
  ).sort((a, b) => a.data.title.localeCompare(b.data.title, "cs"));

  const dated = upcoming
    .filter((turnaj) => turnaj.data.date instanceof Date)
    .sort(
      (a, b) =>
        (a.data.date as Date).getTime() - (b.data.date as Date).getTime(),
    );

  return dated[0] ?? upcoming[0];
}

export function tournamentHref(turnaj: Tournament): string {
  return `/turnaj/${turnaj.id}/`;
}

/** Adresa .ics souboru generovaného endpointem src/pages/turnaj/[slug].ics.ts. */
export function calendarHref(turnaj: Tournament): string {
  return `/turnaj/${turnaj.id}.ics`;
}

/** Posun časového pásma Europe/Prague v daném okamžiku, např. "+02:00". */
function prazskyPosun(okamzik: Date): string {
  const nazev = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Prague",
    timeZoneName: "longOffset",
  })
    .formatToParts(okamzik)
    .find((polozka) => polozka.type === "timeZoneName")?.value;

  return nazev?.replace("GMT", "") || "+00:00";
}

/**
 * Přesný okamžik začátku turnaje v Europe/Prague. Vrací undefined, když turnaj
 * nemá datum nebo strukturovaný čas začátku (startTime).
 */
export function tournamentStart(turnaj: Tournament): Date | undefined {
  const datum = turnaj.data.date;
  const cas = turnaj.data.startTime;
  if (!datum || !cas) return undefined;

  const den = datum.toISOString().slice(0, 10);
  // Posun bereme v poledne UTC, tedy mimo přechod letního času.
  const posun = prazskyPosun(new Date(`${den}T12:00:00Z`));
  return new Date(`${den}T${cas}:00${posun}`);
}

const datumFormat = new Intl.DateTimeFormat("cs-CZ", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** sobota 12. prosince 2026 */
export function tournamentDate(date: Date): string {
  return datumFormat.format(date);
}
