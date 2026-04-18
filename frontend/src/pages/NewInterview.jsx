import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Code2, LineChart, Users, Briefcase, Palette, ServerCog, Brain, Megaphone, Flame } from "lucide-react";

const ROLES = [
  { name: "Software Developer", icon: Code2 },
  { name: "Data Analyst", icon: LineChart },
  { name: "Product Manager", icon: Briefcase },
  { name: "HR / Recruiter", icon: Users },
  { name: "Designer", icon: Palette },
  { name: "DevOps Engineer", icon: ServerCog },
  { name: "Machine Learning", icon: Brain },
  { name: "Marketing", icon: Megaphone },
];

const DIFFICULTIES = ["easy", "medium", "hard"];

export default function NewInterview() {
  const location = useLocation();
  const navigate = useNavigate();
  const [role, setRole] = useState(location.state?.role || "Software Developer");
  const [difficulty, setDifficulty] = useState("medium");
  const [numQ, setNumQ] = useState(5);
  const [useResume, setUseResume] = useState(true);
  const [resumeSkills, setResumeSkills] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/resume");
        setResumeSkills(res.data?.skills || []);
      } catch {}
    })();
  }, []);

  const start = async () => {
    setLoading(true);
    try {
      const payload = { role, difficulty, num_questions: numQ };
      if (useResume && resumeSkills.length) payload.skills = resumeSkills;
      const res = await api.post("/interviews/generate-questions", payload);
      const questions = res.data.questions || [];
      if (!questions.length) throw new Error("No questions generated");
      sessionStorage.setItem("iv_session", JSON.stringify({ role, difficulty, questions, started_at: Date.now() }));
      navigate("/interview/session");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to start interview");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl" data-testid="new-interview-page">
        <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Configure session</div>
        <h1 className="font-display text-4xl mt-2 mb-10">Set up your mock interview.</h1>

        <div className="space-y-10">
          {/* Role */}
          <section>
            <Label className="text-xs uppercase tracking-widest text-zinc-400">01 · Role</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              {ROLES.map((r) => {
                const active = role === r.name;
                return (
                  <button
                    key={r.name}
                    type="button"
                    onClick={() => setRole(r.name)}
                    data-testid={`role-${r.name}`}
                    className={`tracing-beam text-left p-4 bg-zinc-950 ${active ? "!border-blue-500" : ""}`}
                  >
                    <r.icon size={18} strokeWidth={1.5} className={active ? "text-blue-400" : "text-zinc-500"} />
                    <div className="font-display text-base mt-3">{r.name}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Difficulty */}
          <section>
            <Label className="text-xs uppercase tracking-widest text-zinc-400">02 · Difficulty</Label>
            <div className="grid grid-cols-3 gap-3 mt-4 max-w-md">
              {DIFFICULTIES.map((d) => {
                const active = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    data-testid={`difficulty-${d}`}
                    className={`tracing-beam bg-zinc-950 py-3 uppercase tracking-[0.25em] text-[11px] ${active ? "!border-blue-500 text-white" : "text-zinc-400"}`}
                  >
                    <Flame size={12} className="inline mr-2 mb-0.5" /> {d}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Questions count */}
          <section>
            <Label className="text-xs uppercase tracking-widest text-zinc-400">03 · Number of questions</Label>
            <div className="grid grid-cols-5 gap-3 mt-4 max-w-md">
              {[3, 5, 7, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNumQ(n)}
                  className={`tracing-beam bg-zinc-950 py-3 font-mono text-sm ${numQ === n ? "!border-blue-500 text-blue-400" : "text-zinc-400"}`}
                  data-testid={`numq-${n}`}
                >{n}</button>
              ))}
            </div>
          </section>

          {/* Resume personalization */}
          <section>
            <Label className="text-xs uppercase tracking-widest text-zinc-400">04 · Personalization</Label>
            <div className="tracing-beam bg-zinc-950 p-5 mt-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-display text-base">Use skills from my resume</div>
                  <div className="text-sm text-zinc-400 mt-1">
                    {resumeSkills.length ? `${resumeSkills.length} skills extracted — questions tailored to them.` : "No resume uploaded yet. Upload one to personalize questions."}
                  </div>
                  {resumeSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {resumeSkills.slice(0, 10).map((s) => (
                        <span key={s} className="text-[10px] uppercase tracking-widest bg-zinc-900 px-2 py-1 border border-zinc-800">{s}</span>
                      ))}
                    </div>
                  )}
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={useResume}
                    onChange={(e) => setUseResume(e.target.checked)}
                    disabled={!resumeSkills.length}
                    className="accent-blue-600"
                    data-testid="use-resume-checkbox"
                  />
                  <span>Enable</span>
                </label>
              </div>
            </div>
          </section>

          <div className="flex items-center gap-3 pt-4">
            <Button onClick={start} disabled={loading} className="bg-blue-600 hover:bg-blue-700 rounded-[4px] h-12 px-7" data-testid="start-session-btn">
              {loading ? "Preparing questions…" : "Begin interview →"}
            </Button>
            <Button variant="ghost" onClick={() => navigate("/dashboard")} className="text-zinc-400 hover:text-white" data-testid="cancel-btn">Cancel</Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
