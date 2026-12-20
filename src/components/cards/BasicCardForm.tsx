import { useState } from "react";
import type { FormEvent } from "react";
import type { BasicCard, SessionSummary } from "../../domain/types";
import { validateBasicCard } from "../../domain/validation";
import { useAppState } from "../../state/AppStateContext";
import { CardFormActions } from "./CardFormActions";
import { CardTextField } from "./CardTextField";

interface BasicCardFormProps {
  deckId: string;
  card?: BasicCard;
  onSaved: (summary?: SessionSummary) => void;
  onClose: () => void;
}

export function BasicCardForm({ deckId, card, onSaved, onClose }: BasicCardFormProps) {
  const { dispatch } = useAppState();
  const [question, setQuestion] = useState(card?.question ?? "");
  const [answer, setAnswer] = useState(card?.answer ?? "");
  const [attempted, setAttempted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const errors = validateBasicCard(question, answer);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    setSubmitError(null);
    if (errors.question || errors.answer) return;

    const result = card
      ? dispatch({ type: "basic/edit", cardId: card.id, question, answer })
      : dispatch({ type: "basic/create", deckId, question, answer });
    if (result.ok) onSaved(result.summary);
    else setSubmitError(result.error);
  }

  return (
    <form className="card-form" onSubmit={handleSubmit} noValidate>
      <CardTextField
        label="سوال" value={question} error={attempted ? errors.question : null} autoFocus
        onChange={(value) => { setQuestion(value); setSubmitError(null); }}
      />
      <CardTextField
        label="پاسخ" value={answer} error={attempted ? errors.answer : null}
        onChange={(value) => { setAnswer(value); setSubmitError(null); }}
      />
      {submitError && <p className="field-error" role="alert">{submitError}</p>}
      <CardFormActions editing={card !== undefined} onClose={onClose} />
    </form>
  );
}
