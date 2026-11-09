import { createFileRoute, Link, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { entityQuery } from "@/lib/entities";
import { EntityDetail } from "@/components/explorer/EntityDetail";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/entity/$id")({
  loader: async ({ context, params }) => {
    const e = await context.queryClient.ensureQueryData(entityQuery(params.id));
    if (!e) throw notFound();
    return { name: e.canonical_name, notes: e.notes };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} — Throughlines` : "Entity — Throughlines";
    const desc = loaderData?.notes ?? "Bronze Age entity record in the Throughlines explorer.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: EntityPage,
  errorComponent: EntityError,
  notFoundComponent: () => {
    const { id } = Route.useParams();
    return (
      <Shell>
        <p className="font-serif text-xl">No entity with ID “{id}”.</p>
      </Shell>
    );
  },
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <Link to="/" search={{ entity: undefined }} className="text-sm text-muted-foreground hover:text-foreground">
            ← <span className="font-serif text-base text-foreground">Throughlines</span> · Bronze Age Explorer
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">{children}</main>
    </div>
  );
}

function EntityError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Shell>
      <p>This entity could not load. {error instanceof Error ? error.message : ""}</p>
      <Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </Shell>
  );
}

function EntityPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(entityQuery(id));
  return <Shell>{data && <EntityDetail entity={data} showSources />}</Shell>;
}
