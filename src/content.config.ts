import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

/**
 * Turnajové reporty — jeden soubor = jeden článek.
 * Slug (a tím i URL) vychází z názvu souboru, viz AGENTS.md §5.1.
 */
const reports = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/reports" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      intro: z.string(),
      /** Titulní foto; když chybí, použije se první foto z galerie. */
      photo: image().optional(),
      /** Lidsky čitelný název akce do meta řádku. */
      tournament: z.string().optional(),
      /** true = skryté v produkčním buildu. */
      draft: z.boolean().default(false),
      /** Fotky do reportu a do přehledu fotek na homepage. */
      gallery: z
        .array(
          z.object({
            src: image(),
            alt: z.string().default(""),
          }),
        )
        .default([]),
    }),
});

/**
 * Turnaje — data o akcích, ze kterých homepage skládá hero banner.
 * Jeden JSON soubor = jeden turnaj, viz AGENTS.md §5.2.
 */
const tournaments = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/content/tournaments" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      status: z.enum(["upcoming", "past"]).default("upcoming"),
      /** null = termín ještě není určen; vždy jej doplň s dateNote. */
      date: z.coerce.date().nullable().optional(),
      dateNote: z.string(),
      time: z.string().optional(),
      /** Pevný čas začátku ve formátu HH:MM (Europe/Prague) pro .ics a JSON-LD. */
      startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Čas začátku musí být ve formátu HH:MM")
        .optional(),
      venue: z.string(),
      address: z.string(),
      entry: z.string().optional(),
      capacity: z.string().optional(),
      tempo: z.string().optional(),
      system: z.string().optional(),
      lead: z.string(),
      /** true = na stránce turnaje se ukáže online přihláška (vyžaduje PUBLIC_PRIHLASKY_ENDPOINT). */
      registration: z.boolean().default(false),
      ctaLabel: z.string().default("Chci hrát"),
      ctaHref: z.string(),
      secondaryCtaLabel: z.string().optional(),
      secondaryCtaHref: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().default(""),
      imageCaption: z.string().optional(),
    }),
});

export const collections = { reports, tournaments };
