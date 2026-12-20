import { Link } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { useAppState } from "../state/AppStateContext";

export function DecksPage() {
  const { state } = useAppState();

  return (
    <PagePlaceholder title="مجموعه‌ها">
      {state.decks.length === 0 ? (
        <p className="secondary-text">هنوز مجموعه‌ای وجود ندارد.</p>
      ) : (
        <ul className="deck-links">
          {state.decks.map((deck) => (
            <li key={deck.id}>
              <Link to={`/decks/${encodeURIComponent(deck.id)}`}>{deck.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </PagePlaceholder>
  );
}
