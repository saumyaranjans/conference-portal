"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type OfficeRow = {
  id: string;
  paper_id: string | null;
  title: string;
  stage: string | null;
  status: string;
  assigned_editor_id: string | null;
  editor_accepted_at: string | null;
  similarity_index: number | null;
  ai_percentage: number | null;
  tracks: { name: string; code: string } | null;
};

export function EditorialOfficeOverview({
  rows,
  overdueIds,
}: {
  rows: OfficeRow[];
  overdueIds: string[];
}) {
  const [track, setTrack] = useState("");
  const [stage, setStage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const overdue = useMemo(() => new Set(overdueIds), [overdueIds]);
  const tracks = [...new Map(rows.filter((r) => r.tracks).map((r) => [r.tracks!.code, r.tracks!])).values()]
    .sort((a, b) => a.name.localeCompare(b.name));
  const scoped = rows.filter((r) => (!track || r.tracks?.code === track) && (!stage || r.stage === stage));
  const live = scoped.filter((r) => !["accepted", "rejected", "withdrawn"].includes(r.status));
  const metrics: { key: string; label: string; count: number; help: string; matches: (r: OfficeRow) => boolean }[] = [
    { key: "similarity-pending", label: "Similarity not checked", count: live.filter((r) => r.stage === "full_paper" && r.similarity_index == null).length, help: "Full papers without a recorded similarity result.", matches: (r) => r.stage === "full_paper" && r.similarity_index == null },
    { key: "ai-pending", label: "AI check not done", count: live.filter((r) => r.stage === "full_paper" && r.ai_percentage == null).length, help: "Full papers without a recorded AI writing result.", matches: (r) => r.stage === "full_paper" && r.ai_percentage == null },
    { key: "unassigned", label: "No Track Editor", count: live.filter((r) => !r.assigned_editor_id).length, help: "Submissions waiting for an editor assignment.", matches: (r) => !r.assigned_editor_id },
    { key: "editor-response", label: "Editor not yet accepted", count: live.filter((r) => Boolean(r.assigned_editor_id) && !r.editor_accepted_at).length, help: "Papers assigned but not yet accepted by the editor.", matches: (r) => Boolean(r.assigned_editor_id) && !r.editor_accepted_at },
    { key: "editor-decision", label: "With the editor", count: live.filter((r) => Boolean(r.assigned_editor_id) && Boolean(r.editor_accepted_at) && r.status === "submitted").length, help: "Accepted by the editor and awaiting reviewer assignment or a decision.", matches: (r) => Boolean(r.assigned_editor_id) && Boolean(r.editor_accepted_at) && r.status === "submitted" },
    { key: "review", label: "With reviewers", count: live.filter((r) => r.status === "under_review").length, help: "Submissions currently under review.", matches: (r) => r.status === "under_review" },
    { key: "overdue", label: "Review overdue", count: live.filter((r) => overdue.has(r.id)).length, help: "Submissions with at least one overdue reviewer assignment.", matches: (r) => overdue.has(r.id) },
    { key: "author-revision", label: "With authors", count: live.filter((r) => r.status === "revisions_requested").length, help: "Revision requests waiting for the authors.", matches: (r) => r.status === "revisions_requested" },
    { key: "accepted", label: "Accepted", count: scoped.filter((r) => r.status === "accepted" || r.status === "abstract_accepted").length, help: "Accepted abstracts and papers.", matches: (r) => r.status === "accepted" || r.status === "abstract_accepted" },
    { key: "rejected", label: "Rejected", count: scoped.filter((r) => r.status === "rejected").length, help: "Submissions rejected by a final decision.", matches: (r) => r.status === "rejected" },
    { key: "withdrawn", label: "Withdrawn", count: scoped.filter((r) => r.status === "withdrawn").length, help: "Submissions withdrawn by their authors.", matches: (r) => r.status === "withdrawn" },
  ];
  const active = metrics.find((m) => m.key === selected);
  const papers = active
    ? scoped.filter(active.matches).filter((r) => `${r.paper_id ?? ""} ${r.title}`.toLowerCase().includes(search.trim().toLowerCase()))
    : [];
  const card = (metric: (typeof metrics)[number]) => (
    <button key={metric.key} type="button" onClick={() => { setSelected(selected === metric.key ? null : metric.key); setSearch(""); }} aria-pressed={selected === metric.key} title={metric.help}
      className={`min-h-24 rounded-xl border p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow ${selected === metric.key ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200 dark:border-blue-500 dark:bg-blue-950/60 dark:ring-blue-900" : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"}`}>
      <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">{metric.label}</span>
      <span className="mt-1 block text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{metric.count}</span>
      <span className="mt-1 block text-[10px] text-blue-700 dark:text-blue-300">Select to view papers →</span>
    </button>
  );

  return (
    <section className="mb-6">
      <div className="mb-4 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 dark:border-blue-900 dark:from-slate-950 dark:to-indigo-950/70 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-700 dark:text-blue-300">GLOGIFT 2027 · Editorial Office</p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Editorial dashboard</h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Conference progress, editorial work queues, and submission outcomes.</p>
      </div>
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Track
          <select value={track} onChange={(e) => { setTrack(e.target.value); setSelected(null); }} className="input mt-1 w-full">
            <option value="">All tracks ({rows.length})</option>
            {tracks.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Stage
          <select value={stage} onChange={(e) => { setStage(e.target.value); setSelected(null); }} className="input mt-1 w-full">
            <option value="">All stages</option><option value="abstract">Abstracts</option><option value="full_paper">Full papers</option>
          </select>
        </label>
      </div>
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{scoped.length} submissions · a submission may appear in more than one queue.</p>
      <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Editorial work queue</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{metrics.slice(0, 8).map(card)}</div>
      <h3 className="mb-2 mt-5 text-sm font-semibold text-slate-900 dark:text-white">Other outcomes</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{metrics.slice(8).map(card)}</div>
      {active && <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-semibold text-slate-900 dark:text-white">{active.label} · {papers.length}</h3><p className="text-xs text-slate-500 dark:text-slate-400">{active.help}</p></div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search paper ID or title" className="input w-full sm:w-64" />
        </div>
        <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {papers.slice(0, 100).map((paper) => <div key={paper.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <div className="min-w-0"><span className="font-mono text-xs text-slate-500">{paper.paper_id ?? "—"}</span><p className="truncate font-medium text-slate-900 dark:text-white">{paper.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{paper.tracks?.name ?? "No track"} · {paper.stage === "full_paper" ? "Full paper" : "Abstract"}</p></div>
            <Link href={`/chief/submissions/${paper.id}`} className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300">Open →</Link>
          </div>)}
          {papers.length === 0 && <p className="py-4 text-sm text-slate-500">No matching submissions.</p>}
          {papers.length > 100 && <p className="py-2 text-xs text-slate-500">Showing the first 100 matching submissions. Search to narrow the list.</p>}
        </div>
      </div>}
    </section>
  );
}
