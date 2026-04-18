import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { ArrowRight, Trophy, Target, Zap, Activity } from "lucide-react";

const ROLES = ["Software Developer", "Data Analyst", "Product Manager", "HR / Recruiter"];

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, h] = await Promise.all([api.get("/interviews/stats"), api.get("/interviews")]);
        setStats(s.data);
        setRecent((h.data.items || []).slice(0, 4));
      } catch {}
    })();
  }, []);

  const avg = stats?.averages || { confidence: 0, clarity: 0, technical: 0 };
  const totals = stats?.verdicts || { selected: 0, rejected: 0, maybe: 0 };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-7xl" data-testid="dashboard-page">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-10">
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Dashboard</div>
            <h1 className="font-display text-4xl mt-2">Welcome back, {user?.name?.split(" ")[0] || "Candidate"}.</h1>
            <p className="text-zinc-400 text-sm mt-2">Your practice space for crushing the next interview.</p>
          </div>
          <Link to="/interview/new">
            <Button className="bg-blue-600 hover:bg-blue-700 rounded-[4px] h-11 gap-2 px-5" data-testid="start-interview-btn">
              Start new interview <ArrowRight size={16} />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Activity} label="Interviews" value={stats?.total_interviews ?? 0} hint="total taken" />
          <StatCard icon={Zap} label="Confidence" value={`${avg.confidence}`} suffix="/100" hint="avg score" />
          <StatCard icon={Target} label="Clarity" value={`${avg.clarity}`} suffix="/100" hint="avg score" />
          <StatCard icon={Trophy} label="Selected" value={totals.selected} hint={`${totals.rejected} rejected · ${totals.maybe} maybe`} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
          <div className="lg:col-span-2 border border-zinc-800/80 bg-zinc-950 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Recent sessions</div>
                <div className="font-display text-xl mt-1">Your last interviews</div>
              </div>
              <Link to="/history" className="text-xs uppercase tracking-widest text-blue-400 hover:text-blue-300" data-testid="view-all-history-link">View all →</Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="divide-y divide-zinc-900">
                {recent.map((it) => (
                  <div key={it.interview_id} className="py-4 flex items-center justify-between gap-4" data-testid={`recent-item-${it.interview_id}`}>
                    <div className="min-w-0">
                      <div className="font-display text-base">{it.role}</div>
                      <div className="text-xs text-zinc-500 mt-1 font-mono uppercase tracking-widest">
                        {(it.created_at || "").slice(0, 10)} · {it.difficulty} · {it.questions?.length || 0} Q
                      </div>
                    </div>
                    <VerdictChip verdict={it.overall?.verdict} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-zinc-800/80 bg-zinc-950 p-6">
            <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Quick start</div>
            <div className="font-display text-xl mt-1 mb-5">Pick a role and go</div>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <Link key={r} to="/interview/new" state={{ role: r }}>
                  <div className="tracing-beam bg-zinc-950 px-4 py-3 flex items-center justify-between group" data-testid={`quick-role-${r}`}>
                    <span className="text-sm">{r}</span>
                    <ArrowRight size={14} className="text-zinc-600 group-hover:text-blue-400" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({ icon: Icon, label, value, suffix, hint }) {
  return (
    <div className="border border-zinc-800/80 bg-zinc-950 p-5">
      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">{label}</div>
        <Icon size={14} className="text-blue-500" strokeWidth={1.75} />
      </div>
      <div className="mt-4 flex items-baseline gap-1">
        <div className="font-display text-3xl">{value}</div>
        {suffix && <div className="text-zinc-500 text-xs font-mono">{suffix}</div>}
      </div>
      <div className="text-[10px] uppercase tracking-widest text-zinc-500 mt-2">{hint}</div>
    </div>
  );
}

function VerdictChip({ verdict }) {
  const map = {
    Selected: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Rejected: "bg-red-500/10 text-red-400 border-red-500/20",
    Maybe: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  };
  const cls = map[verdict] || "bg-zinc-800/60 text-zinc-400 border-zinc-700";
  return <span className={`text-[10px] uppercase tracking-[0.25em] px-2.5 py-1 border ${cls}`}>{verdict || "—"}</span>;
}

function EmptyState() {
  return (
    <div className="py-10 text-center">
      <div className="text-zinc-400">No interviews yet.</div>
      <div className="text-zinc-600 text-xs mt-1">Start your first mock interview to see your history here.</div>
    </div>
  );
}
