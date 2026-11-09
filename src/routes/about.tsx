import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — THROUGHlines" },
      {
        name: "description",
        content:
          "THROUGHlines is a visual atlas of movement, interaction, and historical change across the Bronze Age — an amateur, evidence-aware project.",
      },
      { property: "og:title", content: "About — THROUGHlines" },
      {
        property: "og:description",
        content:
          "A transparent, evidence-aware way to explore an interconnected ancient world across maps, timelines, and disciplines.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://bronzeagethroughlines.dev/about" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://bronzeagethroughlines.dev/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <main className="atlas-panel w-full max-w-2xl rounded-md border border-border bg-glass shadow-atlas-panel backdrop-blur-md">
        <div className="border-b border-border px-6 pb-4 pt-6 sm:px-10 sm:pt-8">
          <p className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">
            THROUGH<span className="italic">lines</span>
          </p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Bronze Age atlas · About
          </p>
        </div>
        <div className="space-y-5 px-6 py-6 text-[15px] leading-relaxed sm:px-10 sm:py-8">
          <p>
            THROUGHlines is a visual atlas of movement, interaction, and historical change across the
            Bronze Age. The Bronze Age lasted from 3300 BCE to about 1200 BCE, with some Bronze Age
            cultures lasting until 500 BCE. It brings together societies, historical populations,
            languages, archaeological cultures, contact, and movement on one map so users can see how
            different parts of the ancient world overlapped and changed through time.
          </p>
          <p>
            We got inspired to better understand Bronze Age history after watching the Odyssey and
            listening to a rendition of the Mahabharata this summer. Both epics are dated to the Bronze
            Age, and tell the story of a war that ended the world as the people of the time knew it —
            likely timed around the Bronze Age collapse at the turn of the first millennium BCE. There
            are so many parallels between the tales, which got us thinking: where did the stories come
            from? What did the world look like at the time? How did different cultures come into
            existence and interact with one another? The world was far more interconnected during this
            time than we often think it was.
          </p>
          <p>
            We built it as an amateur project, not as professional scholars, out of a shared interest
            in making ancient history easier to understand across maps, timelines, and disciplines.
            THROUGHlines is meant to make those connections easier to see while preserving uncertainty:
            archaeological cultures are not automatically peoples, languages are not ethnicities, and
            many movements or relationships are reconstructed rather than directly observed. The goal
            is not to present a definitive map of the Bronze Age, but a transparent, evidence-aware way
            to explore an interconnected ancient world.
          </p>
        </div>
        <div className="border-t border-border px-6 py-5 sm:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Atlas
          </Link>
        </div>
      </main>
    </div>
  );
}
