"use client";

import { useMemo, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Calendar,
  Download,
  Edit3,
  FileUp,
  FolderGit2,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import Papa from "papaparse";
import { getPrivacyLevel, sanitizeCsvCell } from "@/lib/evidence-utils";
import type { Evidence, IngestionFileReport, PrivacyLevel } from "@/lib/types";
import {
  AlertBanner,
  CategoryChip,
  EmptyState,
  PrivacyBadge,
} from "@/components/ui/Badges";

const SOURCE_TILES = [
  { id: "journal", label: "Journal", sub: "Notes, Logs", icon: BookOpen },
  { id: "calendar", label: "Calendar", sub: ".ics, .csv", icon: Calendar },
  { id: "expenses", label: "Expenses", sub: "CSV", icon: Receipt },
  { id: "projects", label: "Projects", sub: "Logs, Tasks", icon: FolderGit2 },
  { id: "activity", label: "Activity", sub: "Fitness, etc.", icon: Activity },
  { id: "manual", label: "Manual", sub: "Add record", icon: Plus },
];

export function VaultSection({
  evidence,
  isUploading,
  uploadProgress,
  lastReports,
  uploadError,
  onIngest,
  onAddManualEvidence,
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
  onAddManualEvidence: (record: {
    date: string | null;
    category: string;
    excerpt: string;
    observation: string;
    source: string;
    privacy: PrivacyLevel;
    amount?: number;
    currency?: string;
  }) => void;
  onUpdateEvidence: (id: string, patch: Partial<Evidence>) => void;
  onDeleteEvidence: (id: string) => void;
  onBulkPrivacy: (privacy: PrivacyLevel) => void;
  onInspectEvidence: (id: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [pastedLabel, setPastedLabel] = useState("pasted-journal-2026.txt");
  const [useAi, setUseAi] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [privacyFilter, setPrivacyFilter] = useState<"all" | PrivacyLevel>("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Evidence>>({});

  const [manualOpen, setManualOpen] = useState(false);
  const [manualDate, setManualDate] = useState("");
  const [manualCategory, setManualCategory] = useState("Personal Growth");
  const [manualSource, setManualSource] = useState("manual-entry");
  const [manualPrivacy, setManualPrivacy] = useState<PrivacyLevel>("private");
  const [manualExcerpt, setManualExcerpt] = useState("");
  const [manualObservation, setManualObservation] = useState("");
  const [manualAmount, setManualAmount] = useState("");

  const categories = useMemo(
    () => Array.from(new Set(evidence.map((e) => e.category))).sort(),
    [evidence]
  );

  const filteredEvidence = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evidence.filter((rec) => {
      const level = getPrivacyLevel(rec);
      if (categoryFilter !== "all" && rec.category !== categoryFilter) return false;
      if (privacyFilter !== "all" && level !== privacyFilter) return false;
      if (q) {
        const hay =
          `${rec.id} ${rec.source} ${rec.category} ${rec.date ?? ""} ${rec.excerpt} ${rec.observation} ${rec.contextNote ?? ""}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [evidence, searchQuery, categoryFilter, privacyFilter]);

  const exportVaultCsv = () => {
    const csv = Papa.unparse(
      evidence.map((e) => ({
        id: sanitizeCsvCell(e.id),
        source: sanitizeCsvCell(e.source),
        date: sanitizeCsvCell(e.date ?? ""),
        category: sanitizeCsvCell(e.category),
        excerpt: sanitizeCsvCell(e.excerpt),
        observation: sanitizeCsvCell(e.observation),
        amount: e.amount ?? "",
        currency: sanitizeCsvCell(e.currency ?? ""),
        privacy: getPrivacyLevel(e),
        verified: e.verified,
      }))
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anvay-evidence-vault.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleTileClick = (tileId: string) => {
    if (tileId === "manual") {
      setManualOpen(true);
      return;
    }
    if (tileId === "journal") {
      setPastedLabel("journal-entry.txt");
      document.getElementById("pasted-journal")?.focus();
      return;
    }
    fileInputRef.current?.click();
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

  const submitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualExcerpt.trim()) return;
    const numeric = manualAmount.trim() ? Number(manualAmount) : undefined;
    onAddManualEvidence({
      date: manualDate || null,
      category: manualCategory.trim() || "Personal Growth",
      source: manualSource.trim() || "manual-entry",
      privacy: manualPrivacy,
      excerpt: manualExcerpt.trim(),
      observation:
        manualObservation.trim() || `Manual record: ${manualExcerpt.trim().slice(0, 140)}`,
      ...(typeof numeric === "number" && Number.isFinite(numeric)
        ? { amount: numeric, currency: "USD" }
        : {}),
    });
    setManualExcerpt("");
    setManualObservation("");
    setManualAmount("");
    setManualDate("");
    setManualOpen(false);
  };

  const saveEdit = (id: string) => {
    const level = editDraft.privacy ?? "private";
    onUpdateEvidence(id, {
      date: editDraft.date ? editDraft.date : null,
      category: (editDraft.category ?? "").trim() || "General",
      observation: (editDraft.observation ?? "").trim(),
      contextNote: (editDraft.contextNote ?? "").trim() || undefined,
      privacy: level,
      isPrivate: level !== "public",
    });
    setEditingId(null);
    setEditDraft({});
  };

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1
            className="font-editorial text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ color: "var(--text-primary)" }}
          >
            Evidence Vault
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Your personal repository of memories, records, and milestones. Automatic duplicate detection and three-tier privacy controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {evidence.length > 0 && (
            <button
              type="button"
              onClick={exportVaultCsv}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-card)",
                color: "var(--text-primary)",
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent-emerald)" }}
          >
            <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
            Import Data
          </button>
        </div>
      </div>

      {/* 6 Source-type import tiles matching mockup */}
      <section aria-label="Import source shortcuts" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {SOURCE_TILES.map(({ id, label, sub, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => handleTileClick(id)}
            className="editorial-card flex flex-col items-center justify-center rounded-2xl px-3 py-4 text-center transition-transform hover:-translate-y-0.5"
          >
            <Icon className="h-5 w-5" style={{ color: "var(--accent-emerald)" }} aria-hidden="true" />
            <span className="mt-2 text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
              {label}
            </span>
            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              {sub}
            </span>
          </button>
        ))}
      </section>

      {/* Manual record drawer card */}
      {manualOpen && (
        <form
          onSubmit={submitManual}
          className="editorial-card rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-medium" style={{ color: "var(--text-primary)" }}>
              Add Manual Memory or Record
            </h2>
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              aria-label="Close manual entry"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              aria-label="Record date"
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
            />
            <input
              type="text"
              value={manualCategory}
              onChange={(e) => setManualCategory(e.target.value)}
              placeholder="Category"
              aria-label="Category"
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
            />
            <select
              value={manualPrivacy}
              onChange={(e) => setManualPrivacy(e.target.value as PrivacyLevel)}
              aria-label="Privacy level"
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
            >
              <option value="private">Private (default)</option>
              <option value="public">Public</option>
              <option value="sensitive">Sensitive</option>
            </select>
            <input
              type="number"
              step="0.01"
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              placeholder="Optional amount"
              aria-label="Optional numeric amount"
              className="rounded-xl border px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
            />
          </div>
          <input
            type="text"
            value={manualSource}
            onChange={(e) => setManualSource(e.target.value)}
            placeholder="Source label"
            aria-label="Source label"
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
          />
          <textarea
            rows={2}
            required
            value={manualExcerpt}
            onChange={(e) => setManualExcerpt(e.target.value)}
            placeholder="Exact memory, excerpt, or factual entry…"
            aria-label="Excerpt"
            className="w-full rounded-xl border p-3 text-sm"
            style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
          />
          <input
            type="text"
            value={manualObservation}
            onChange={(e) => setManualObservation(e.target.value)}
            placeholder="Optional factual observation"
            aria-label="Observation"
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: "var(--bg-canvas-elevated)", borderColor: "var(--border-subtle)" }}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="rounded-lg border px-3 py-1.5 text-xs"
              style={{ borderColor: "var(--border-strong)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: "var(--accent-emerald)" }}
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      {/* Upload + Paste Ingestion Form */}
      <form
        onSubmit={handleSubmitIngest}
        className="editorial-card rounded-2xl p-5 space-y-4"
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div
            className="rounded-xl border border-dashed p-4"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-canvas-elevated)",
            }}
          >
            <label
              htmlFor="evidence-file-input"
              className="block text-xs font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Drop or select files (CSV, JSON, ICS, TXT, MD, PDF, images, audio)
            </label>
            <input
              ref={fileInputRef}
              id="evidence-file-input"
              type="file"
              multiple
              accept=".csv,.json,.txt,.md,.ics,.pdf,.png,.jpg,.jpeg,.webp,.mp3,.wav,.m4a,.ogg"
              onChange={(e) =>
                e.target.files &&
                setSelectedFiles((prev) => [...prev, ...Array.from(e.target.files!)])
              }
              className="mt-3 block w-full cursor-pointer text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#1f5c45] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            {selectedFiles.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs">
                {selectedFiles.map((f, idx) => (
                  <li
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1"
                    style={{ backgroundColor: "var(--bg-muted)" }}
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pasted-journal" className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>
                Paste journal, notes, or retrospective
              </label>
              <input
                type="text"
                value={pastedLabel}
                onChange={(e) => setPastedLabel(e.target.value)}
                aria-label="Source label for pasted text"
                className="w-40 rounded-lg border px-2 py-1 font-mono text-[11px]"
                style={{
                  backgroundColor: "var(--bg-canvas-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>
            <textarea
              id="pasted-journal"
              rows={3}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="2026-03-14: Completed two-week sprint retrospective…"
              className="w-full rounded-xl border p-2.5 text-sm"
              style={{
                backgroundColor: "var(--bg-canvas-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <label className="flex cursor-pointer items-center gap-2 text-xs" style={{ color: "var(--text-secondary)" }}>
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
              className="h-4 w-4 rounded accent-[#1f5c45]"
            />
            Use Gemini multimodal normalization (PDF/image/audio & unstructured notes)
          </label>
          <button
            type="submit"
            disabled={isUploading || (selectedFiles.length === 0 && !pastedText.trim())}
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-45"
            style={{ backgroundColor: "var(--accent-emerald)" }}
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            {isUploading ? "Ingesting…" : "Ingest Evidence"}
          </button>
        </div>

        {uploadProgress && (
          <p role="status" className="text-xs font-medium" style={{ color: "var(--accent-emerald-text)" }}>
            {uploadProgress}
          </p>
        )}
        {uploadError && <AlertBanner variant="error" title="Ingestion Error" message={uploadError} />}
        {lastReports.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {lastReports.map((rep, idx) => (
              <div
                key={`${rep.fileName}-${idx}`}
                className="rounded-xl border px-3 py-2 text-xs"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor:
                    rep.status === "error"
                      ? "var(--accent-rose-soft)"
                      : "var(--accent-emerald-soft)",
                  color:
                    rep.status === "error"
                      ? "var(--accent-rose-text)"
                      : "var(--accent-emerald-text)",
                }}
              >
                <span className="font-semibold">{rep.fileName}</span> —{" "}
                {rep.recordsExtracted} added
                {rep.duplicatesSkipped ? ` · ${rep.duplicatesSkipped} duplicate(s) skipped` : ""}
                {rep.error ? ` · ${rep.error}` : ""}
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Search & Filters matching mockup */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your records…"
            aria-label="Search evidence vault"
            className="w-full rounded-xl border py-2 pl-9 pr-3 text-sm"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-subtle)" }}
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            value={privacyFilter}
            onChange={(e) => setPrivacyFilter(e.target.value as "all" | PrivacyLevel)}
            aria-label="Filter by privacy"
            className="rounded-xl border px-3 py-2 text-xs"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-subtle)" }}
          >
            <option value="all">All Privacy</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
            <option value="sensitive">Sensitive</option>
          </select>
          {evidence.length > 0 && (
            <button
              type="button"
              onClick={() => onBulkPrivacy("public")}
              className="rounded-xl border px-3 py-2 text-xs font-medium"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-card)" }}
            >
              Set All Public
            </button>
          )}
        </div>
      </div>

      {/* Ledger Table */}
      {evidence.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
          title="Your Evidence Vault is empty"
          description="Use any import tile above, upload files, or paste journal entries to populate your ledger."
        />
      ) : (
        <div className="editorial-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr
                className="border-b text-[11px] uppercase tracking-wider"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-canvas-elevated)",
                  color: "var(--text-muted)",
                }}
              >
                <th className="px-4 py-3 font-semibold">Record</th>
                <th className="px-3 py-3 font-semibold">Category</th>
                <th className="px-3 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Privacy</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {filteredEvidence.map((rec) => {
                const level = getPrivacyLevel(rec);
                const isEditing = editingId === rec.id;
                return (
                  <tr
                    key={rec.id}
                    className="align-top transition-colors"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <td className="px-4 py-3.5 max-w-md">
                      <button
                        type="button"
                        onClick={() => onInspectEvidence(rec.id)}
                        className="font-medium text-left hover:underline"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {rec.excerpt.slice(0, 120)}
                        {rec.excerpt.length > 120 ? "…" : ""}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                        <span>{rec.id}</span>
                        <span>· {rec.source}</span>
                        {typeof rec.amount === "number" && (
                          <span style={{ color: "var(--accent-emerald-text)" }}>
                            · {rec.currency ?? "USD"} {rec.amount.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {isEditing && (
                        <input
                          type="text"
                          value={editDraft.contextNote ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, contextNote: e.target.value }))
                          }
                          placeholder="Add context note…"
                          className="mt-2 w-full rounded-lg border px-2 py-1 text-xs"
                          style={{
                            backgroundColor: "var(--bg-canvas-elevated)",
                            borderColor: "var(--border-strong)",
                          }}
                        />
                      )}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.category ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, category: e.target.value }))
                          }
                          className="w-28 rounded-lg border px-2 py-1 text-xs"
                          style={{
                            backgroundColor: "var(--bg-canvas-elevated)",
                            borderColor: "var(--border-strong)",
                          }}
                        />
                      ) : (
                        <CategoryChip category={rec.category} />
                      )}
                    </td>
                    <td className="px-3 py-3.5 font-mono whitespace-nowrap" style={{ color: "var(--text-secondary)" }}>
                      {isEditing ? (
                        <input
                          type="date"
                          value={editDraft.date ?? ""}
                          onChange={(e) =>
                            setEditDraft((prev) => ({ ...prev, date: e.target.value || null }))
                          }
                          className="rounded-lg border px-2 py-1 text-xs"
                          style={{
                            backgroundColor: "var(--bg-canvas-elevated)",
                            borderColor: "var(--border-strong)",
                          }}
                        />
                      ) : (
                        rec.date ?? "Undated"
                      )}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <select
                        value={isEditing ? editDraft.privacy ?? level : level}
                        onChange={(e) => {
                          const next = e.target.value as PrivacyLevel;
                          if (isEditing) {
                            setEditDraft((prev) => ({ ...prev, privacy: next }));
                          } else {
                            onUpdateEvidence(rec.id, {
                              privacy: next,
                              isPrivate: next !== "public",
                            });
                          }
                        }}
                        aria-label={`Privacy level for ${rec.id}`}
                        className="rounded-full border px-2 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: "var(--bg-canvas-elevated)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <option value="public">Public</option>
                        <option value="private">Private</option>
                        <option value="sensitive">Sensitive</option>
                      </select>
                      <div className="mt-1">
                        <PrivacyBadge isPrivate={rec.isPrivate} privacy={level} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(rec.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-white"
                            style={{ backgroundColor: "var(--accent-emerald)" }}
                          >
                            <Save className="h-3 w-3" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border px-2 py-1 text-xs"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rec.id);
                              setEditDraft({
                                date: rec.date,
                                category: rec.category,
                                contextNote: rec.contextNote ?? "",
                                privacy: level,
                              });
                            }}
                            aria-label={`Edit ${rec.id}`}
                            className="rounded-lg border p-1.5 hover:opacity-80"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEvidence(rec.id)}
                            aria-label={`Delete ${rec.id}`}
                            className="rounded-lg border p-1.5 hover:opacity-80"
                            style={{
                              borderColor: "var(--border-subtle)",
                              color: "var(--accent-rose-text)",
                            }}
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
