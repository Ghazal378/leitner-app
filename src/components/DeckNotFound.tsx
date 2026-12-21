import { Link } from "react-router-dom";
import { PagePlaceholder } from "./PagePlaceholder";

export function DeckNotFound() {
  return (
    <PagePlaceholder title="مجموعه پیدا نشد">
      <p role="alert" className="secondary-text">مجموعه‌ی موردنظر وجود ندارد.</p>
      <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
    </PagePlaceholder>
  );
}
