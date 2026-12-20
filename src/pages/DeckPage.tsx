import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CardEditor } from "../components/cards/CardEditor";
import { CardListItem } from "../components/cards/CardListItem";
import { DeckStudyControls } from "../components/decks/DeckStudyControls";
import { PagePlaceholder } from "../components/PagePlaceholder";
import type { Card, Deck, SessionSummary } from "../domain/types";
import { useReviewNow } from "../hooks/useReviewNow";
import { useStartStudy } from "../hooks/useStartStudy";
import { useAppState } from "../state/AppStateContext";
import "../styles/decks.css";
import "../styles/cards.css";

type OpenEditor = { mode: "create" } | { mode: "edit"; cardId: string };

export function DeckPage() {
  const { deckId } = useParams();
  const { state } = useAppState();
  const deck = state.decks.find((item) => item.id === deckId);

  if (!deck) {
    return (
      <PagePlaceholder title="مجموعه پیدا نشد">
        <p role="alert" className="secondary-text">مجموعه‌ی موردنظر وجود ندارد.</p>
        <Link className="button" to="/">بازگشت به مجموعه‌ها</Link>
      </PagePlaceholder>
    );
  }

  return <DeckContent key={deck.id} deck={deck} />;
}

function DeckContent({ deck }: { deck: Deck }) {
  const { state, dispatch } = useAppState();
  const navigate = useNavigate();
  const now = useReviewNow(state);
  const startStudy = useStartStudy();
  const [editor, setEditor] = useState<OpenEditor | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const cards = state.cards.filter((card) => card.deckId === deck.id);
  const editingCard = editor?.mode === "edit" ? cards.find((card) => card.id === editor.cardId) : undefined;

  function onSaved(summary?: SessionSummary) {
    setEditor(null);
    if (summary) navigate("/study");
  }

  function deleteCard(card: Card) {
    setActionError(null);
    if (!window.confirm("این کارت حذف شود؟ حذف آن قابل بازگشت نیست.")) return;

    const result = dispatch({ type: "card/delete", cardId: card.id });
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    if (editor?.mode === "edit" && editor.cardId === card.id) setEditor(null);
    if (result.summary) navigate("/study");
  }

  return (
    <section className="page deck-detail">
      <Link className="back-link" to="/">بازگشت به مجموعه‌ها</Link>
      <header className="decks-heading">
        <h1>{deck.name}</h1>
        <button type="button" className="button button-primary" onClick={() => setEditor({ mode: "create" })}>افزودن کارت</button>
      </header>
      {actionError && <p className="message message-error" role="alert">{actionError}</p>}

      <section className="surface deck-overview" aria-label="وضعیت مطالعه‌ی مجموعه">
        <DeckStudyControls cards={cards} now={now} onStartStudy={(timed) => setActionError(startStudy(deck.id, timed))} />
        <div className="page-actions">
          <Link className="button" to={`/quiz/${encodeURIComponent(deck.id)}`}>آزمون نوشتاری</Link>
        </div>
      </section>

      {editor && (editor.mode === "create" || editingCard) && (
        <CardEditor
          key={editor.mode === "create" ? "create" : editor.cardId}
          deckId={deck.id}
          card={editingCard}
          onSaved={onSaved}
          onClose={() => setEditor(null)}
        />
      )}

      <section className="page" aria-label="کارت‌های مجموعه">
        <h2>کارت‌های مجموعه</h2>
        {cards.length === 0 ? (
          <div className="surface cards-empty">
            <p className="secondary-text">برای شروع، یک کارت به مجموعه اضافه کنید.</p>
            <button type="button" className="button button-primary" onClick={() => setEditor({ mode: "create" })}>افزودن اولین کارت</button>
          </div>
        ) : (
          <ul className="cards-grid">
            {cards.map((card) => (
              <li key={card.id}>
                <CardListItem
                  card={card}
                  now={now}
                  onEdit={() => setEditor({ mode: "edit", cardId: card.id })}
                  onDelete={() => deleteCard(card)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
