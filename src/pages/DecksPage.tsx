import { useState } from "react";
import { DeckCard } from "../components/decks/DeckCard";
import { DeckForm } from "../components/decks/DeckForm";
import type { Deck } from "../domain/types";
import { useReviewNow } from "../hooks/useReviewNow";
import { useStartStudy } from "../hooks/useStartStudy";
import { useAppState } from "../state/AppStateContext";
import "../styles/decks.css";

type OpenForm = { mode: "create" } | { mode: "edit"; deckId: string };

export function DecksPage() {
  const { state, dispatch } = useAppState();
  const startStudy = useStartStudy();
  const now = useReviewNow(state);
  const [form, setForm] = useState<OpenForm | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const editingDeck = form?.mode === "edit" ? state.decks.find((deck) => deck.id === form.deckId) : undefined;

  function deleteDeck(deck: Deck) {
    setActionError(null);
    if (!window.confirm(`مجموعه «${deck.name}» حذف شود؟ همه‌ی کارت‌ها و جلسه‌ی نیمه‌تمام این مجموعه نیز حذف خواهند شد.`)) return;

    const result = dispatch({ type: "deck/delete", deckId: deck.id });
    if (!result.ok) {
      setActionError(result.error);
      return;
    }
    if (form?.mode === "edit" && form.deckId === deck.id) setForm(null);
  }

  return (
    <section className="page decks-page">
      <header className="decks-heading">
        <h1>مجموعه‌ها</h1>
        <button className="button button-primary" type="button" onClick={() => setForm({ mode: "create" })}>
          مجموعه‌ی جدید
        </button>
      </header>

      {actionError && <p className="message message-error" role="alert">{actionError}</p>}
      {form && (form.mode === "create" || editingDeck) && (
        <DeckForm
          key={form.mode === "create" ? "create" : form.deckId}
          deck={editingDeck}
          onClose={() => setForm(null)}
        />
      )}

      {state.decks.length === 0 ? (
        <div className="surface decks-empty">
          <h2>هنوز مجموعه‌ای وجود ندارد</h2>
          <p className="secondary-text">برای شروع یادگیری، اولین مجموعه‌ی خود را بسازید.</p>
        </div>
      ) : (
        <ul className="decks-grid">
          {state.decks.map((deck) => (
            <li key={deck.id}>
              <DeckCard
                deck={deck}
                cards={state.cards.filter((card) => card.deckId === deck.id)}
                now={now}
                onEdit={() => setForm({ mode: "edit", deckId: deck.id })}
                onDelete={() => deleteDeck(deck)}
                onStartStudy={(timed) => setActionError(startStudy(deck.id, timed))}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
