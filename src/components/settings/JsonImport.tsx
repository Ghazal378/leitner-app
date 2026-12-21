import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { ExportData } from "../../domain/types";
import { useAppState } from "../../state/AppStateContext";
import { importJsonFile } from "../../storage/json";
import { formatNumber } from "../../utils/format";

type ImportState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "confirm"; data: ExportData; fileName: string; error?: string }
  | { status: "error"; message: string }
  | { status: "success" };

export function JsonImport() {
  const { dispatch } = useAppState();
  const [view, setView] = useState<ImportState>({ status: "idle" });
  const fileInput = useRef<HTMLInputElement>(null);
  const loading = view.status === "loading";

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setView({ status: "loading" });
    const result = await importJsonFile(file);
    if (!result.ok) {
      setView({ status: "error", message: result.error });
      return;
    }
    setView({ status: "confirm", data: result.data, fileName: file.name });
  }

  function confirmImport() {
    if (view.status !== "confirm") return;
    const result = dispatch({ type: "import/replace", data: view.data });
    if (result.ok) setView({ status: "success" });
    else setView({ ...view, error: result.error });
  }

  return (
    <div className="json-import">
      <div className="setting-text">
        <h3>ورود JSON</h3>
        <p className="secondary-text">فایلی از مجموعه‌ها و کارت‌ها برای بازیابی داده‌ها انتخاب کنید.</p>
      </div>
      <button type="button" className="button json-select-button" disabled={loading || view.status === "confirm"} onClick={() => fileInput.current?.click()}>انتخاب فایل JSON</button>
      <input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={selectFile} />

      {loading && <p role="status" className="secondary-text">در حال خواندن و اعتبارسنجی فایل…</p>}
      {view.status === "error" && <p className="message message-error" role="alert">{view.message}</p>}
      {view.status === "success" && <p className="import-success" role="status">مجموعه‌ها و کارت‌ها با موفقیت جایگزین شدند.</p>}
      {view.status === "confirm" && (
        <div className="import-confirmation">
          <strong>جایگزینی داده‌های فعلی</strong>
          <p dir="auto">{view.fileName}</p>
          <p>{formatNumber(view.data.decks.length)} مجموعه و {formatNumber(view.data.cards.length)} کارت</p>
          <p>با تأیید شما، مجموعه‌ها و کارت‌های فعلی جایگزین و جلسه‌ی نیمه‌تمام پاک می‌شود. تنظیمات فعلی حفظ می‌شوند.</p>
          {view.error && <p className="field-error settings-error" role="alert">{view.error}</p>}
          <div className="page-actions">
            <button type="button" className="button import-replace-button" onClick={confirmImport}>تأیید و جایگزینی</button>
            <button type="button" className="button" onClick={() => setView({ status: "idle" })}>انصراف</button>
          </div>
        </div>
      )}
    </div>
  );
}
