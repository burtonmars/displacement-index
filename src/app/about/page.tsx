import type { Metadata } from "next";
import { DotKey } from "@/components/Tooltip";
import { getSiteData } from "@/lib/data";
import { SCENARIO_META, formatAsOf } from "@/lib/format";

export const metadata: Metadata = { title: "About the data" };

export default async function About() {
  const { dataset, scenarios, sources, jobs } = await getSiteData();

  return (
    <article className="mx-auto max-w-3xl px-5 sm:px-8 pt-16">
      <p className="text-sm text-ink-2">
        {dataset.title} · edition {dataset.version} · {formatAsOf(dataset.asOf)}
      </p>
      <h1 className="mt-3 font-serif text-4xl sm:text-5xl tracking-tight">About the data</h1>

      <Section title="What is being estimated">
        <blockquote className="border-l-2 border-[var(--axis)] pl-4 italic text-ink">{dataset.event}</blockquote>
        <p>{dataset.interpretation}</p>
      </Section>

      <Section title="How much weight to put on it">
        <p>{dataset.evidenceStatus}</p>
        <p>{dataset.selection}</p>
        <p>Coverage: {dataset.region}</p>
      </Section>

      <Section title="Scenarios">
        <ul className="space-y-4 not-prose">
          {scenarios.map((s) => (
            <li key={s.id}>
              <p className="font-medium inline-flex items-center gap-2">
                <DotKey color={SCENARIO_META[s.id].color} size={8} /> {s.label}
              </p>
              <p className="mt-1 text-ink-2 leading-relaxed">{s.assumptions}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Method">
        <ol className="list-decimal pl-5 space-y-3 text-ink-2 leading-relaxed">
          {dataset.method.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ol>
        <p>
          Each of the {jobs.length} roles has one estimate per scenario: an earliest plausible rollout year (rounded
          to half-years) and a chance of crossing the threshold by {dataset.horizonYear} (in 5-point steps). No
          year-by-year path is given, so this site never interpolates between them.
        </p>
      </Section>

      {dataset.provenance && (
        <Section title="Provenance">
          <p>{dataset.provenance}</p>
        </Section>
      )}

      <Section title="Context sources">
        <ul className="space-y-4">
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} className="text-accent hover:underline" rel="noopener noreferrer" target="_blank">
                {s.title}
              </a>
              <span className="block text-sm text-ink-3">{s.publisher}</span>
              <span className="block text-sm text-ink-2 mt-0.5">{s.use}</span>
            </li>
          ))}
        </ul>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt-12 prose-calm space-y-4">
      <h2 className="font-serif text-2xl tracking-tight text-ink">{title}</h2>
      {children}
    </section>
  );
}
