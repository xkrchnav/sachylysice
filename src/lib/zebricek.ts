import snapshot from "../data/zebricek.json";

/**
 * Nastavení lysického žebříčku na jednom místě.
 *
 * Žebříček je pohodová přelízačka pro Lysice a okolí: pořadí se mění podle
 * odehraných výzev. Výchozí pořadí je v src/data/zebricek.json — upravuj
 * ho tam (pořadí řádků = pořadí v žebříčku). Volitelné `matches` drží dvojice
 * jmen, které se právě hrají; pořadí v poli = pořadí na stránce.
 */
export const zebricek = {
  clubEmail: "info@sachylysice.cz",
  lichessTeamUrl: "https://lichess.org/team/sachy-lysice",
} as const;

export interface ZebricekPlayer {
  id: string;
  name: string;
}

export interface ZebricekMatch {
  first: ZebricekPlayer;
  second: ZebricekPlayer;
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
 * Přijme buď pole jmen, nebo objekt { players: [...] }. Pořadí v JSON je
 * pořadím v žebříčku.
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
    const name = textOf(item);
    if (!name) return;

    let id = `${slugify(name)}-${index + 1}`;
    while (usedIds.has(id)) id = `${id}-${index + 1}`;
    usedIds.add(id);

    players.push({ id, name });
  });

  return players;
}

/**
 * Načte dvojice z `matches` a ověří, že obě jména přesně odpovídají hráčům
 * v žebříčku. Chybný zápis schválně zastaví build s jasnou chybou.
 */
export function normalizeMatches(
  raw: unknown,
  players: ZebricekPlayer[],
): ZebricekMatch[] {
  const list = isRecord(raw) && Array.isArray(raw.matches) ? raw.matches : [];
  const byName = new Map(players.map((player) => [player.name, player]));

  return list.map((item, index) => {
    if (!Array.isArray(item) || item.length !== 2) {
      throw new Error(
        `zebricek.json: matches[${index}] musí být dvojice jmen, např. ["Jan N.", "Petr S."].`,
      );
    }

    const first = byName.get(textOf(item[0]));
    const second = byName.get(textOf(item[1]));
    if (!first || !second) {
      const missing = item
        .filter((value) => !byName.has(textOf(value)))
        .map((value) => `"${textOf(value)}"`)
        .join(", ");
      throw new Error(
        `zebricek.json: matches[${index}] obsahuje neznámého hráče: ${missing}.`,
      );
    }
    if (first.id === second.id) {
      throw new Error(
        `zebricek.json: matches[${index}] obsahuje stejného hráče dvakrát.`,
      );
    }

    return { first, second };
  });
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

/** Aktuální dvojice z `matches` v src/data/zebricek.json. */
export function getZebricekMatches(players: ZebricekPlayer[]): ZebricekMatch[] {
  return normalizeMatches(snapshot, players);
}
