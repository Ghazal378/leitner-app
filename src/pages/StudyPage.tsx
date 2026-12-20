import { Link } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { useAppState } from "../state/AppStateContext";

export function StudyPage() {
  const { state } = useAppState();

  return (
    <PagePlaceholder title="جلسه‌ی مطالعه">
      {state.session ? (
        <p className="secondary-text">رابط جلسه‌ی مطالعه در مرحله‌ی بعد تکمیل خواهد شد.</p>
      ) : (
        <>
          <p className="secondary-text">جلسه‌ی مطالعه‌ی فعالی وجود ندارد.</p>
          <Link className="button" to="/">مشاهده‌ی مجموعه‌ها</Link>
        </>
      )}
    </PagePlaceholder>
  );
}
