import { useState, type RefObject } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import type { ModelInfo } from "../services/api";

interface Props {
  dialog: RefObject<HTMLDialogElement | null>;
  pages: { id: string; label: string }[];
  projects: { name: string; provider: string }[];
  models: ModelInfo[];
  onSelect: (page: string, filter?: string) => void;
}

export function SearchDialog({ dialog, pages, projects, models, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const term = query.trim().toLowerCase();
  const results = [
    ...pages.map(p => ({ page: p.id, label: p.label, detail: "Page", filter: "" })),
    ...projects.map(p => ({ page: "overview", label: p.name, detail: p.provider + " project", filter: p.name })),
    ...models.map(m => ({ page: "pricing", label: m.name, detail: m.provider + " model", filter: m.id })),
  ].filter(r => [r.label, r.detail, r.filter].some(s => s.toLowerCase().includes(term)));

  function select(i: number) {
    const result = results[i];
    if (!result) return;
    dialog.current?.close();
    onSelect(result.page, result.filter);
    if (result.filter && result.page === "overview") {
      requestAnimationFrame(() => document.getElementById("projects")?.scrollIntoView?.({ block: "center" }));
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search workspace"
      className="tx-search"
      onClose={() => { setQuery(""); setIndex(0); }}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
    >
      <div className="flex items-center gap-3 border-b border-[#34383e] px-4 py-3">
        <Search size={18} />
        <input
          type="search"
          role="combobox"
          aria-label="Search pages, projects and models"
          aria-controls="matches"
          aria-expanded="true"
          aria-activedescendant={results.length ? "match-" + index : undefined}
          placeholder="Search pages, projects and models"
          className="min-w-0 flex-1 text-sm outline-none"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setIndex(0);
            document.getElementById("matches")?.scrollTo?.(0, 0);
          }}
          onKeyDown={e => {
            if (e.key === "Escape") {
              e.preventDefault();
              dialog.current?.close();
            }
            if (e.key === "Enter" && !e.nativeEvent.isComposing) select(index);
            if (!results.length || !["ArrowDown", "ArrowUp"].includes(e.key)) return;
            e.preventDefault();
            const next = (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
            setIndex(next);
            document.getElementById("match-" + next)?.scrollIntoView?.({ block: "nearest" });
          }}
        />
        <button aria-label="Close search" onClick={() => dialog.current?.close()} className="p-2"><X size={16} /></button>
      </div>
      <div role="listbox" aria-label="Results" id="matches" className="max-h-[54dvh] overflow-auto p-2">
        {results.map((r, i) => (
          <button
            key={r.page + r.filter}
            id={"match-" + i}
            role="option"
            aria-selected={index === i}
            tabIndex={-1}
            onClick={() => select(i)}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-white/5 aria-selected:bg-[#303a27]"
          >
            <span className="flex-1 break-all">{r.label}</span>
            <span className="text-xs text-[#B5BDCA]">{r.detail}</span>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
      {!results.length && <p role="status" className="px-5 pb-5 text-sm">No matches. Try a page or provider name.</p>}
    </dialog>
  );
}
