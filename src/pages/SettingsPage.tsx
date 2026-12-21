import { TestModeSetting } from "../components/settings/TestModeSetting";
import { JsonTransfer } from "../components/settings/JsonTransfer";
import "../styles/settings.css";

export function SettingsPage() {
  return (
    <section className="page settings-page">
      <h1>تنظیمات</h1>
      <TestModeSetting />
      <JsonTransfer />
    </section>
  );
}
