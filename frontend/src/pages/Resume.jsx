import React, { useEffect, useRef, useState } from "react";
import AppShell from "../components/AppShell";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import { UploadCloud, FileText as FileIcon, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function Resume() {
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    try { const r = await api.get("/resume"); setResume(r.data); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const upload = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) { toast.error("PDF only"); return; }
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const res = await api.post("/resume/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setResume({ ...res.data, filename: file.name });
      toast.success("Resume parsed");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Upload failed");
    } finally { setUploading(false); }
  };

  return (
    <AppShell>
      <div className="p-6 md:p-10 max-w-5xl" data-testid="resume-page">
        <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Resume</div>
        <h1 className="font-display text-4xl mt-2 mb-8">Personalize with your resume</h1>

        {/* Uploader */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); upload(e.dataTransfer.files?.[0]); }}
          className={`border-2 border-dashed ${dragOver ? "border-blue-500 bg-blue-500/5" : "border-zinc-800"} bg-zinc-950 p-12 text-center rounded-[4px] transition-colors`}
          data-testid="resume-dropzone"
        >
          <UploadCloud size={32} className="mx-auto text-zinc-500 mb-4" strokeWidth={1.5} />
          <div className="font-display text-xl">Drop your resume PDF here</div>
          <div className="text-sm text-zinc-500 mt-1">or browse from your device · max 10MB</div>
          <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={(e) => upload(e.target.files?.[0])} data-testid="resume-file-input" />
          <Button onClick={() => fileRef.current?.click()} disabled={uploading} className="mt-6 bg-blue-600 hover:bg-blue-700 rounded-[4px]" data-testid="resume-upload-btn">
            {uploading ? "Parsing…" : "Choose file"}
          </Button>
        </div>

        {/* Extracted data */}
        {loading ? null : resume && (resume.skills?.length || resume.summary) ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 border border-zinc-800 bg-zinc-950 p-6">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-2">
                <FileIcon size={12} /> {resume.filename || "Resume"}
              </div>
              <div className="font-display text-xl mb-3">Summary</div>
              <p className="text-zinc-300 text-sm leading-relaxed">{resume.summary || "—"}</p>

              <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mt-8 mb-3">Extracted skills</div>
              <div className="flex flex-wrap gap-2">
                {(resume.skills || []).map((s) => (
                  <span key={s} className="text-[10px] uppercase tracking-widest bg-zinc-900 px-2.5 py-1.5 border border-zinc-800" data-testid={`skill-chip-${s}`}>{s}</span>
                ))}
              </div>
            </div>
            <div className="border border-zinc-800 bg-zinc-950 p-6">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-3">
                <Sparkles size={12} className="text-blue-500" /> Suggested roles
              </div>
              {(resume.suggested_roles || []).length ? (
                <ul className="space-y-2">
                  {resume.suggested_roles.map((r) => (
                    <li key={r} className="flex items-center justify-between text-sm border-b border-zinc-900 pb-2">
                      <span>{r}</span>
                      <Link to="/interview/new" state={{ role: r }} className="text-xs text-blue-400 hover:text-blue-300">Practice →</Link>
                    </li>
                  ))}
                </ul>
              ) : <div className="text-sm text-zinc-500">—</div>}
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
