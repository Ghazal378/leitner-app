import type { AppState, ExportData } from "../domain/types";
import { readCatalog } from "./catalog";
import { hasCatalog } from "./guards";

export type ImportResult = { ok: true; data: ExportData } | { ok: false; error: string };

export function exportJson(state: ExportData): string {
  return JSON.stringify({ decks: state.decks, cards: state.cards }, null, 2);
}

export function importJson(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "فایل JSON قابل خواندن نیست." };
  }

  if (!hasCatalog(parsed)) return { ok: false, error: "ساختار فایل JSON نامعتبر است." };

  const { data, warnings } = readCatalog(parsed);
  if (warnings.length > 0) return { ok: false, error: warnings[0] };
  return { ok: true, data };
}

export async function importJsonFile(file: Pick<Blob, "text">): Promise<ImportResult> {
  try {
    return importJson(await file.text());
  } catch {
    return { ok: false, error: "خواندن فایل ورودی ممکن نیست." };
  }
}

/** Build the replacement state after the user confirms a validated import. */
export function applyImport(state: AppState, data: ExportData): AppState {
  return { decks: data.decks, cards: data.cards, settings: state.settings, session: null };
}
