import { tournamentHref, type Tournament } from "./tournaments";

/**
 * Adresa nasazené webové aplikace Google Apps Script, která zapisuje přihlášky
 * do Google Sheets. Nastavuje se přes PUBLIC_PRIHLASKY_ENDPOINT v `.env`
 * (případně jako proměnná GitHub Actions). Prázdná hodnota = formulář je
 * vypnutý a „Chci hrát“ použije záložní odkaz z turnajového JSONu.
 */
export const prihlaskyEndpoint = (
  (import.meta.env.PUBLIC_PRIHLASKY_ENDPOINT as string | undefined) ?? ""
).trim();

/** Online přihláška je zapnutá, jen když ji turnaj povoluje a je co kam posílat. */
export function registrationOpen(turnaj: Tournament): boolean {
  return turnaj.data.registration && prihlaskyEndpoint !== "";
}

/**
 * Kam vede „Chci hrát“: na formulář, když je zapnutý, jinak na záložní
 * `ctaHref` (např. e-mail nebo SMS).
 */
export function registrationHref(turnaj: Tournament): string {
  return registrationOpen(turnaj)
    ? `${tournamentHref(turnaj)}#prihlaska`
    : turnaj.data.ctaHref;
}
