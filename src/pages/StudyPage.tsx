import { Link } from "react-router-dom";
import { PagePlaceholder } from "../components/PagePlaceholder";
import { StudySessionContent } from "../components/study/StudySessionContent";
import { StudyResult } from "../components/study/StudyResult";
import type { StudyViewState } from "../domain/types";
import { useAppState } from "../state/AppStateContext";
import "../styles/study.css";

export function StudyPage() {
  const { state, summary, dismissSummary } = useAppState();
  const session = state.session;

  if (!session) {
    if (summary) {
      const view: Extract<StudyViewState, { status: "finished" }> = { status: "finished", summary };
      return <StudyResult view={view} onClose={dismissSummary} />;
    }

    return (
      <PagePlaceholder title="جلسه‌ی مطالعه">
        <p className="secondary-text">جلسه‌ی مطالعه‌ی فعالی وجود ندارد.</p>
        <Link className="button button-primary" to="/">بازگشت به مجموعه‌ها</Link>
      </PagePlaceholder>
    );
  }

  const currentId = session.cardIds[session.currentIndex];
  const card = state.cards.find((item) => item.id === currentId && item.deckId === session.deckId);
  const deck = state.decks.find((item) => item.id === session.deckId);

  return (
    <StudySessionContent
      key={JSON.stringify([session.deckId, session.startedAt, session.timed])}
      session={session}
      card={card}
      deckName={deck?.name}
    />
  );
}
