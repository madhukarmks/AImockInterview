import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Mic, MicOff, Camera, CameraOff, StopCircle, Send, Timer as TimerIcon } from "lucide-react";
import { toast } from "sonner";
import FeedbackModal from "../components/FeedbackModal";

const TIME_PER_Q = 180; // 3 min per question

export default function InterviewSession() {
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(TIME_PER_Q);
  const [listening, setListening] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState([]);
  const [webcamOn, setWebcamOn] = useState(false);
  const [finalFeedback, setFinalFeedback] = useState(null);
  const [open, setOpen] = useState(false);

  const recognitionRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const baseAnswerRef = useRef("");

  useEffect(() => {
    const raw = sessionStorage.getItem("iv_session");
    if (!raw) { navigate("/interview/new"); return; }
    setSession(JSON.parse(raw));
  }, [navigate]);

  // Timer
  useEffect(() => {
    if (!session) return;
    setTimeLeft(TIME_PER_Q);
    setAnswer("");
    baseAnswerRef.current = "";
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(id); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [idx, session]);

  // Speech recognition setup
  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error("Voice input not supported in this browser"); return; }
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    baseAnswerRef.current = answer ? answer.trim() + " " : "";
    rec.onresult = (e) => {
      let interim = "", final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t + " "; else interim += t;
      }
      if (final) baseAnswerRef.current += final;
      setAnswer((baseAnswerRef.current + interim).trim());
    };
    rec.onerror = () => { setListening(false); };
    rec.onend = () => { setListening(false); };
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  // Webcam
  const toggleWebcam = async () => {
    if (webcamOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      setWebcamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setWebcamOn(true);
    } catch { toast.error("Webcam access denied"); }
  };

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    try { recognitionRef.current?.stop(); } catch {}
  }, []);

  if (!session) return null;
  const question = session.questions[idx];
  const isLast = idx === session.questions.length - 1;
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");
  const danger = timeLeft <= 30;

  const submit = async () => {
    if (listening) try { recognitionRef.current?.stop(); } catch {}
    setEvaluating(true);
    try {
      const res = await api.post("/interviews/evaluate", {
        question, answer, role: session.role, difficulty: session.difficulty,
      });
      const evalData = res.data;
      const newEvals = [...evaluations, { question, answer, ...evalData }];
      setEvaluations(newEvals);

      if (isLast) {
        // Compute overall + verdict
        const avg = (k) => Math.round(newEvals.reduce((s, e) => s + (e[k] || 0), 0) / newEvals.length);
        const overall_scores = {
          avg_confidence: avg("confidence"),
          avg_clarity: avg("clarity"),
          avg_technical: avg("technical_accuracy"),
        };
        const vr = await api.post("/interviews/verdict", {
          role: session.role, evaluations: newEvals,
        });
        const overall = { ...overall_scores, verdict: vr.data.verdict, reasoning: vr.data.reasoning };
        const durationSec = Math.round((Date.now() - session.started_at) / 1000);
        const saved = await api.post("/interviews/save", {
          role: session.role, difficulty: session.difficulty, duration_seconds: durationSec,
          questions: newEvals, overall,
        });
        setFinalFeedback({ saved: saved.data, evaluations: newEvals, overall });
        setOpen(true);
      } else {
        setIdx((i) => i + 1);
        toast.success("Answer scored — next question");
      }
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Evaluation failed");
    } finally {
      setEvaluating(false);
    }
  };

  const endEarly = async () => {
    if (!confirm("End interview now? You can resume later by starting a new session.")) return;
    sessionStorage.removeItem("iv_session");
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-white flex flex-col" data-testid="session-page">
      {/* Top bar */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-xl h-14 flex items-center justify-between px-4 md:px-8">
        <div className="flex items-center gap-4">
          <div className="font-display text-lg">Interview<span className="text-blue-500">AI</span></div>
          <div className="hidden md:block text-xs text-zinc-500 font-mono uppercase tracking-widest">
            {session.role} · {session.difficulty} · Q{idx + 1}/{session.questions.length}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 font-mono text-lg tabular-nums ${danger ? "text-red-400" : "text-zinc-200"}`} data-testid="timer">
            <TimerIcon size={16} /> {mm}:{ss}
          </div>
          <Button variant="outline" size="sm" onClick={endEarly} className="bg-transparent border-zinc-800 hover:bg-zinc-900 rounded-[4px] gap-2" data-testid="end-early-btn">
            <StopCircle size={14} /> End
          </Button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0">
        {/* Left — Question + webcam */}
        <div className="border-r border-zinc-800 p-8 lg:p-12 flex flex-col gap-8">
          <div className="text-[10px] uppercase tracking-[0.3em] text-blue-400 font-mono">Question {idx + 1} of {session.questions.length}</div>
          <h2 className="font-display text-2xl lg:text-3xl leading-snug" data-testid="question-text">{question}</h2>
          <div className="flex-1" />
          <div className="border border-zinc-800 bg-zinc-950 relative overflow-hidden" style={{ aspectRatio: "16/9" }}>
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" data-testid="webcam-video" />
            {!webcamOn && (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-600 text-xs uppercase tracking-widest font-mono">
                Webcam off
              </div>
            )}
            <div className="absolute bottom-3 right-3">
              <Button size="sm" variant="outline" onClick={toggleWebcam} className="bg-black/60 backdrop-blur border-zinc-700 hover:bg-zinc-900 rounded-[4px]" data-testid="webcam-toggle-btn">
                {webcamOn ? <><CameraOff size={14} className="mr-1.5" /> Stop</> : <><Camera size={14} className="mr-1.5" /> Start</>}
              </Button>
            </div>
          </div>
        </div>

        {/* Right — Answer */}
        <div className="p-8 lg:p-12 flex flex-col gap-5 min-h-[60vh]">
          <div className="flex items-center justify-between">
            <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Your answer</div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={toggleMic}
              className={`rounded-[4px] gap-2 border-zinc-800 bg-transparent hover:bg-zinc-900 ${listening ? "text-red-400 border-red-500/40 pulse-rec" : "text-zinc-300"}`}
              data-testid="mic-toggle-btn"
            >
              {listening ? <><MicOff size={14} /> Stop voice</> : <><Mic size={14} /> Voice input</>}
            </Button>
          </div>
          <textarea
            value={answer}
            onChange={(e) => { setAnswer(e.target.value); baseAnswerRef.current = e.target.value; }}
            placeholder="Type or use voice input to answer…"
            className="flex-1 min-h-[240px] bg-zinc-950 border border-zinc-800 focus:border-blue-500 focus:ring-0 focus:outline-none p-5 font-mono text-sm leading-relaxed resize-none rounded-[4px]"
            data-testid="answer-textarea"
          />
          <div className="flex items-center justify-between">
            <div className="text-xs text-zinc-500 font-mono">{answer.length} chars · {answer.trim().split(/\s+/).filter(Boolean).length} words</div>
            <Button onClick={submit} disabled={evaluating || !answer.trim()} className="bg-blue-600 hover:bg-blue-700 rounded-[4px] h-11 px-6 gap-2" data-testid="submit-answer-btn">
              {evaluating ? "Evaluating…" : isLast ? (<>Finish interview <Send size={14} /></>) : (<>Next question <Send size={14} /></>)}
            </Button>
          </div>
        </div>
      </div>

      {finalFeedback && (
        <FeedbackModal
          open={open}
          onOpenChange={setOpen}
          evaluations={finalFeedback.evaluations}
          overall={finalFeedback.overall}
          onClose={() => {
            sessionStorage.removeItem("iv_session");
            navigate("/history");
          }}
        />
      )}
    </div>
  );
}
