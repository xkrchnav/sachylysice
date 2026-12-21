import snapshot from "../data/zebricek.json";

/**
 * Nastavení lysického žebříčku na jednom místě.
 *
 * Žebříček je zatím záměrně jednoduchý startovní rebrík: žádné formuláře,
 * žádné napojení na externí sheet. Hráče a jejich startovní pořadí upravuj
 * v src/data/zebricek.json. Až bude potřeba další krok (výzvy, výsledky,
 * online profily), doplní se postupně podle zájmu.
 */
export const zebricek = {
  clubEmail: "info@sachylysice.cz",
  lichessTeamUrl: "https://lichess.org/team/sachy-lysice",
  currentSeason: "Jaro 2027",
} as const;

export interface ZebricekPlayer {
  id: string;
  name: string;
  lichess: string;
  chesscom: string;
  games: number;
  seasonPoints: number;
  totalPoints: number;
  /** Startovní pořadí podle posledních turnajů (1 = nejvýš). */
  seed: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const numberOf = (value: unknown): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;
  const parsed = Number(value.trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
};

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
 * Přijme buď pole hráčů, nebo objekt { players: [...] }.
 * Pořadí: body za sezónu sestupně, historické body sestupně, startovní seed
 * vzestupně, jméno. Když jsou všechny body nulové, rozhoduje tedy seed
 * (nebo pořadí v JSON, pokud seed chybí).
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

    const rawSeed = numberOf(item.seed);

    players.push({
      id,
      name,
      lichess: textOf(item.lichess),
      chesscom: textOf(item.chesscom),
      games: Math.max(0, Math.round(numberOf(item.games))),
      seasonPoints: numberOf(item.seasonPoints),
      totalPoints: numberOf(item.totalPoints),
      seed: rawSeed > 0 ? rawSeed : index + 1,
    });
  });

  return players.sort(
    (a, b) =>
      b.seasonPoints - a.seasonPoints ||
      b.totalPoints - a.totalPoints ||
      a.seed - b.seed ||
      a.name.localeCompare(b.name, "cs"),
  );
}

export function lichessUrl(username: string): string {
  if (/^https?:\/\//i.test(username)) return username;
  return `https://lichess.org/@/${encodeURIComponent(username.replace(/^@+/, ""))}`;
}

export function chesscomUrl(username: string): string {
  if (/^https?:\/\//i.test(username)) return username;
  return `https://www.chess.com/member/${encodeURIComponent(username.replace(/^@+/, ""))}`;
}

const medals = ["🥇", "🥈", "🥉"] as const;

/** Medaile pro první tři místa; ostatní dostanou `undefined`. */
export function medalFor(position: number): string | undefined {
  return medals[position - 1];
}

const pointsFormat = new Intl.NumberFormat("cs-CZ", {
  maximumFractionDigits: 2,
});

/** Body česky: celá čísla bez desetinné části, zlomky s čárkou. */
export function formatPoints(value: number): string {
  return pointsFormat.format(value);
}

/** Hráči ze startovního snapshotu v src/data/zebricek.json. */
export function getZebricekPlayers(): ZebricekPlayer[] {
  return normalizePlayers(snapshot);
}
