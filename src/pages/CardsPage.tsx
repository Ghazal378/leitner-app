import { useState } from "react";
import { Link } from "react-router-dom";
import { CardFilters } from "../components/cards/CardFilters";
import { CardListItem } from "../components/cards/CardListItem";
import { filterCards } from "../domain/cardSearch";
import type { CardFilterStatus } from "../domain/types";
import { useReviewNow } from "../hooks/useReviewNow";
import { useAppState } from "../state/AppStateContext";
import { formatNumber } from "../utils/format";
import "../styles/cards.css";

export function CardsPage() {
  const { state } = useAppState();
  const now = useReviewNow(state);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CardFilterStatus>("all");
  const visibleCards = filterCards(state.cards, search, status, now);
  const decksById = new Map(state.decks.map((deck) => [deck.id, deck]));

  function resetFilters() {
    setSearch("");
    setStatus("all");
  }

  return (
    <section className="page">
      <h1>همه‌ی کارت‌ها</h1>
      <CardFilters search={search} status={status} onSearch={setSearch} onStatus={setStatus} />

      {state.cards.length === 0 ? (
        <div className="surface cards-empty">
          <h2>هنوز کارتی وجود ندارد</h2>
          <Link className="button button-primary" to="/">مشاهده‌ی مجموعه‌ها</Link>
        </div>
      ) : visibleCards.length === 0 ? (
        <div className="surface cards-empty">
          <h2>کارتی با جست‌وجو و فیلتر فعلی پیدا نشد</h2>
          <button type="button" className="button" onClick={resetFilters}>پاک کردن فیلترها</button>
        </div>
      ) : (
        <>
          <p className="secondary-text" role="status">نمایش {formatNumber(visibleCards.length)} از {formatNumber(state.cards.length)} کارت</p>
          <ul className="cards-grid">
            {visibleCards.map((card) => (
              <li key={card.id}><CardListItem card={card} now={now} deck={decksById.get(card.deckId)} /></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
