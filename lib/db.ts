import { openDB, type IDBPDatabase } from "idb";
import type { WorkspaceState } from "./types";

const DB_NAME = "anvay_workspace_db";
const DB_VERSION = 1;
const STORE_NAME = "state";
const WORKSPACE_KEY = "active_workspace";

export const EMPTY_WORKSPACE_STATE: WorkspaceState = {
  evidence: [],
  insights: [],
  intentions: [],
  turningPoints: [],
  butterflyConnections: [],
  blindSpots: [],
  missingQuestions: [],
  courtroomRecords: [],
  plans: [],
  strategicPriorities: [],
  quarterMilestones: [],
  scenarios: [],
  story: null,
  chatMessages: [],
  analysisSummary: null,
  consentConfirmed: false,
  sensitiveConsentConfirmed: false,
  consentTimestamp: null,
  demoLoaded: false,
  theme: "light",
};

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadWorkspaceState(): Promise<WorkspaceState> {
  if (typeof window === "undefined") return EMPTY_WORKSPACE_STATE;
  try {
    const db = await getDb();
    const stored = (await db.get(STORE_NAME, WORKSPACE_KEY)) as
      | Partial<WorkspaceState>
      | undefined;
    if (!stored) return EMPTY_WORKSPACE_STATE;
    return {
      ...EMPTY_WORKSPACE_STATE,
      ...stored,
      evidence: (stored.evidence ?? []).map((e) => ({
        ...e,
        privacy: e.privacy ?? (e.isPrivate ? "private" : "public"),
        isPrivate: (e.privacy ?? (e.isPrivate ? "private" : "public")) !== "public",
      })),
    };
  } catch {
    return EMPTY_WORKSPACE_STATE;
  }
}

export async function saveWorkspaceState(state: WorkspaceState): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const db = await getDb();
    await db.put(STORE_NAME, state, WORKSPACE_KEY);
  } catch {
    // Non-fatal in private browsing / quota restricted contexts
  }
}

export async function clearWorkspaceState(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const db = await getDb();
    await db.delete(STORE_NAME, WORKSPACE_KEY);
  } catch {
    // Ignore errors gracefully
  }
}
