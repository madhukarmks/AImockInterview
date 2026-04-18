import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { api } from "../lib/api";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarAngleAxis, PolarGrid, PolarRadiusAxis,
  BarChart, Bar, Cell, PieChart, Pie, Legend,
} from "recharts";

const COLORS = ["#2563EB", "#10B981", "#F59E0B", "#EF4444", "#A855F7", "#06B6D4"];

export default function Analytics() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    (async () => {
      try { const res = await api.get("/interviews/stats"); setStats(res.data); } catch {}
    })();
  }, []);

  const timeline = (stats?.timeline || []).map((t, i) => ({ ...t, idx: i + 1 }));
  const avg = stats?.averages || { confidence: 0, clarity: 0, technical: 0 };
  const radarData = [
    { metric: "Confidence", value: avg.confidence },
    { metric: "Clarity", value: avg.clarity },
    { metric: "Technical", value: avg.technical },
    { metric: "Speed", value: Math.round((avg.confidence + avg.clarity) / 2) },
    { metric: "Depth", value: Math.round((avg.clarity + avg.technical) / 2) },
  ];
  const roleData = stats?.roles || [];
  const verdictData = [
    { name: "Selected", value: stats?.verdicts?.selected || 0, color: "#10B981" },
    { name: "Rejected", value: stats?.verdicts?.rejected || 0, color: "#EF4444" },
    { name: "Maybe", value: stats?.verdicts?.maybe || 0, color: "#F59E0B" },
  ];

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-7xl" data-testid="analytics-page">
        <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Analytics</div>
        <h1 className="font-display text-4xl mt-2 mb-8">Your performance over time</h1>

        {(!stats || stats.total_interviews === 0) ? (
          <div className="border border-zinc-800 bg-zinc-950 p-12 text-center">
            <div className="font-display text-2xl">No data yet</div>
            <div className="text-sm text-zinc-500 mt-2">Complete at least one interview to unlock analytics.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Timeline */}
            <Panel className="lg:col-span-2" title="Score trend" subtitle="Across your interviews">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeline} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
                  <XAxis dataKey="idx" stroke="#A1A1AA" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#A1A1AA" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#18181B", border: "1px solid #27272A", borderRadius: 4 }} labelStyle={{ color: "#A1A1AA" }} />
                  <Line type="monotone" dataKey="confidence" stroke="#2563EB" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="clarity" stroke="#10B981" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="technical" stroke="#F59E0B" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
              <Legend2 items={[{ c: "#2563EB", l: "Confidence" }, { c: "#10B981", l: "Clarity" }, { c: "#F59E0B", l: "Technical" }]} />
            </Panel>

            {/* Radar */}
            <Panel title="Skill radar" subtitle="Average across dimensions">
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#27272A" />
                  <PolarAngleAxis dataKey="metric" stroke="#A1A1AA" fontSize={11} />
                  <PolarRadiusAxis stroke="#3f3f46" fontSize={9} />
                  <Radar dataKey="value" stroke="#2563EB" fill="#2563EB" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </Panel>

            {/* Roles Bar */}
            <Panel title="By role" subtitle="Interviews completed per role">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={roleData}>
                  <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
                  <XAxis dataKey="role" stroke="#A1A1AA" fontSize={10} interval={0} tick={{ dy: 6 }} />
                  <YAxis stroke="#A1A1AA" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "#18181B", border: "1px solid #27272A", borderRadius: 4 }} />
                  <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                    {roleData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>

            {/* Verdicts Pie */}
            <Panel title="Verdict breakdown" subtitle="Selected vs rejected vs maybe" className="lg:col-span-2">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={verdictData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2}>
                    {verdictData.map((d, i) => <Cell key={i} fill={d.color} stroke="#09090B" />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#18181B", border: "1px solid #27272A", borderRadius: 4 }} />
                </PieChart>
              </ResponsiveContainer>
              <Legend2 items={verdictData.map((v) => ({ c: v.color, l: `${v.name} (${v.value})` }))} />
            </Panel>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function Panel({ title, subtitle, children, className = "" }) {
  return (
    <div className={`border border-zinc-800/80 bg-zinc-950 p-6 ${className}`}>
      <div className="mb-4">
        <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">{subtitle}</div>
        <div className="font-display text-lg mt-1">{title}</div>
      </div>
      {children}
    </div>
  );
}

function Legend2({ items }) {
  return (
    <div className="flex flex-wrap gap-4 mt-3">
      {items.map((i) => (
        <div key={i.l} className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="w-3 h-[3px]" style={{ background: i.c }} /> {i.l}
        </div>
      ))}
    </div>
  );
}
