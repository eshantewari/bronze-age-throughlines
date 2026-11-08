import { createFileRoute, useNavigate, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { EMPTY_FILTERS, entitiesQuery, filterEntities, type Filters } from "@/lib/entities";
import { EntityCard } from "@/components/explorer/EntityCard";
import { FilterRail } from "@/components/explorer/FilterRail";
import { EntityDetail } from "@/components/explorer/EntityDetail";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { entity?: string } => ({
    entity: typeof s.entity === "string" ? s.entity : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Throughlines — Bronze Age Explorer" },
      {
        name: "description",
        content:
          "Explore Bronze Age languages, archaeological cultures, societies, historical populations and contested umbrella terms.",
      },
      { property: "og:title", content: "Throughlines — Bronze Age Explorer" },
      {
        property: "og:description",
        content: "An evidence-aware explorer that keeps languages, cultures, societies and populations distinct.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(entitiesQuery()),
  component: Explorer,
  errorComponent: LoadError,
  notFoundComponent: () => <p className="p-10">Nothing here.</p>,
});

function LoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-10">
      <p>The explorer could not load. {error instanceof Error ? error.message : ""}</p>
      <Button className="mt-4" onClick={() => { router.invalidate(); reset(); }}>Try again</Button>
    </div>
  );
}

function Explorer() {
  const { data: entities } = useSuspenseQuery(entitiesQuery());
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const { entity: selectedId } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const results = useMemo(() => filterEntities(entities, filters), [entities, filters]);
  const selected = entities.find((e) => e.id === selectedId) ?? null;
  const open = (id?: string) => navigate({ search: { entity: id }, replace: !!selectedId && !!id });

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Bronze Age Explorer</p>
          <h1 className="mt-1 text-4xl tracking-tight md:text-5xl">Throughlines</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Explore languages, archaeological cultures, societies, historical populations, and contested umbrella
            terms across the Bronze Age.
          </p>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-10 px-6 py-8 lg:px-10">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-8">
            <FilterRail filters={filters} onChange={setFilters} />
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {results.length} of {entities.length} entities
            </p>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <SlidersHorizontal className="mr-1.5 h-4 w-4" /> Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 overflow-y-auto bg-background">
                <SheetTitle className="mb-6">Filters</SheetTitle>
                <FilterRail filters={filters} onChange={setFilters} />
              </SheetContent>
            </Sheet>
          </div>

          {results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((e) => (
                <EntityCard key={e.id} entity={e} onOpen={open} active={e.id === selectedId} />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border px-6 py-12 text-center">
              <p className="font-serif text-lg">No entities match these filters.</p>
              <Button variant="link" onClick={() => setFilters(EMPTY_FILTERS)}>Reset filters</Button>
            </div>
          )}
        </main>
      </div>

      <Sheet open={!!selectedId} onOpenChange={(o) => !o && open(undefined)}>
        <SheetContent side="right" className="w-full overflow-y-auto bg-background p-6 sm:max-w-xl sm:p-8">
          <SheetTitle className="sr-only">{selected?.canonical_name ?? "Entity"}</SheetTitle>
          {selected ? (
            <>
              <EntityDetail entity={selected} />
              <Link
                to="/entity/$id"
                params={{ id: selected.id }}
                className="mt-8 inline-block text-sm text-primary underline-offset-4 hover:underline"
              >
                Open shareable page →
              </Link>
            </>
          ) : (
            <MissingEntity id={selectedId} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function MissingEntity({ id }: { id?: string }) {
  useQuery({ ...entitiesQuery(), enabled: false });
  return <p className="text-sm text-muted-foreground">No entity found with ID {id}.</p>;
}
