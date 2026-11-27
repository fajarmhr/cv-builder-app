"use client";

import { useState, useRef, useId } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText, Loader2, AlertCircle, Check } from "lucide-react";
import { toast } from "sonner";
import type { ResumeData, PersonalInfo } from "@/types/resume";

type ParsedData = Partial<ResumeData>;

export function CVUploader({ trigger }: { trigger?: React.ReactNode }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fieldsId = useId();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [isUploading, setIsUploading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [parsed, setParsed] = useState<ParsedData | null>(null);
  const [rawText, setRawText] = useState("");
  const [dragOver, setDragOver] = useState(false);

  function reset() {
    setStep("upload");
    setParsed(null);
    setRawText("");
    setIsUploading(false);
    setIsCreating(false);
  }

  async function handleFile(file: File) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "docx"].includes(ext)) {
      toast.error("Only PDF and DOCX files are allowed");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large (max 10MB)");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload/parse", { method: "POST", body: formData });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Upload failed");
      }
      const data = await res.json();
      setParsed(data.parsed);
      setRawText(data.rawText);
      setStep("review");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setIsUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function updateParsedField(field: keyof PersonalInfo, value: string) {
    if (!parsed) return;
    setParsed({
      ...parsed,
      personalInfo: { ...parsed.personalInfo!, [field]: value },
    });
  }

  async function handleCreate() {
    if (!parsed) return;
    setIsCreating(true);
    try {
      const createRes = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: parsed.personalInfo?.name || "Uploaded Resume" }),
      });
      const createData = await createRes.json();
      if (!createData.resume) throw new Error("Create failed");

      await fetch(`/api/resumes/${createData.resume.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });

      setOpen(false);
      reset();
      router.push(`/editor/${createData.resume.id}`);
    } catch {
      toast.error("Failed to create resume");
    } finally {
      setIsCreating(false);
    }
  }

  const info = parsed?.personalInfo;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            Upload CV
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="flex max-h-[85dvh] flex-col overflow-auto rounded-2xl border-[var(--c-border)] bg-[var(--c-surface)] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-normal tracking-[-0.025em]">{step === "upload" ? "Upload a résumé" : "Review your résumé"}</DialogTitle>
          <DialogDescription>
            {step === "upload" ? "Import a PDF or DOCX up to 10 MB." : "Check the imported details before opening the editor."}
          </DialogDescription>
        </DialogHeader>

        {step === "upload" && (
          <div
            className={`rounded-xl border border-dashed px-4 py-8 text-center transition-colors sm:py-12 ${dragOver ? "border-[var(--c-accent)] bg-[var(--c-accent)]/10" : "border-[var(--c-border)] bg-[var(--c-surface-3)]"}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            {isUploading ? (
              <div role="status" className="flex flex-col items-center gap-3">
                <Loader2 aria-hidden="true" className="size-7 text-[var(--c-accent)] motion-safe:animate-spin" />
                <p className="text-sm font-medium">Parsing your CV...</p>
              </div>
            ) : (
              <>
                <FileText aria-hidden="true" className="mx-auto mb-3 size-8 text-[var(--c-accent)]" />
                <p className="mb-4 font-medium text-[var(--c-ink)]">Drop your résumé here</p>
                <Button variant="outline" className="rounded-full bg-[var(--c-surface)]" onClick={() => fileInputRef.current?.click()}>
                  Choose a file
                </Button>
                <input ref={fileInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={handleInputChange} />
              </>
            )}
          </div>
        )}

        {step === "review" && parsed && (
          <div className="grid min-h-0 flex-1 gap-4 overflow-auto md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            {/* Parsed fields */}
            <ScrollArea className="min-w-0">
              <div className="space-y-4 md:pr-3">
                <p role="status" className="flex items-center gap-2 text-sm text-[var(--c-muted)]">
                  <Check aria-hidden="true" className="size-4 text-[var(--c-accent)]" />
                  Résumé imported.
                </p>

                <fieldset className="space-y-2.5 rounded-xl border border-[var(--c-border)] p-3">
                  <legend className="px-1 text-sm font-semibold">Personal information</legend>
                  {(["name", "email", "phone", "address", "linkedin", "website"] as const).map((f) => (
                    <div key={f}>
                      <Label htmlFor={`${fieldsId}-${f}`} className="mb-1 text-xs capitalize">{f}</Label>
                      <Input id={`${fieldsId}-${f}`} className="h-9 text-sm" value={info?.[f] || ""} onChange={(e) => updateParsedField(f, e.target.value)} placeholder={`Could not detect ${f}`} />
                    </div>
                  ))}
                </fieldset>

                {parsed.summary && (
                  <fieldset className="border rounded-md p-3">
                    <legend className="text-xs font-semibold px-1">Summary</legend>
                    <textarea className="w-full min-h-[60px] rounded border border-input bg-background px-2 py-1 text-sm resize-y" value={parsed.summary || ""} onChange={(e) => setParsed({ ...parsed, summary: e.target.value })} />
                  </fieldset>
                )}

                {(parsed.workExperience?.length ?? 0) > 0 && (
                  <fieldset className="border rounded-md p-3">
                    <legend className="text-xs font-semibold px-1">Work Experience ({parsed.workExperience!.length})</legend>
                    {parsed.workExperience!.map((exp, i) => (
                      <div key={i} className="text-xs border-b last:border-0 py-1">
                        <span className="font-medium">{exp.company || "?"}</span>
                        {exp.positions?.length
                          ? ` — ${exp.positions.map((p) => p.title).filter(Boolean).join(", ")}`
                          : ""}
                      </div>
                    ))}
                  </fieldset>
                )}

                {(parsed.education?.length ?? 0) > 0 && (
                  <fieldset className="border rounded-md p-3">
                    <legend className="text-xs font-semibold px-1">Education ({parsed.education!.length})</legend>
                    {parsed.education!.map((edu, i) => (
                      <div key={i} className="text-xs border-b last:border-0 py-1">
                        <span className="font-medium">{edu.degree || "?"}</span> — {edu.institution || "?"}
                      </div>
                    ))}
                  </fieldset>
                )}

                {(parsed.skills?.length ?? 0) > 0 && (
                  <fieldset className="border rounded-md p-3">
                    <legend className="text-xs font-semibold px-1">Skills ({parsed.skills!.length})</legend>
                    <p className="text-xs">{parsed.skills!.map(s => s.name).join(", ")}</p>
                  </fieldset>
                )}

                {(parsed.workExperience?.length === 0 && parsed.education?.length === 0 && parsed.skills?.length === 0) && (
                  <div className="flex items-center gap-2 text-sm text-orange-500 p-3 border rounded-md">
                    <AlertCircle className="h-4 w-4" />
                    <span>Could not detect structured data. You can still create the resume and fill in manually.</span>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Raw text */}
            <div className="hidden min-w-0 rounded-xl bg-[var(--c-surface-3)] p-4 md:block">
              <p className="mb-2 text-sm font-semibold text-[var(--c-ink)]">Original text</p>
              <ScrollArea className="h-[42dvh]">
                <pre className="text-xs whitespace-pre-wrap text-muted-foreground">{rawText}</pre>
              </ScrollArea>
            </div>
          </div>
        )}

        {step === "review" && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--c-line)] pt-3">
            <Button variant="outline" onClick={reset} className="rounded-lg">Back</Button>
            <Button onClick={handleCreate} disabled={isCreating} className="rounded-full bg-[var(--c-primary)] text-[var(--c-on-primary)] hover:bg-[var(--c-primary-hover)]">
              {isCreating ? <><Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />Creating…</> : "Create résumé"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
