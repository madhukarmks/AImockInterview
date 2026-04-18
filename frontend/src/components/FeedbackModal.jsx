import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { CheckCircle2, XCircle, HelpCircle } from "lucide-react";

export default function FeedbackModal({ open, onOpenChange, evaluations = [], overall, onClose }) {
  const verdict = overall?.verdict || "Maybe";
  const verdictStyles = {
    Selected: { cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", icon: CheckCircle2 },
    Rejected: { cls: "bg-red-500/10 text-red-400 border-red-500/30", icon: XCircle },
    Maybe: { cls: "bg-amber-500/10 text-amber-400 border-amber-500/30", icon: HelpCircle },
  };
  const V = verdictStyles[verdict] || verdictStyles.Maybe;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-zinc-950 border-zinc-800 text-white rounded-[4px] max-h-[90vh] overflow-y-auto" data-testid="feedback-modal">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Interview complete</DialogTitle>
        </DialogHeader>

        {/* Verdict */}
        <div className={`flex items-start gap-4 p-6 border ${V.cls} mt-2`} data-testid="verdict-badge">
          <V.icon size={32} strokeWidth={1.5} />
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] opacity-70">Final verdict</div>
            <div className="font-display text-3xl mt-1">{verdict.toUpperCase()}</div>
            <p className="text-sm mt-3 text-zinc-300 max-w-2xl leading-relaxed">{overall?.reasoning}</p>
          </div>
        </div>

        {/* Overall scores */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <ScoreRing label="Confidence" value={overall?.avg_confidence || 0} />
          <ScoreRing label="Clarity" value={overall?.avg_clarity || 0} />
          <ScoreRing label="Technical" value={overall?.avg_technical || 0} />
        </div>

        {/* Per-question */}
        <div className="mt-6">
          <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-3">Per-question breakdown</div>
          <Accordion type="single" collapsible className="w-full">
            {evaluations.map((e, i) => (
              <AccordionItem key={i} value={`q-${i}`} className="border-zinc-800" data-testid={`feedback-q-${i}`}>
                <AccordionTrigger className="text-left hover:no-underline">
                  <div className="flex items-center gap-3 w-full pr-4">
                    <span className="font-mono text-xs text-blue-500">Q{i + 1}</span>
                    <span className="font-display text-sm flex-1 truncate">{e.question}</span>
                    <span className="text-xs text-zinc-500 font-mono">{(e.confidence + e.clarity + e.technical_accuracy) / 3 | 0}/100</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-4">
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <Bar label="Confidence" value={e.confidence} />
                    <Bar label="Clarity" value={e.clarity} />
                    <Bar label="Technical" value={e.technical_accuracy} />
                  </div>
                  <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Your answer</div>
                  <div className="font-mono text-sm text-zinc-300 bg-zinc-900/50 p-4 border-l-2 border-zinc-700 leading-relaxed">{e.answer || "—"}</div>

                  {e.feedback && (<><div className="text-xs text-zinc-500 uppercase tracking-widest mt-4 mb-2">Feedback</div>
                    <div className="text-sm text-zinc-300">{e.feedback}</div></>)}

                  {Array.isArray(e.strengths) && e.strengths.length > 0 && (
                    <div className="mt-4">
                      <div className="text-xs text-emerald-400 uppercase tracking-widest mb-2">Strengths</div>
                      <ul className="text-sm text-zinc-300 space-y-1 list-disc pl-5">{e.strengths.map((s, j) => <li key={j}>{s}</li>)}</ul>
                    </div>
                  )}
                  {Array.isArray(e.improvements) && e.improvements.length > 0 && (
                    <div className="mt-4">
                      <div className="text-xs text-amber-400 uppercase tracking-widest mb-2">Improve</div>
                      <ul className="text-sm text-zinc-300 space-y-1 list-disc pl-5">{e.improvements.map((s, j) => <li key={j}>{s}</li>)}</ul>
                    </div>
                  )}
                  {e.suggested_answer && (
                    <div className="mt-4">
                      <div className="text-xs text-blue-400 uppercase tracking-widest mb-2">Suggested improved answer</div>
                      <div className="text-sm text-zinc-200 bg-zinc-900/60 p-4 border-l-4 border-blue-500 leading-relaxed">{e.suggested_answer}</div>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="bg-transparent border-zinc-800 hover:bg-zinc-900 rounded-[4px]" data-testid="feedback-close-btn">
            Close
          </Button>
          <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 rounded-[4px]" data-testid="feedback-go-history-btn">
            Go to history →
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScoreRing({ label, value }) {
  const size = 110, stroke = 8, r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const off = C - (value / 100) * C;
  return (
    <div className="border border-zinc-800 p-5 bg-zinc-950 flex items-center gap-4">
      <svg width={size} height={size} className="shrink-0">
        <circle cx={size/2} cy={size/2} r={r} stroke="#27272A" strokeWidth={stroke} fill="none" />
        <circle cx={size/2} cy={size/2} r={r} stroke="#2563EB" strokeWidth={stroke} fill="none"
          strokeDasharray={C} strokeDashoffset={off} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`} />
        <text x="50%" y="50%" textAnchor="middle" dy=".35em" fill="#fff" fontSize="22" fontFamily="Cabinet Grotesk">{value}</text>
      </svg>
      <div>
        <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500">{label}</div>
        <div className="text-xs text-zinc-400 mt-1 font-mono">/100</div>
      </div>
    </div>
  );
}

function Bar({ label, value }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] uppercase tracking-widest mb-1.5">
        <span className="text-zinc-500">{label}</span><span className="text-zinc-300 font-mono">{value}</span>
      </div>
      <Progress value={value} className="h-1.5 bg-zinc-900 [&>div]:bg-blue-500" />
    </div>
  );
}
