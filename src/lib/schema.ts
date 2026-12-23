import { site } from "./site";
import { coverOf, reportHref, type Report } from "./reports";
import { tournamentHref, tournamentStart, type Tournament } from "./tournaments";

/** Organizace = komunita Šachy Lysice. Bez adresy, bez otvírací doby – žádný LocalBusiness. */
export const organizaceSchema = {
  "@type": "Organization",
  "@id": `${site.url}/#organizace`,
  name: site.nazev,
  url: `${site.url}/`,
  description: site.popis,
  email: site.email,
  telephone: site.telefon,
  areaServed: {
    "@type": "Place",
    name: "Lysice, okres Blansko",
  },
};

export const webSchema = {
  "@type": "WebSite",
  "@id": `${site.url}/#web`,
  url: `${site.url}/`,
  name: site.nazev,
  inLanguage: "cs",
  publisher: { "@id": `${site.url}/#organizace` },
};

/**
 * Event JSON-LD pro turnaj s pevným datem.
 * Bez data vrací null – schema.org Event startDate vyžaduje a domýšlet se nesmí.
 */
export function eventSchema(turnaj: Tournament) {
  const datum = turnaj.data.date;
  if (!datum) return null;

  const url = `${site.url}${tournamentHref(turnaj)}`;
  const obrazek = turnaj.data.image?.src;
  const start = tournamentStart(turnaj);

  return {
    "@type": "Event",
    "@id": `${url}#event`,
    name: turnaj.data.title,
    description: turnaj.data.lead,
    // S pevným časem začátku posíláme skutečný okamžik v Europe/Prague;
    // bez něj jen datum, aby JSON-LD netvrdil půlnoc jako začátek akce.
    startDate: start ? start.toISOString() : datum.toISOString().slice(0, 10),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    inLanguage: "cs",
    url,
    ...(obrazek ? { image: [`${site.url}${obrazek}`] } : {}),
    ...(turnaj.data.entry?.toLowerCase().includes("zdarma")
      ? { isAccessibleForFree: true }
      : {}),
    location: {
      "@type": "Place",
      name: turnaj.data.venue,
      address: {
        "@type": "PostalAddress",
        streetAddress: turnaj.data.address,
        addressLocality: "Lysice",
        addressCountry: "CZ",
      },
    },
    organizer: {
      "@type": "Person",
      name: "Jozef Mera",
    },
  };
}

/** Article JSON-LD pro stránku reportu. */
export function articleSchema(report: Report) {
  const url = `${site.url}${reportHref(report)}`;
  const cover = coverOf(report);

  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: report.data.title,
    description: report.data.intro,
    datePublished: report.data.date.toISOString(),
    inLanguage: "cs",
    url,
    ...(cover ? { image: [`${site.url}${cover.src}`] } : {}),
    author: { "@type": "Organization", name: site.nazev },
    publisher: { "@id": `${site.url}/#organizace` },
  };
}

/** Zabalí libovolné nody do jednoho @graph bloku. */
export function graph(nody: object[]) {
  return { "@context": "https://schema.org", "@graph": nody };
}
