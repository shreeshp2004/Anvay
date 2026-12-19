"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Compass,
  Database,
  EyeOff,
  FileSearch,
  Fingerprint,
  Gavel,
  GitBranch,
  LayoutDashboard,
  MessageSquareText,
  Milestone,
  Moon,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import type { Evidence, NavSection } from "@/lib/types";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export function CommandPalette({
  open,
  evidence,
  theme,
  onClose,
  onNavigate,
  onInspectEvidence,
  onRunAnalysis,
  onLoadDemo,
  onToggleTheme,
}: {
  open: boolean;
  evidence: Evidence[];
  theme: "light" | "dark";
  onClose: () => void;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (id: string) => void;
  onRunAnalysis: () => void;
  onLoadDemo: () => void;
  onToggleTheme: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: "act-demo", group: "Quick Actions", label: "Load Synthetic Demo Dataset", icon: Database, action: onLoadDemo },
      ...(evidence.length > 0
        ? [{ id: "act-analyze", group: "Quick Actions", label: "Run Gemini Analysis", icon: Sparkles, action: onRunAnalysis }]
        : []),
      { id: "act-theme", group: "Quick Actions", label: `Switch to ${theme === "light" ? "Dark" : "Light"} Mode`, icon: theme === "light" ? Moon : Sun, action: onToggleTheme },
      { id: "nav-overview", group: "Navigation", label: "Overview", icon: LayoutDashboard, action: () => onNavigate("overview") },
      { id: "nav-vault", group: "Navigation", label: "Evidence Vault", icon: Database, action: () => onNavigate("vault") },
      { id: "nav-fp", group: "Navigation", label: "Life Fingerprint", icon: Fingerprint, action: () => onNavigate("fingerprint") },
      { id: "nav-tp", group: "Navigation", label: "Turning Points", icon: Milestone, action: () => onNavigate("turning-points") },
      { id: "nav-court", group: "Navigation", label: "AI Courtroom", icon: Gavel, action: () => onNavigate("courtroom") },
      { id: "nav-blind", group: "Navigation", label: "Blind Spots", icon: EyeOff, action: () => onNavigate("blind-spots") },
      { id: "nav-bf", group: "Navigation", label: "Butterfly Effect", icon: GitBranch, action: () => onNavigate("butterfly") },
      { id: "nav-ask", group: "Navigation", label: "Ask ANVAY", icon: MessageSquareText, action: () => onNavigate("ask") },
      { id: "nav-future", group: "Navigation", label: "Future Architect", icon: Compass, action: () => onNavigate("future") },
      { id: "nav-story", group: "Navigation", label: "Story Studio", icon: BookOpen, action: () => onNavigate("story") },
    ];

    const q = query.trim().toLowerCase();
    const matchedBase = q
      ? base.filter((i) => `${i.label} ${i.group}`.toLowerCase().includes(q))
      : base;

    const matchedEvidence: CommandItem[] = q
      ? evidence
          .filter((e) =>
            `${e.id} ${e.excerpt} ${e.category} ${e.date ?? ""}`.toLowerCase().includes(q)
          )
          .slice(0, 6)
          .map((e) => ({
            id: `ev-${e.id}`,
            group: "Evidence Records",
            label: e.excerpt.slice(0, 72),
            sub: `${e.id} · ${e.date ?? "Undated"} · ${e.category}`,
            icon: FileSearch,
            action: () => onInspectEvidence(e.id),
          }))
      : [];

    return [...matchedBase, ...matchedEvidence];
  }, [query, evidence, theme, onLoadDemo, onRunAnalysis, onToggleTheme, onNavigate, onInspectEvidence]);

  if (!open) return null;

  const safeIndex = Math.min(selectedIndex, Math.max(0, items.length - 1));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && items[safeIndex]) {
      e.preventDefault();
      items[safeIndex].action();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="editorial-card w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 border-b px-4 py-3"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Jump to screen, run analysis, or search evidence…"
            aria-label="Search commands and evidence"
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <kbd
            className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
          >
            Esc
          </kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {items.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              No matching commands or evidence records.
            </li>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === safeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors"
                    style={{
                      backgroundColor: active ? "var(--accent-emerald-soft)" : "transparent",
                      color: active ? "var(--accent-emerald-text)" : "var(--text-primary)",
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.label}</p>
                      {item.sub && (
                        <p className="truncate font-mono text-[10px] opacity-75">{item.sub}</p>
                      )}
                    </div>
                    <span className="text-[10px] opacity-65">{item.group}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
