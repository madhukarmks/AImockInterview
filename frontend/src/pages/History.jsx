import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { api } from "../lib/api";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Button } from "../components/ui/button";

export default function History() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    (async () => {
      try { const res = await api.get("/interviews"); setItems(res.data.items || []); }
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-7xl" data-testid="history-page">
        <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">History</div>
        <h1 className="font-display text-4xl mt-2 mb-8">Your interview sessions</h1>

        <div className="border border-zinc-800 bg-zinc-950 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800 hover:bg-transparent">
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Date</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Role</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Difficulty</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Questions</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Avg Score</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Verdict</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-10 font-mono text-xs uppercase tracking-widest">Loading…</TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center text-zinc-500 py-10">No interviews yet.</TableCell></TableRow>
              ) : items.map((it) => {
                const o = it.overall || {};
                const avg = Math.round(((o.avg_confidence || 0) + (o.avg_clarity || 0) + (o.avg_technical || 0)) / 3);
                return (
                  <TableRow key={it.interview_id} className="border-zinc-800 hover:bg-zinc-900/50" data-testid={`history-row-${it.interview_id}`}>
                    <TableCell className="font-mono text-xs text-zinc-400">{(it.created_at || "").slice(0, 10)}</TableCell>
                    <TableCell className="font-display">{it.role}</TableCell>
                    <TableCell className="text-zinc-400 text-xs uppercase tracking-widest">{it.difficulty}</TableCell>
                    <TableCell className="font-mono text-sm">{it.questions?.length || 0}</TableCell>
                    <TableCell className="font-mono text-sm">{avg}/100</TableCell>
                    <TableCell><Verdict v={o.verdict} /></TableCell>
                    <TableCell><Button size="sm" variant="ghost" onClick={() => setDetail(it)} className="text-blue-400 hover:text-blue-300" data-testid={`view-detail-${it.interview_id}`}>View →</Button></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-3xl bg-zinc-950 border-zinc-800 text-white rounded-[4px] max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display text-2xl">{detail?.role} · {detail?.difficulty}</DialogTitle></DialogHeader>
          {detail && (
            <div className="space-y-4 mt-2">
              <div className="flex gap-3">
                <Verdict v={detail.overall?.verdict} />
                <div className="font-mono text-xs text-zinc-500">{(detail.created_at || "").slice(0, 16).replace("T", " ")}</div>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">{detail.overall?.reasoning}</p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <Stat label="Confidence" value={detail.overall?.avg_confidence} />
                <Stat label="Clarity" value={detail.overall?.avg_clarity} />
                <Stat label="Technical" value={detail.overall?.avg_technical} />
              </div>
              <div className="space-y-3 mt-4">
                {detail.questions?.map((q, i) => (
                  <div key={i} className="border border-zinc-800 p-4 bg-zinc-950">
                    <div className="text-xs text-blue-500 font-mono mb-1">Q{i + 1}</div>
                    <div className="font-display">{q.question}</div>
                    <div className="text-sm text-zinc-400 mt-2 font-mono">Your answer: {q.answer || "—"}</div>
                    <div className="flex gap-3 mt-2 text-xs text-zinc-500 uppercase tracking-widest">
                      <span>Conf {q.confidence}</span><span>Clar {q.clarity}</span><span>Tech {q.technical_accuracy}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function Verdict({ v }) {
  const map = {
    Selected: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Rejected: "bg-red-500/10 text-red-400 border-red-500/20",
    Maybe: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  };
  const cls = map[v] || "bg-zinc-800/60 text-zinc-400 border-zinc-700";
  return <span className={`text-[10px] uppercase tracking-[0.25em] px-2.5 py-1 border ${cls}`}>{v || "—"}</span>;
}

function Stat({ label, value }) {
  return (
    <div className="border border-zinc-800 py-3">
      <div className="font-display text-2xl">{value || 0}</div>
      <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mt-1">{label}</div>
    </div>
  );
}
