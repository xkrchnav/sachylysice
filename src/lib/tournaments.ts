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
