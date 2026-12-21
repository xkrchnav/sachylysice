import { getCollection, type CollectionEntry } from "astro:content";
import type { ImageMetadata } from "astro";

export type Report = CollectionEntry<"reports">;

/**
 * Všechny reporty, nejnovější první. Koncepty (`draft: true`) se v produkci
 * schovávají, aby se dal článek připravit dopředu.
 */
export async function getReports(): Promise<Report[]> {
  const reports = await getCollection("reports", ({ data }) =>
    import.meta.env.PROD ? !data.draft : true,
  );

  return reports.sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}

/** Nejnovější report — řídí hlavní blok na homepage. */
export async function getLatestReport(): Promise<Report | undefined> {
  const [latest] = await getReports();
  return latest;
}

/** Reporty, které mají fotky — zdroj pro fotogalerii na homepage. */
export async function getReportsWithGallery(): Promise<Report[]> {
  return (await getReports()).filter((report) => report.data.gallery.length > 0);
}

/** Titulní foto: explicitní `photo`, jinak první foto z galerie. */
export function coverOf(report: Report): ImageMetadata | undefined {
  return report.data.photo ?? report.data.gallery[0]?.src;
}

export function reportHref(report: Report): string {
  return `/reporty/${report.id}/`;
}

const denniFormat = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** 12. prosince 2026 */
export function reportDate(date: Date): string {
  return denniFormat.format(date);
}
