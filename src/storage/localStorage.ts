import type { AppState } from "../domain/types";
import { readCatalog } from "./catalog";
import { hasCatalog, readSettings } from "./guards";
import { readSession } from "./sessionGuard";

export const STORAGE_KEY = "leitner:v1";

type StorageAccess = Pick<Storage, "getItem" | "setItem">;

export type LoadResult =
  | { ok: true; state: AppState; warnings: string[] }
  | { ok: false; state: AppState; error: string };

export type SaveResult = { ok: true } | { ok: false; error: string };

export function createEmptyState(): AppState {
  return { decks: [], cards: [], session: null, settings: { testModeMinutes: false } };
}

export function loadState(storage?: Pick<StorageAccess, "getItem">): LoadResult {
  let raw: string | null;
  try {
    raw = (storage ?? globalThis.localStorage).getItem(STORAGE_KEY);
  } catch {
    return { ok: false, state: createEmptyState(), error: "خواندن داده‌های ذخیره‌شده ممکن نیست." };
  }

  if (raw === null) return { ok: true, state: createEmptyState(), warnings: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: true, state: createEmptyState(), warnings: ["داده‌های ذخیره‌شده قابل خواندن نیستند."] };
  }

  if (!hasCatalog(parsed)) {
    return { ok: true, state: createEmptyState(), warnings: ["ساختار داده‌های ذخیره‌شده نامعتبر است."] };
  }

  const { data, warnings } = readCatalog(parsed);
  const settings = readSettings(parsed.settings);
  const session = readSession(parsed.session, data.decks, data.cards);

  if (!settings) warnings.push("تنظیمات نامعتبر یا مفقود به مقدار پیش‌فرض برگشت.");
  if (!session && parsed.session !== null) warnings.push("جلسهٔ مفقود یا نامعتبر پاک شد.");

  return {
    ok: true,
    state: { ...data, settings: settings ?? { testModeMinutes: false }, session },
    warnings,
  };
}

/** Persist the proposed state before committing it to application memory. */
export function saveState(state: AppState, storage?: Pick<StorageAccess, "setItem">): SaveResult {
  try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch {
    return { ok: false, error: "ذخیرهٔ تغییرات ممکن نیست." };
  }
}
