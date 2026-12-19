"use client";

import { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  FileUp,
  Lock,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { Evidence, IngestionFileReport } from "@/lib/types";
import {
  AlertBanner,
  EmptyState,
  PrivacyBadge,
} from "@/components/ui/Badges";

export function VaultSection({
  evidence,
  isUploading,
  uploadProgress,
  lastReports,
  uploadError,
  onIngest,
  onUpdateEvidence,
  onDeleteEvidence,
  onBulkPrivacy,
  onInspectEvidence,
}: {
  evidence: Evidence[];
  isUploading: boolean;
  uploadProgress: string | null;
  lastReports: IngestionFileReport[];
  uploadError: string | null;
  onIngest: (payload: {
    files: File[];
    pastedText: string;
    pastedLabel: string;
    useAi: boolean;
  }) => Promise<void>;
  onUpdateEvidence: (id: string, patch: Partial<Evidence>) => void;
  onDeleteEvidence: (id: string) => void;
  onBulkPrivacy: (isPrivate: boolean) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [pastedLabel, setPastedLabel] = useState("pasted-journal-2026.txt");
  const [useAi, setUseAi] = useState(false);

  // Vault filter & search state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [privacyFilter, setPrivacyFilter] = useState<"all" | "private" | "public">("all");
  const [verifiedFilter, setVerifiedFilter] = useState<"all" | "verified" | "unverified">("all");

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Evidence>>({});

  const categories = useMemo(
    () => Array.from(new Set(evidence.map((e) => e.category))).sort(),
    [evidence]
  );

  const filteredEvidence = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evidence.filter((rec) => {
      if (categoryFilter !== "all" && rec.category !== categoryFilter) return false;
      if (privacyFilter === "private" && !rec.isPrivate) return false;
      if (privacyFilter === "public" && rec.isPrivate) return false;
      if (verifiedFilter === "verified" && !rec.verified) return false;
      if (verifiedFilter === "unverified" && rec.verified) return false;
      if (q) {
        const hay =
          `${rec.id} ${rec.source} ${rec.category} ${rec.date ?? ""} ${rec.excerpt} ${rec.observation} ${rec.contextNote ?? ""}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [evidence, searchQuery, categoryFilter, privacyFilter, verifiedFilter]);

  const handleFileChange = (list: FileList | null) => {
    if (!list) return;
    setSelectedFiles((prev) => [...prev, ...Array.from(list)]);
  };

  const handleSubmitIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0 && !pastedText.trim()) return;
    await onIngest({
      files: selectedFiles,
      pastedText: pastedText.trim(),
      pastedLabel: pastedLabel.trim() || "pasted-journal.txt",
      useAi,
    });
    setSelectedFiles([]);
    setPastedText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const startEdit = (rec: Evidence) => {
    setEditingId(rec.id);
    setEditDraft({
      date: rec.date,
      category: rec.category,
      observation: rec.observation,
      contextNote: rec.contextNote ?? "",
      isPrivate: rec.isPrivate,
      verified: rec.verified,
    });
  };

  const saveEdit = (id: string) => {
    onUpdateEvidence(id, {
      date: editDraft.date ? editDraft.date : null,
      category: (editDraft.category ?? "").trim() || "General",
      observation: (editDraft.observation ?? "").trim(),
      contextNote: (editDraft.contextNote ?? "").trim() || undefined,
      isPrivate: Boolean(editDraft.isPrivate),
      verified: Boolean(editDraft.verified),
    });
    setEditingId(null);
    setEditDraft({});
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            Evidence Vault & Universal Ingestion
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Ingest CSV, JSON, TXT, MD, ICS, PDF, images, audio, or pasted journal text. New records default to <strong>Private</strong> for public sharing.
          </p>
        </div>
        {evidence.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onBulkPrivacy(false)}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              Mark All Public
            </button>
            <button
              type="button"
              onClick={() => onBulkPrivacy(true)}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              Mark All Private
            </button>
          </div>
        )}
      </div>

      {/* Ingestion Panel */}
      <form
        onSubmit={handleSubmitIngest}
        className="rounded-2xl border border-[#1f2b48] bg-[#11192e] p-5 space-y-4"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          {/* File Dropzone */}
          <div className="flex flex-col justify-between rounded-xl border border-dashed border-[#364974] bg-[#0c1324] p-5">
            <div>
              <div className="flex items-center gap-2 text-slate-200 font-medium text-sm">
                <UploadCloud className="h-5 w-5 text-violet-400" aria-hidden="true" />
                Upload Evidence Files (up to 10 files)
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Structured: CSV, JSON, ICS (max 5 MB) · Text: TXT, MD (max 5 MB) · Multimodal (requires AI): PDF, PNG/JPG/WEBP, MP3/WAV/M4A/OGG (max 8 MB)
              </p>
              <input
                ref={fileInputRef}
                id="evidence-file-input"
                type="file"
                multiple
                accept=".csv,.json,.txt,.md,.ics,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,.ogg"
                onChange={(e) => handleFileChange(e.target.files)}
                className="mt-4 block w-full cursor-pointer text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-600 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-violet-500"
              />
            </div>

            {selectedFiles.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs">
                {selectedFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-[#1f2b48] bg-[#11192e] px-3 py-1.5 text-slate-200"
                  >
                    <span className="truncate">
                      {file.name}{" "}
                      <span className="text-slate-400">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="ml-2 text-slate-400 hover:text-rose-300"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Paste Journal Text */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="pasted-journal"
                className="text-sm font-medium text-slate-200"
              >
                Paste Journal or Unstructured Notes
              </label>
              <input
                type="text"
                value={pastedLabel}
                onChange={(e) => setPastedLabel(e.target.value)}
                aria-label="Source label for pasted text"
                className="w-44 rounded-lg border border-[#2d3d64] bg-[#0c1324] px-2.5 py-1 font-mono text-[11px] text-slate-200"
              />
            </div>
            <textarea
              id="pasted-journal"
              rows={5}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={"2026-03-14: Took two weeks off for rest and read two non-fiction books.\n\n2026-08-21: Started rethinking my project scope after late-night burnout."}
              className="w-full rounded-xl border border-[#2d3d64] bg-[#0c1324] p-3 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1f2b48] pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
              className="h-4 w-4 rounded border-[#2d3d64] bg-[#0c1324] accent-violet-500"
            />
            Use Gemini multimodal normalization (required for PDF, image & audio; asks consent first)
          </label>
          <button
            type="submit"
            disabled={isUploading || (selectedFiles.length === 0 && !pastedText.trim())}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            {isUploading ? "Ingesting…" : "Ingest Evidence"}
          </button>
        </div>

        {uploadProgress && (
          <p role="status" className="text-xs font-medium text-violet-300">
            {uploadProgress}
          </p>
        )}
        {uploadError && (
          <AlertBanner variant="error" title="Ingestion Error" message={uploadError} />
        )}

        {lastReports.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Extraction Report
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {lastReports.map((rep, idx) => (
                <div
                  key={`${rep.fileName}-${idx}`}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    rep.status === "error"
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                      : rep.status === "partial"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-100"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-medium">
                    <span className="truncate">{rep.fileName}</span>
                    <span>
                      {rep.recordsExtracted} record(s)
                      {rep.usedAi ? " · Gemini" : " · Local"}
                    </span>
                  </div>
                  {rep.error && <p className="mt-1 text-rose-200">{rep.error}</p>}
                  {rep.warnings && rep.warnings.length > 0 && (
                    <p className="mt-1 opacity-90">{rep.warnings[0]}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#1f2b48] bg-[#0e1527] p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, source, excerpt, observation, date, or note…"
            aria-label="Search evidence vault"
            className="w-full rounded-xl border border-[#2d3d64] bg-[#11192e] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-3 py-2 text-xs text-slate-200"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={privacyFilter}
            onChange={(e) =>
              setPrivacyFilter(e.target.value as "all" | "private" | "public")
            }
            aria-label="Filter by privacy"
            className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-3 py-2 text-xs text-slate-200"
          >
            <option value="all">All privacy</option>
            <option value="private">Private only</option>
            <option value="public">Public only</option>
          </select>
          <select
            value={verifiedFilter}
            onChange={(e) =>
              setVerifiedFilter(e.target.value as "all" | "verified" | "unverified")
            }
            aria-label="Filter by verification status"
            className="rounded-xl border border-[#2d3d64] bg-[#11192e] px-3 py-2 text-xs text-slate-200"
          >
            <option value="all">All verification</option>
            <option value="verified">Verified</option>
            <option value="unverified">Unverified</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      {evidence.length === 0 ? (
        <EmptyState
          icon={<Lock className="h-6 w-6" aria-hidden="true" />}
          title="No evidence records stored yet"
          description="Upload files or paste journal text above to populate your searchable, editable ledger."
        />
      ) : filteredEvidence.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title="No records match your filters"
          description="Try clearing the search query or selecting All categories/privacy."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#1f2b48] bg-[#11192e]">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1f2b48] bg-[#0c1324] text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3 font-semibold">ID & Source</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Category</th>
                <th className="px-3 py-3 font-semibold w-[36%]">Excerpt & Observation</th>
                <th className="px-3 py-3 font-semibold">Privacy & Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2540]">
              {filteredEvidence.map((rec) => {
                const isEditing = editingId === rec.id;
                return (
                  <tr
                    key={rec.id}
                    className="align-top transition-colors hover:bg-[#15203a]/60"
                  >
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => onInspectEvidence(rec.id)}
                        className="font-mono text-[11px] font-medium text-violet-300 hover:underline"
                      >
                        {rec.id}
                      </button>
                      <p className="mt-1 max-w-[160px] truncate text-slate-400" title={rec.source}>
                        {rec.source}
                      </p>
                      {rec.isSynthetic && (
                        <span className="mt-1 inline-block rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Synthetic
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 font-mono text-slate-200 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="date"
                          value={editDraft.date ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, date: e.target.value || null }))
                          }
                          aria-label="Edit date"
                          className="rounded border border-[#2d3d64] bg-[#0c1324] px-2 py-1 text-xs text-slate-100"
                        />
                      ) : (
                        rec.date ?? <span className="text-slate-500">null</span>
                      )}
                    </td>

                    <td className="px-3 py-3.5">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.category ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, category: e.target.value }))
                          }
                          aria-label="Edit category"
                          className="w-28 rounded border border-[#2d3d64] bg-[#0c1324] px-2 py-1 text-xs text-slate-100"
                        />
                      ) : (
                        <span className="rounded-md border border-[#2d3d64] bg-[#0c1324] px-2 py-0.5 text-slate-200">
                          {rec.category}
                        </span>
                      )}
                      {typeof rec.amount === "number" && (
                        <p className="mt-1 font-mono text-[11px] text-emerald-300">
                          {rec.currency ? `${rec.currency} ` : ""}
                          {rec.amount}
                        </p>
                      )}
                    </td>

                    <td className="px-3 py-3.5 space-y-1.5">
                      <p className="text-slate-200 leading-relaxed line-clamp-3">
                        &ldquo;{rec.excerpt}&rdquo;
                      </p>
                      {isEditing ? (
                        <div className="space-y-1.5 pt-1">
                          <textarea
                            rows={2}
                            value={editDraft.observation ?? ""}
                            onChange={(e) =>
                              setEditDraft((prev) => ({
                                ...prev,
                                observation: e.target.value,
                              }))
                            }
                            aria-label="Edit observation"
                            className="w-full rounded border border-[#2d3d64] bg-[#0c1324] p-2 text-xs text-slate-100"
                          />
                          <input
                            type="text"
                            value={editDraft.contextNote ?? ""}
                            onChange={(e) =>
                              setEditDraft((prev) => ({
                                ...prev,
                                contextNote: e.target.value,
                              }))
                            }
                            placeholder="Add personal context note…"
                            aria-label="Add context note"
                            className="w-full rounded border border-[#2d3d64] bg-[#0c1324] px-2 py-1 text-xs text-violet-200 placeholder:text-slate-500"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="text-slate-400 leading-relaxed">
                            {rec.observation}
                          </p>
                          {rec.contextNote && (
                            <p className="rounded bg-violet-500/10 px-2 py-1 text-[11px] text-violet-200">
                              Context: {rec.contextNote}
                            </p>
                          )}
                        </>
                      )}
                    </td>

                    <td className="px-3 py-3.5 space-y-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEvidence(rec.id, { isPrivate: !rec.isPrivate })
                        }
                        title="Toggle privacy status"
                        className="block"
                      >
                        <PrivacyBadge isPrivate={rec.isPrivate} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEvidence(rec.id, { verified: !rec.verified })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${
                          rec.verified
                            ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                            : "border-slate-600/40 bg-slate-800/70 text-slate-400"
                        }`}
                      >
                        {rec.verified ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        )}
                        {rec.verified ? "Verified" : "Mark verified"}
                      </button>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(rec.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500"
                          >
                            <Save className="h-3 w-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-[#2d3d64] px-2 py-1 text-slate-300 hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(rec)}
                            className="rounded-lg border border-[#2d3d64] bg-[#0c1324] p-1.5 text-slate-300 hover:border-violet-500/40 hover:text-violet-200"
                            aria-label={`Edit evidence ${rec.id}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEvidence(rec.id)}
                            className="rounded-lg border border-[#2d3d64] bg-[#0c1324] p-1.5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                            aria-label={`Delete evidence ${rec.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
