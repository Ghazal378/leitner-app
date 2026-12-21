import { useState } from "react";
import { useAppState } from "../../state/AppStateContext";
import { exportJson } from "../../storage/json";
import { JsonImport } from "./JsonImport";

export function JsonTransfer() {
  const { state } = useAppState();
  const [error, setError] = useState<string | null>(null);

  function download() {
    setError(null);
    let url: string | null = null;
    const link = document.createElement("a");
    try {
      const file = new Blob([exportJson(state)], { type: "application/json;charset=utf-8" });
      url = URL.createObjectURL(file);
      link.href = url;
      link.download = "leitner.json";
      document.body.appendChild(link);
      link.click();
    } catch {
      setError("ساخت یا دانلود فایل خروجی ممکن نیست.");
    } finally {
      link.remove();
      if (url !== null) {
        const downloadUrl = url;
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      }
    }
  }

  return (
    <section className="surface settings-section">
      <h2>ورود و خروج داده‌ها</h2>
      <div className="setting-row">
        <div className="setting-text">
          <h3>خروجی JSON</h3>
          <p className="secondary-text">مجموعه‌ها و کارت‌های خود را در یک فایل ذخیره کنید.</p>
        </div>
        <button type="button" className="button button-primary" onClick={download}>دانلود فایل JSON</button>
      </div>
      {error && <p className="field-error settings-error" role="alert">{error}</p>}
      <JsonImport />
    </section>
  );
}
