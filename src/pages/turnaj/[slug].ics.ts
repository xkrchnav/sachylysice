import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { calendarFile } from "../../lib/calendar";
import type { Tournament } from "../../lib/tournaments";

export const getStaticPaths = (async () => {
  const turnaje = await getCollection(
    "tournaments",
    ({ data }) => data.date instanceof Date,
  );
  return turnaje.map((turnaj) => ({
    params: { slug: turnaj.id },
    props: { turnaj },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ turnaj: Tournament }> = ({ props }) => {
  const { turnaj } = props;
  return new Response(calendarFile(turnaj), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${turnaj.id}.ics"`,
    },
  });
};
