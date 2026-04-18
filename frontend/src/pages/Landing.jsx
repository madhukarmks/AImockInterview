import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { ArrowRight, Brain, Mic, Sparkles, FileUp, BarChart3, ShieldCheck } from "lucide-react";

const HERO_BG = "https://images.pexels.com/photos/7562087/pexels-photo-7562087.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const DEV_IMG = "https://images.unsplash.com/photo-1625838144804-300f3907c110?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwzfHxkZXZlbG9wZXIlMjBjb2RpbmclMjBkYXJrfGVufDB8fHx8MTc3NjQ1MzY5N3ww&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#09090B] text-white" data-testid="landing-page">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          <Link to="/" className="font-display text-xl" data-testid="landing-brand">
            Interview<span className="text-blue-500">AI</span>
          </Link>
          <nav className="hidden md:flex gap-8 text-sm text-zinc-400">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#roles" className="hover:text-white">Roles</a>
          </nav>
          <div className="flex gap-2">
            <Link to="/login"><Button variant="ghost" size="sm" className="text-zinc-300 hover:text-white" data-testid="landing-login-btn">Sign in</Button></Link>
            <Link to="/signup"><Button size="sm" className="bg-blue-600 hover:bg-blue-700 rounded-[4px]" data-testid="landing-signup-btn">Get Started</Button></Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden grain">
        <div
          className="absolute inset-0 opacity-40"
          style={{ backgroundImage: `url(${HERO_BG})`, backgroundSize: "cover", backgroundPosition: "center" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090B]/60 via-[#09090B]/85 to-[#09090B]" />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-10 py-28 lg:py-40">
          <div className="text-[10px] uppercase tracking-[0.3em] text-blue-400 mb-6 rise">Ship your dream job offer</div>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[0.95] max-w-4xl rise rise-delay-1">
            Practice the interview.<br />
            <span className="text-zinc-400">Pass the real one.</span>
          </h1>
          <p className="text-zinc-400 text-lg max-w-2xl mt-8 leading-relaxed rise rise-delay-2">
            An AI-powered mock interview simulator that generates role-specific questions, scores every answer, and renders a
            hiring-manager verdict — so you know exactly what to fix before the real interview.
          </p>
          <div className="mt-10 flex flex-wrap gap-4 rise rise-delay-3">
            <Link to="/signup">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 rounded-[4px] gap-2 h-12 px-6" data-testid="hero-cta-btn">
                Start Free Interview <ArrowRight size={16} />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="bg-transparent border-zinc-800 hover:bg-zinc-900 rounded-[4px] h-12 px-6" data-testid="hero-signin-btn">
                I have an account
              </Button>
            </Link>
          </div>
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl">
            {[
              ["GPT-5.2", "Powered by"],
              ["Voice + Text", "Answer in"],
              ["Live", "Timer pressure"],
              ["Selected/Rejected", "Final verdict"],
            ].map(([v, l]) => (
              <div key={v}>
                <div className="font-display text-2xl">{v}</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mt-1">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features — Tetris grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 lg:px-10 py-24">
        <div className="mb-14">
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Feature set</div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl mt-4 max-w-2xl">Everything you need to outperform the other candidates.</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <FeatureCard className="md:col-span-8 min-h-[320px]" icon={Brain} title="AI question generation" body="Role + difficulty aware. Behavioral + technical mix. Tailored to the skills extracted from your resume.">
            <div
              className="absolute right-0 bottom-0 w-1/2 h-full opacity-50 pointer-events-none"
              style={{ backgroundImage: `linear-gradient(to left, transparent, #09090B 90%), url(${DEV_IMG})`, backgroundSize: "cover", backgroundPosition: "center" }}
            />
          </FeatureCard>
          <FeatureCard className="md:col-span-4" icon={Mic} title="Voice input" body="Web Speech API transcription lets you practice out loud, just like a real interview." />
          <FeatureCard className="md:col-span-4" icon={FileUp} title="Resume-powered" body="Upload a PDF. We extract skills and generate questions you'll actually be asked." />
          <FeatureCard className="md:col-span-4" icon={Sparkles} title="Per-answer feedback" body="Confidence, clarity and technical accuracy scored instantly — with a suggested improved answer." />
          <FeatureCard className="md:col-span-4" icon={BarChart3} title="Performance analytics" body="Track your confidence, clarity and technical accuracy over time. See where you plateau." />
          <FeatureCard className="md:col-span-12 min-h-[220px]" icon={ShieldCheck} title="The Verdict" body="A senior hiring-manager persona renders a final Selected / Rejected decision with a concrete reason. No sugar-coating." />
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="border-t border-zinc-800/80 bg-zinc-950/40">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-24">
          <h2 className="font-display text-3xl sm:text-4xl mb-10">Built for every role you’re chasing.</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {["Software Developer", "Data Analyst", "Product Manager", "Designer", "HR / Recruiter", "DevOps Engineer", "Machine Learning", "Marketing"].map((r) => (
              <div key={r} className="tracing-beam bg-zinc-950 p-5">
                <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">Role</div>
                <div className="font-display text-xl mt-2">{r}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-7xl mx-auto px-6 lg:px-10 py-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { n: "01", t: "Pick a role", d: "Choose role + difficulty. Optionally upload your resume for personalization." },
            { n: "02", t: "Run the session", d: "Answer AI-generated questions with voice or text. The timer keeps you honest." },
            { n: "03", t: "Get the verdict", d: "Per-answer scores, suggested improvements and a final hiring verdict." },
          ].map((s) => (
            <div key={s.n} className="tracing-beam bg-zinc-950 p-8">
              <div className="font-mono text-xs text-blue-500">{s.n}</div>
              <div className="font-display text-xl mt-4">{s.t}</div>
              <p className="text-zinc-400 text-sm mt-3 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-16">
          <Link to="/signup">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 rounded-[4px] gap-2 h-12 px-8" data-testid="bottom-cta-btn">
              Start your first interview <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-zinc-800/80 py-10 text-center text-xs text-zinc-500 font-mono uppercase tracking-[0.2em]">
        InterviewAI © {new Date().getFullYear()} — Ship your dream job offer.
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, body, className = "", children }) {
  return (
    <div className={`relative tracing-beam bg-zinc-950 p-8 overflow-hidden ${className}`}>
      <Icon size={20} strokeWidth={1.5} className="text-blue-500" />
      <div className="font-display text-xl mt-5">{title}</div>
      <p className="text-zinc-400 text-sm mt-3 leading-relaxed max-w-md relative z-10">{body}</p>
      {children}
    </div>
  );
}
