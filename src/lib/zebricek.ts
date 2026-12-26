import snapshot from "../data/zebricek.json";

/**
 * Nastavení lysického žebříčku na jednom místě.
 *
 * Žebříček je pohodová přelízačka pro Lysice a okolí: pořadí se mění podle
 * odehraných výzev. Výchozí pořadí je v src/data/zebricek.json — upravuj
 * ho tam (pořadí řádků = pořadí v žebříčku). U každého hráče se ukládá
 * poslední změna pozice a celkový počet odehraných zápasů. Volitelné
 * `matches` drží dvojice jmen, které se právě hrají, a datum začátku výzvy;
 * pořadí v poli = pořadí na stránce.
 */
export const zebricek = {
  clubEmail: "info@sachylysice.cz",
  lichessTeamUrl: "https://lichess.org/team/sachy-lysice",
} as const;

export interface ZebricekPlayer {
  id: string;
  name: string;
  /** Poslední změna pozice: kladná = postup, záporná = pokles, 0 = bez změny. */
  positionChange: number;
  /** Celkový počet odehraných zápasů v žebříčku. */
  matchesPlayed: number;
}

export interface ZebricekMatch {
  first: ZebricekPlayer;
  second: ZebricekPlayer;
  /** Datum začátku výzvy ve formátu YYYY-MM-DD. */
  startedAt: string;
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

function readPositionChange(value: unknown, path: string): number {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(
      `zebricek.json: ${path}.positionChange musí být celé číslo (kladné = postup, záporné = pokles).`,
    );
  }
  // JSON může obsahovat -0; v UI i datech ji sjednotíme na 0.
  return value === 0 ? 0 : value;
}

function readMatchesPlayed(value: unknown, path: string): number {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      `zebricek.json: ${path}.matchesPlayed musí být nezáporné celé číslo.`,
    );
  }
  return value;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Přečte datum začátku výzvy ve formátu YYYY-MM-DD. */
function readStartedAt(value: unknown, path: string): string {
  const text = textOf(value);
  const match = ISO_DATE.exec(text);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    ) {
      return text;
    }
  }

  throw new Error(
    `zebricek.json: ${path}.startedAt musí být platné datum ve formátu YYYY-MM-DD, např. "2026-12-26".`,
  );
}

/**
 * Přijme objekt { players: [...] } s hráči jako objekty, případně pole jmen
 * (starší zápis, posun i zápasy se doplní nulou). Pořadí v JSON je pořadím
 * v žebříčku. Neplatné číselné údaje schválně zastaví build.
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
    let name = "";
    let positionChange = 0;
    let matchesPlayed = 0;

    if (typeof item === "string") {
      name = item.trim();
    } else if (isRecord(item)) {
      name = textOf(item.name);
      positionChange = readPositionChange(
        item.positionChange,
        `players[${index}]`,
      );
      matchesPlayed = readMatchesPlayed(
        item.matchesPlayed,
        `players[${index}]`,
      );
    }

    if (!name) return;

    let id = `${slugify(name)}-${index + 1}`;
    while (usedIds.has(id)) id = `${id}-${index + 1}`;
    usedIds.add(id);

    players.push({ id, name, positionChange, matchesPlayed });
  });

  return players;
}

/**
 * Načte rozehrané partie z `matches` a ověří, že obě jména přesně odpovídají
 * hráčům v žebříčku a že je vyplněné datum začátku výzvy. Chybný zápis schválně
 * zastaví build s jasnou chybou.
 */
export function normalizeMatches(
  raw: unknown,
  players: ZebricekPlayer[],
): ZebricekMatch[] {
  const list = isRecord(raw) && Array.isArray(raw.matches) ? raw.matches : [];
  const byName = new Map(players.map((player) => [player.name, player]));

  return list.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(
        `zebricek.json: matches[${index}] musí být objekt { "first": "Jan N.", "second": "Petr S.", "startedAt": "2026-12-26T10:18" }.`,
      );
    }

    const first = byName.get(textOf(item.first));
    const second = byName.get(textOf(item.second));
    if (!first || !second) {
      const missing = [
        !first ? textOf(item.first) : "",
        !second ? textOf(item.second) : "",
      ]
        .filter(Boolean)
        .map((name) => `"${name}"`)
        .join(", ");
      throw new Error(
        `zebricek.json: matches[${index}] obsahuje neznámého nebo chybějícího hráče: ${missing || "(neuvedeno)"}.`,
      );
    }
    if (first.id === second.id) {
      throw new Error(
        `zebricek.json: matches[${index}] obsahuje stejného hráče dvakrát.`,
      );
    }

    return {
      first,
      second,
      startedAt: readStartedAt(item.startedAt, `matches[${index}]`),
    };
  });
}

const medals = ["🥇", "🥈", "🥉"] as const;

/** Medaile pro první tři místa; ostatní dostanou `undefined`. */
export function medalFor(position: number): string | undefined {
  return medals[position - 1];
}

/** Český popis poslední změny pozice (i pro čtečky obrazovky). */
export function positionChangeLabel(change: number): string {
  if (change === 0) return "Bez změny";
  const places = Math.abs(change);
  const noun =
    places === 1 ? "místo" : places >= 2 && places <= 4 ? "místa" : "míst";
  return change > 0
    ? `Stoupl o ${places} ${noun}`
    : `Klesl o ${places} ${noun}`;
}

/** Datum začátku výzvy na české zobrazení, např. „26. 12. 2026“. */
export function matchStartedLabel(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate);
  if (!match) return isoDate;
  return `${Number(match[3])}. ${Number(match[2])}. ${match[1]}`;
}

/** Hráči ze startovního snapshotu v src/data/zebricek.json. */
export function getZebricekPlayers(): ZebricekPlayer[] {
  return normalizePlayers(snapshot);
}

/** Aktuální dvojice z `matches` v src/data/zebricek.json. */
export function getZebricekMatches(players: ZebricekPlayer[]): ZebricekMatch[] {
  return normalizeMatches(snapshot, players);
}
