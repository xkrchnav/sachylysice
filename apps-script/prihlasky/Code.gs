/**
 * Přihlášky na turnaje Šachů Lysice → Google Sheets.
 *
 * Skript patří do tabulky s připravenými sloupci (Extensions → Apps Script).
 * Návod k nasazení je v README.md vedle tohoto souboru.
 *
 * Webová aplikace přijímá POST z https://sachylysice.cz:
 *   - z JavaScriptu: JSON s Content-Type text/plain (bez CORS preflightu),
 *   - bez JavaScriptu: klasický HTML formulář (application/x-www-form-urlencoded).
 * GET jen ověří, že adresa běží; žádná data z tabulky nečte ani nevrací.
 */

/**
 * List s přihláškami. Když se takový list nenajde (nebo se přejmenuje),
 * skript projde všechny listy a použije ten, jehož prvních sedm hlaviček sedí.
 */
var SHEET_NAME = "Prihlasky";

var TIME_ZONE = "Europe/Prague";
var WEB_URL = "https://sachylysice.cz/";
var CONTACT_EMAIL = "info@sachylysice.cz";

/**
 * Přesné názvy a pořadí prvních sedmi sloupců. Sloupce napravo (Stav, Hrac_ID,
 * Verejne_Jmeno apod.) skript ignoruje a nikdy do nich nezapisuje.
 */
var HEADERS = [
  "Datum",
  "Turnaj",
  "Zadane_Jmeno",
  "Zadany_Email",
  "Zadany_Telefon",
  "Zadany_Nick",
  "Souhlas_GDPR",
];

var MAX_LENGTHS = {
  turnaj: 160,
  jmeno: 120,
  email: 254,
  telefon: 40,
  nick: 80,
};

/** Tituly a přívlastky, které se do automatické přezdívky nepočítají. */
var TITULY = {
  ing: true,
  mgr: true,
  mudr: true,
  judr: true,
  phdr: true,
  rndr: true,
  bc: true,
  bca: true,
  dis: true,
  csc: true,
  dr: true,
  prof: true,
  doc: true,
  mba: true,
  phd: true,
  dba: true,
  ml: true,
  st: true,
  mladsi: true,
  starsi: true,
  jun: true,
  sen: true,
};

function doGet() {
  return htmlPage_(
    "Přihlášky fungují",
    "Přihlášky fungují",
    "Tato adresa slouží k odesílání přihlášek z webu sachylysice.cz.",
    false
  );
}

function doPost(e) {
  var json = isJsonRequest_(e);

  try {
    var payload = readPayload_(e);
    if (!payload) {
      return response_(json, { ok: false, error: "invalid" });
    }

    // Skryté pole pro roboty. Člověk ho nevidí, formulář ho nechává prázdné.
    if (clean_(payload.web, 200)) {
      return response_(json, { ok: true });
    }

    var nick = saveRegistration_(payload);
    return response_(json, { ok: true, nick: nick });
  } catch (err) {
    console.error(
      "Přihlášku se nepodařilo uložit: " + (err && err.stack ? err.stack : err)
    );
    return response_(json, {
      ok: false,
      error: err && err.code ? err.code : "server",
    });
  }
}

function isJsonRequest_(e) {
  var type = (e && e.postData && e.postData.type) || "";
  return (
    type.indexOf("text/plain") === 0 ||
    type.indexOf("application/json") === 0
  );
}

function readPayload_(e) {
  var raw = e && e.postData && e.postData.contents;

  if (raw && raw.charAt(0) === "{") {
    try {
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  return (e && e.parameter) || {};
}

function saveRegistration_(payload) {
  var turnaj = required_(payload.turnaj, "turnaj", "invalid_turnaj");
  var jmeno = required_(payload.jmeno, "jmeno", "invalid_name");
  var email = required_(payload.email, "email", "invalid_email");
  var telefon = required_(payload.telefon, "telefon", "invalid_phone");
  var nickOdHrace = clean_(payload.nick, MAX_LENGTHS.nick);

  if (!nickKey_(jmeno)) {
    fail_("invalid_name");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail_("invalid_email");
  }

  var digits = telefon.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) {
    fail_("invalid_phone");
  }

  if (!isConsent_(payload.souhlas)) {
    fail_("missing_consent");
  }

  if (nickOdHrace && !nickKey_(nickOdHrace)) {
    fail_("invalid_nick");
  }

  // Token posílá formulář. Chrání proti dvojímu uložení, když se první
  // požadavek na serveru zpracoval, ale prohlížeč nedostal odpověď.
  var token = clean_(payload.token, 100);
  var cacheKey = /^[A-Za-z0-9_-]{8,100}$/.test(token)
    ? "prihlaska:v2:" + token
    : null;
  var cache = CacheService.getScriptCache();

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (cacheKey) {
      var ulozenyNick = cache.get(cacheKey);
      if (ulozenyNick) return ulozenyNick;
    }

    var sheet = getSheet_();
    var pouzite = usedNicks_(sheet);
    var zeZebricku = webNicks_(payload);
    for (var z = 0; z < zeZebricku.length; z++) {
      var webKey = nickKey_(zeZebricku[z]);
      if (webKey) pouzite[webKey] = true;
    }

    var nick;

    if (nickOdHrace) {
      // Vlastní přezdívka se nikdy nemění potichu. Když je obsazená, hráč
      // dostane jasnou zprávu a může zvolit jinou (nebo pole nechat prázdné).
      if (pouzite[nickKey_(nickOdHrace)]) {
        fail_("nick_taken");
      }
      nick = nickOdHrace;
    } else {
      // Prázdné pole = křestní jméno + iniciála příjmení. Při kolizi se
      // přidá pořadové číslo, takže přezdívka zůstane vždy jedinečná.
      nick = freeNick_(navrhNicku_(jmeno), pouzite);
    }

    var row = sheet.getLastRow() + 1;
    var range = sheet.getRange(row, 1, 1, HEADERS.length);

    // Všechno jako text: telefon nezačne mínusem a jméno/přezdívka s "=" se
    // nevyhodnotí jako vzorec.
    range.setNumberFormat("@");
    range.setValues([
      [
        Utilities.formatDate(new Date(), TIME_ZONE, "yyyy-MM-dd HH:mm:ss"),
        turnaj,
        jmeno,
        email,
        telefon,
        nick,
        "Ano",
      ],
    ]);

    if (cacheKey) {
      cache.put(cacheKey, nick, 21600);
    }
    return nick;
  } finally {
    lock.releaseLock();
  }
}

/** Vrátí seznam už použitých veřejných jmen ze sloupců Zadany_Nick a Verejne_Jmeno. */
function usedNicks_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return {};

  var lastColumn = sheet.getLastColumn();
  var header = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  var columns = [];

  for (var c = 0; c < header.length; c++) {
    var nazev = String(header[c]).trim();
    if (nazev === "Zadany_Nick" || nazev === "Verejne_Jmeno") {
      columns.push(c);
    }
  }

  var used = {};
  if (!columns.length) return used;

  var values = sheet.getRange(2, 1, lastRow - 1, lastColumn).getDisplayValues();
  for (var r = 0; r < values.length; r++) {
    for (var i = 0; i < columns.length; i++) {
      var key = nickKey_(values[r][columns[i]]);
      if (key) used[key] = true;
    }
  }
  return used;
}

/**
 * Jména, která jsou právě v žebříčku na webu. Formulář je posílá jako skryté
 * pole `obsazena` (veřejný seznam z /zebricek/), aby se nová přezdívka
 * neshodovala ani se stávajícím hráčem, který v tabulce přihlášek není.
 */
function webNicks_(payload) {
  var raw = payload.obsazena;

  if (Object.prototype.toString.call(raw) === "[object Array]") {
    return raw.slice(0, 1000);
  }
  if (typeof raw !== "string" || raw.length > 20000) return [];

  try {
    var parsed = JSON.parse(raw);
    return Object.prototype.toString.call(parsed) === "[object Array]"
      ? parsed.slice(0, 1000)
      : [];
  } catch (err) {
    return [];
  }
}

/** "Jan Novák" → "Jan N."; tituly a přívlastky typu Ing., ml. se přeskočí. */
function navrhNicku_(jmeno) {
  var slova = clean_(jmeno, 200).split(" ").filter(function (slovo) {
    return !!slovo;
  });
  var bezTitulu = [];

  for (var i = 0; i < slova.length; i++) {
    if (!TITULY[nickKey_(slova[i])]) bezTitulu.push(slova[i]);
  }

  var jmena = bezTitulu.length ? bezTitulu : slova;
  if (!jmena.length) return "";

  var krestni = jmena[0];
  var prvni = krestni.charAt(0).toUpperCase() + krestni.slice(1);
  if (jmena.length === 1) return prvni;

  var prijmeni = jmena[jmena.length - 1];
  return prvni + " " + prijmeni.charAt(0).toUpperCase() + ".";
}

function freeNick_(zaklad, used) {
  if (!used[nickKey_(zaklad)]) return zaklad;

  for (var cislo = 2; cislo < 10000; cislo++) {
    var kandidat = zaklad + " " + cislo;
    if (!used[nickKey_(kandidat)]) return kandidat;
  }

  fail_("nick_taken");
}

/**
 * Klíč pro porovnávání přezdívek: bez diakritiky, velikosti písmen,
 * interpunkce a přebytečných mezer. Stejný algoritmus je v src/lib/prezdivka.ts.
 */
function nickKey_(value) {
  return String(value == null ? "" : value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    fail_("not_bound");
  }

  var preferred = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : null;
  var all = ss.getSheets();
  var candidates = [];

  if (preferred) candidates.push(preferred);
  for (var i = 0; i < all.length; i++) {
    if (all[i] !== preferred) candidates.push(all[i]);
  }

  // Nejdřív přesný název SHEET_NAME, pak kterýkoli list, jehož prvních sedm
  // hlaviček sedí. Díky tomu nevadí přejmenování ani sloupce navíc vpravo.
  for (var j = 0; j < candidates.length; j++) {
    if (!headerMismatch_(candidates[j])) return candidates[j];
  }

  var fallback = preferred || all[0];
  var detail = fallback
    ? headerMismatch_(fallback)
    : "Tabulka nemá žádný list.";
  var error = new Error(
    "Přihlášky nelze zapsat. Čekám list '" +
      SHEET_NAME +
      "' s hlavičkou " +
      HEADERS.join(" | ") +
      ". " +
      detail +
      " Nalezené listy: " +
      all
        .map(function (list) {
          return list.getName();
        })
        .join(", ")
  );
  error.code = "sheet_mismatch";
  throw error;
}

/** Vrátí popis prvního nesouhlasného sloupce, nebo prázdný řetězec. */
function headerMismatch_(sheet) {
  var header = sheet
    .getRange(1, 1, 1, HEADERS.length)
    .getDisplayValues()[0];

  for (var i = 0; i < HEADERS.length; i++) {
    if (String(header[i]).trim() !== HEADERS[i]) {
      return (
        "V listu '" +
        sheet.getName() +
        "', buňce " +
        sheet.getRange(1, i + 1).getA1Notation() +
        " čekám '" +
        HEADERS[i] +
        "', ale je tam '" +
        header[i] +
        "'."
      );
    }
  }

  return "";
}

/**
 * Ruční kontrola po vložení kódu: v editoru Apps Scriptu vyber tuto funkci
 * a klikni na Spustit. Do protokolu vypíše, který list se použije.
 */
function zkontrolujNastaveni() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    console.error("Skript není navázaný na tabulku.");
    return;
  }

  console.log(
    "Nalezené listy: " +
      ss
        .getSheets()
        .map(function (list) {
          return list.getName();
        })
        .join(", ")
  );

  try {
    var sheet = getSheet_();
    console.log(
      "POUŽITÝ LIST: " +
        sheet.getName() +
        " | řádků: " +
        sheet.getLastRow() +
        " | sloupců: " +
        sheet.getLastColumn()
    );
    console.log(
      "Hlavička: " +
        sheet
          .getRange(1, 1, 1, sheet.getLastColumn())
          .getDisplayValues()[0]
          .join(" | ")
    );
  } catch (err) {
    console.error(err.message);
    throw err;
  }
}

function required_(value, key, code) {
  var result = clean_(value, MAX_LENGTHS[key]);
  if (!result) fail_(code);
  return result;
}

/** Převede na text, sjednotí bílé znaky a zkrátí na rozumnou délku. */
function clean_(value, maxLength) {
  var text = String(value == null ? "" : value)
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, maxLength);
}

function isConsent_(value) {
  if (value === true) return true;
  var text = String(value == null ? "" : value)
    .trim()
    .toLowerCase();
  return text === "ano" || text === "true" || text === "on" || text === "1";
}

function fail_(code) {
  var error = new Error(code);
  error.code = code;
  throw error;
}

function response_(json, result) {
  if (json) {
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(
      ContentService.MimeType.JSON
    );
  }

  if (result.ok) {
    var zprava =
      "Těšíme se na vás na turnaji. Kdyby bylo potřeba něco doplnit, ozveme se.";
    if (result.nick) {
      zprava = "V žebříčku se objevíte jako " + result.nick + ". " + zprava;
    }
    return htmlPage_(
      "Děkujeme",
      "Děkujeme, přihláška dorazila.",
      zprava,
      false
    );
  }

  return htmlPage_(
    "Přihlášku se nepodařilo odeslat",
    "Přihlášku se nepodařilo odeslat",
    errorMessage_(result.error) +
      " Zkuste to prosím znovu, nebo nám napište na " +
      CONTACT_EMAIL +
      ".",
    true
  );
}

function errorMessage_(code) {
  switch (code) {
    case "invalid_email":
      return "Zkontrolujte prosím e-mailovou adresu.";
    case "invalid_phone":
      return "Zkontrolujte prosím telefonní číslo.";
    case "invalid_name":
      return "Doplňte prosím jméno a příjmení.";
    case "invalid_nick":
      return "Zadejte přezdívku, nebo pole nechte prázdné.";
    case "nick_taken":
      return "Tuhle přezdívku už někdo používá. Zvolte jinou, nebo pole nechte prázdné.";
    case "invalid_turnaj":
      return "Nepodařilo se určit turnaj.";
    case "missing_consent":
      return "Bez souhlasu se zpracováním údajů není možné přihlášku uložit.";
    default:
      return "Něco se pokazilo při ukládání přihlášky.";
  }
}

function htmlPage_(title, heading, text, isError) {
  var accent = isError ? "#57381f" : "#1c6b2f";
  var html =
    '<!doctype html><html lang="cs"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="robots" content="noindex">' +
    "<title>" +
    escapeHtml_(title) +
    " | Šachy Lysice</title>" +
    "<style>" +
    "body{margin:0;background:#faf8f2;color:#221b14;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6}" +
    ".wrap{max-width:34rem;margin:0 auto;padding:3rem 1.25rem}" +
    ".brand{font-weight:600;color:#57381f;margin:0 0 2rem}" +
    "h1{font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:clamp(2rem,6vw,2.75rem);line-height:1.05;letter-spacing:-.015em;margin:0 0 1rem}" +
    "p{margin:0 0 1rem}" +
    ".rule{height:1px;background:#e0d8c8;border:0;margin:2rem 0}" +
    "a{color:" +
    accent +
    ";font-weight:600;text-underline-offset:.16em}" +
    "</style></head><body><main class=\"wrap\">" +
    '<p class="brand">Šachy Lysice</p>' +
    "<h1>" +
    escapeHtml_(heading) +
    "</h1>" +
    "<p>" +
    escapeHtml_(text) +
    "</p>" +
    '<hr class="rule">' +
    '<p><a href="' +
    WEB_URL +
    '">Zpět na web</a></p>' +
    "</main></body></html>";

  return HtmlService.createHtmlOutput(html).setTitle(
    title + " | Šachy Lysice"
  );
}

function escapeHtml_(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
