import snapshot from "../data/zebricek.json";

/**
 * Nastavení lysického žebříčku na jednom místě.
 *
 * Žebříček je pohodová přelízačka pro Lysice a okolí: pořadí se mění podle
 * odehraných výzev. Výchozí pořadí je v src/data/zebricek.json — upravuj
 * ho tam (pořadí řádků = pořadí v žebříčku). Žádné formuláře ani externí
 * sheet zatím nejsou napojené.
 */
export const zebricek = {
  clubEmail: "info@sachylysice.cz",
  lichessTeamUrl: "https://lichess.org/team/sachy-lysice",
} as const;

export interface ZebricekPlayer {
  id: string;
  name: string;
  /** Pořadí v žebříčku (1 = nejvýš). Vychází z pořadí v JSON. */
  seed: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

function slugify(value: string): string {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "hrac"
  );
}

/**
 * Přijme buď pole hráčů, nebo objekt { players: [...] }. Pořadí v JSON je
 * pořadím v žebříčku; volitelný `seed` ho může explicitně přebít.
 */
export function normalizePlayers(raw: unknown): ZebricekPlayer[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.players)
      ? raw.players
      : [];

  const players: ZebricekPlayer[] = [];
  const usedIds = new Set<string>();

  list.forEach((item, index) => {
    if (!isRecord(item)) return;
    const name = textOf(item.name);
    if (!name) return;

    let id = textOf(item.id) || `${slugify(name)}-${index + 1}`;
    while (usedIds.has(id)) id = `${id}-${index + 1}`;
    usedIds.add(id);

    const seed = typeof item.seed === "number" && item.seed > 0 ? item.seed : index + 1;
    players.push({ id, name, seed });
  });

  return players.sort(
    (a, b) => a.seed - b.seed || a.name.localeCompare(b.name, "cs"),
  );
}

const medals = ["🥇", "🥈", "🥉"] as const;

/** Medaile pro první tři místa; ostatní dostanou `undefined`. */
export function medalFor(position: number): string | undefined {
  return medals[position - 1];
}

/** Hráči ze startovního snapshotu v src/data/zebricek.json. */
export function getZebricekPlayers(): ZebricekPlayer[] {
  return normalizePlayers(snapshot);
}
