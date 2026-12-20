import { Link, NavLink, Outlet, useMatch } from "react-router-dom";
import { useAppState } from "../state/AppStateContext";
import { StorageMessages } from "./StorageMessages";

const navigation = [
  { to: "/", label: "مجموعه‌ها" },
  { to: "/study", label: "مطالعه" },
  { to: "/cards", label: "همه‌ی کارت‌ها" },
  { to: "/settings", label: "تنظیمات" },
];

export function Layout() {
  const { state, warnings, storageError, dismissWarnings, dismissStorageError } = useAppState();
  const studyRoute = useMatch("/study");
  const sessionDeck = state.decks.find((deck) => deck.id === state.session?.deckId);

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
      <header className="app-header">
        <div className="container header-content">
          <Link className="brand" to="/">جعبه لایتنر</Link>
          <nav className="navigation" aria-label="ناوبری اصلی">
            {navigation.map(({ to, label }) => (
              <NavLink key={to} to={to} end={to === "/"}>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="container main-content" id="main-content" tabIndex={-1}>
        <StorageMessages
          warnings={warnings}
          error={storageError}
          onDismissWarnings={dismissWarnings}
          onDismissError={dismissStorageError}
        />
        {state.session !== null && !studyRoute && (
          <aside className="resume-banner" aria-label="جلسه‌ی نیمه‌تمام">
            <div>
              <strong>جلسه‌ی نیمه‌تمام دارید</strong>
              {sessionDeck && <p className="secondary-text">{sessionDeck.name}</p>}
            </div>
            <Link className="button button-primary" to="/study">ادامه‌ی جلسه‌ی نیمه‌تمام</Link>
          </aside>
        )}
        <Outlet />
      </main>
    </div>
  );
}
