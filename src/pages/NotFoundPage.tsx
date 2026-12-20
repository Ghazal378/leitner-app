import { Link } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";

export function NotFoundPage() {
  return (
    <PagePlaceholder title="صفحه پیدا نشد">
      <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
    </PagePlaceholder>
  );
}
