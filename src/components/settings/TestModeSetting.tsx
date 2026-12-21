import { useId, useState } from "react";
import { useAppState } from "../../state/AppStateContext";

export function TestModeSetting() {
  const { state, dispatch } = useAppState();
  const [error, setError] = useState<string | null>(null);
  const helpId = useId();
  const enabled = state.settings.testModeMinutes;

  function changeMode(value: boolean) {
    const result = dispatch({ type: "settings/test-mode", enabled: value });
    setError(result.ok ? null : result.error);
  }

  return (
    <section className="surface settings-section">
      <h2>زمان‌بندی مرور</h2>
      <label className="setting-row">
        <span className="setting-text">
          <strong>حالت آزمایشی</strong>
          <span className="secondary-text" id={helpId}>فاصله‌ی مرور را بر حسب دقیقه به‌جای روز محاسبه می‌کند و فقط بر پاسخ‌های بعدی اثر دارد.</span>
        </span>
        <input
          className="settings-switch"
          type="checkbox"
          role="switch"
          aria-label="حالت آزمایشی"
          aria-describedby={helpId}
          checked={enabled}
          onChange={(event) => changeMode(event.target.checked)}
        />
      </label>
      {error && <p className="field-error settings-error" role="alert">{error}</p>}
    </section>
  );
}
