import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { experienceQuery } from "@/lib/living-history";
import { formatBce } from "@/lib/entities";
import { ExperienceView } from "@/components/living-history/ExperienceView";

export const Route = createFileRoute("/living-history/$experienceId")({
  loader: async ({ context, params }) => {
    const e = await context.queryClient.ensureQueryData(experienceQuery(params.experienceId));
    if (!e) throw notFound();
    return { title: e.title, subtitle: e.subtitle };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} — Living History · Throughlines` : "Living History — Throughlines";
    const desc = loaderData?.subtitle ?? "An evidence-led Living History experience in the Throughlines Bronze Age atlas.";
    return { meta: [
      { title }, { name: "description", content: desc },
      { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
    ] };
  },
  component: Page,
  notFoundComponent: () => (
    <div className="living-history min-h-dvh mx-auto max-w-2xl px-6 py-16">
      <p className="font-serif text-xl">This Living History experience isn't published yet.</p>
      <Link to="/" search={{ entity: undefined }} className="mt-4 inline-block text-sm underline">← Back to Atlas</Link>
    </div>
  ),
});

function Page() {
  const { experienceId } = Route.useParams();
  const { data } = useSuspenseQuery(experienceQuery(experienceId));
  if (!data) return null;
  return (
    <div className="living-history min-h-dvh">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-2 px-4 py-4 sm:px-6">
          <Link to="/" search={{ entity: data.entity_id }} className="text-sm text-muted-foreground hover:text-foreground">← Back to Atlas</Link>
          <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Living History</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {data.status !== "published" && (
          <p className="mb-4 rounded-md border border-dashed border-border bg-secondary px-3 py-2 text-xs text-muted-foreground">
            Draft preview — visible only in the editor preview, not on the published site.
          </p>
        )}
        <h1 className="text-3xl leading-tight sm:text-4xl">{data.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {data.subtitle && <>{data.subtitle} · </>}{data.region_label} · {formatBce(data.start_year_bce, data.end_year_bce)}
        </p>
        <ExperienceView experience={data} />
      </main>
    </div>
  );
}
