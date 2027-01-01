export const SAVE_KEY = "tanya-wake-up-v1";

export interface SaveData {
  version: 1;
  best: number;
  muted: boolean;
  runs: number;
}

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return { version: 1, best: 0, muted: false, runs: 0 };
}

function whole(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

export function loadSave(storage: KeyValueStorage | null | undefined): SaveData {
  if (!storage) return defaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw) as Partial<SaveData> | null;
    if (!data || typeof data !== "object") return defaultSave();
    return {
      version: 1,
      best: whole(data.best) ?? 0,
      muted: Boolean(data.muted),
      runs: whole(data.runs) ?? 0,
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(storage: KeyValueStorage | null | undefined, data: SaveData): void {
  if (!storage) return;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify({ ...data, version: 1 }));
  } catch {
    /* private mode / quota — the run still continues */
  }
}

export function browserStorage(): KeyValueStorage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const probe = "__tanya_probe__";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}
