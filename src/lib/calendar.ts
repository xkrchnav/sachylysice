import { site } from "./site";
import {
  tournamentHref,
  tournamentStart,
  type Tournament,
} from "./tournaments";

/** Textová hodnota podle RFC 5545 (escape čárky, středníku, zpětného lomítka a nových řádků). */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/** Zalomí řádek na maximálně 75 oktetů UTF-8, pokračování začíná mezerou. */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const parts: string[] = [];
  let current = "";
  let bytes = 0;

  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      parts.push(current);
      current = " " + char;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  if (current) parts.push(current);
  return parts.join("\r\n");
}

/** Datum a čas ve formátu UTC pro iCalendar, např. 20270417T080000Z. */
function utcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsDate(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

/**
 * Soubor .ics pro turnaj. S vyplněným startTime je to událost s přesným
 * začátkem (v UTC, aby jí rozuměl každý kalendář); bez něj celodenní.
 */
export function calendarFile(turnaj: Tournament): string {
  const data = turnaj.data;
  const datum = data.date;
  if (!datum) {
    throw new Error(`Turnaj ${turnaj.id} nemá datum, .ics nelze vytvořit.`);
  }

  const url = `${site.url}${tournamentHref(turnaj)}`;
  const start = tournamentStart(turnaj);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sachy Lysice//sachylysice.cz//CS",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-TIMEZONE:Europe/Prague",
    `X-WR-CALNAME:${escapeText(data.title)}`,
    "BEGIN:VEVENT",
    `UID:${turnaj.id}@sachylysice.cz`,
    `DTSTAMP:${utcStamp(new Date())}`,
  ];

  if (start) {
    lines.push(`DTSTART:${utcStamp(start)}`);
  } else {
    lines.push(
      `DTSTART;VALUE=DATE:${icsDate(datum)}`,
      `DTEND;VALUE=DATE:${icsDate(new Date(datum.getTime() + 86_400_000))}`,
    );
  }

  lines.push(
    `SUMMARY:${escapeText(data.title)}`,
    `DESCRIPTION:${escapeText(data.lead)}`,
    `LOCATION:${escapeText(`${data.venue}, ${data.address}`)}`,
    `URL:${url}`,
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  );

  return lines.map(foldLine).join("\r\n") + "\r\n";
}
