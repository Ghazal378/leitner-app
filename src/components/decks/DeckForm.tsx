import { useId, useState } from "react";
import type { FormEvent } from "react";
import type { Deck } from "../../domain/types";
import { validateDeckName } from "../../domain/validation";
import { useAppState } from "../../state/AppStateContext";

interface DeckFormProps {
  deck?: Deck;
  onClose: () => void;
}

export function DeckForm({ deck, onClose }: DeckFormProps) {
  const { state, dispatch } = useAppState();
  const [name, setName] = useState(deck?.name ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fieldId = useId();
  const errorId = `${fieldId}-error`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateDeckName(name, state.decks, deck?.id);
    setNameError(error);
    setSubmitError(null);
    if (error) return;

    const result = deck
      ? dispatch({ type: "deck/edit", deckId: deck.id, name })
      : dispatch({ type: "deck/create", name });
    if (result.ok) {
      onClose();
    } else if (result.fieldErrors?.name) {
      setNameError(result.fieldErrors.name);
    } else {
      setSubmitError(result.error);
    }
  }

  return (
    <form className="surface deck-form" onSubmit={handleSubmit} noValidate>
      <h2>{deck ? "ویرایش مجموعه" : "مجموعه‌ی جدید"}</h2>
      <div className="deck-form-field">
        <label htmlFor={fieldId}>نام مجموعه</label>
        <input
          id={fieldId}
          autoFocus
          required
          value={name}
          onChange={(event) => {
            const value = event.target.value;
            setName(value);
            if (nameError) setNameError(validateDeckName(value, state.decks, deck?.id));
            setSubmitError(null);
          }}
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? errorId : undefined}
        />
        {nameError && <p id={errorId} className="field-error" role="alert">{nameError}</p>}
      </div>
      {submitError && <p className="field-error" role="alert">{submitError}</p>}
      <div className="page-actions">
        <button className="button button-primary" type="submit">{deck ? "ذخیره‌ی تغییرات" : "ایجاد مجموعه"}</button>
        <button className="button" type="button" onClick={onClose}>انصراف</button>
      </div>
    </form>
  );
}
