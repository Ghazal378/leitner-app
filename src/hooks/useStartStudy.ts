import { useNavigate } from "react-router-dom";
import { useAppState } from "../state/AppStateContext";

export function useStartStudy() {
  const { state, dispatch } = useAppState();
  const navigate = useNavigate();

  return (deckId: string, timed: boolean): string | null => {
    const replaceExisting = state.session !== null;
    if (replaceExisting && !window.confirm("یک جلسه‌ی نیمه‌تمام دارید. جلسه‌ی قبلی بسته شود و جلسه‌ی جدید شروع شود؟ پاسخ‌های ثبت‌شده حفظ می‌شوند.")) return null;

    const result = dispatch({ type: "session/start", deckId, timed, replaceExisting });
    if (!result.ok) return result.error;

    navigate("/study");
    return null;
  };
}
