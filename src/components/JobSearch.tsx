"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import type { Job } from "@/lib/types";

const norm = (s: string) => s.toLowerCase().replace(/[·,]/g, " ").replace(/\s+/g, " ").trim();

/** Accessible combobox over titles and aliases. */
export function JobSearch({
  jobs,
  onPick,
  navigate = false,
  placeholder = "Search 133 roles, e.g. “paralegal” or “nurse”",
  size = "md",
  label = "Find a role",
}: {
  jobs: Job[];
  onPick?: (job: Job) => void;
  /** Go to the job's page on pick. */
  navigate?: boolean;
  placeholder?: string;
  size?: "md" | "lg";
  label?: string;
}) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const nq = norm(q);
    if (!nq) return [];
    const scored: { job: Job; score: number; via?: string }[] = [];
    for (const job of jobs) {
      const t = norm(job.title);
      if (t.startsWith(nq)) scored.push({ job, score: 0 });
      else if (t.includes(nq)) scored.push({ job, score: 1 });
      else {
        const alias = job.aliases.find((a) => norm(a).includes(nq));
        if (alias) scored.push({ job, score: 2, via: alias });
      }
    }
    return scored.sort((a, b) => a.score - b.score || a.job.title.localeCompare(b.job.title)).slice(0, 8);
  }, [q, jobs]);

  function pick(job: Job) {
    setQ(navigate ? job.title : "");
    setOpen(false);
    onPick?.(job);
    if (navigate) router.push(`/jobs/${job.slug}`);
  }

  const showList = open && q.length > 0;

  return (
    <div className="relative w-full">
      <label htmlFor={`${id}-input`} className="sr-only">
        {label}
      </label>
      <input
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        value={q}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && results[active]) {
            e.preventDefault();
            pick(results[active].job);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`control w-full ${size === "lg" ? "!text-base !py-3.5 !px-4 !rounded-xl shadow-sm" : ""}`}
      />
      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-30 mt-1.5 w-full card shadow-lg py-1.5 max-h-80 overflow-auto"
        >
          {results.length === 0 && <li className="px-3 py-2 text-sm text-ink-3">No matching role in this dataset.</li>}
          {results.map((r, i) => (
            <li
              key={r.job.id}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(r.job);
              }}
              onMouseEnter={() => setActive(i)}
              className={`px-3 py-2 text-sm cursor-pointer flex items-baseline justify-between gap-3 ${
                i === active ? "bg-surface-2" : ""
              }`}
            >
              <span>
                {r.job.title}
                {r.via && <span className="block text-xs text-ink-3">also “{r.via}”</span>}
              </span>
              <span className="text-xs text-ink-3 tabular shrink-0">{r.job.f.baseline.pct}% baseline</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
