import { useId, useState } from "react";
import type { Card, SessionSummary } from "../../domain/types";
import { BasicCardForm } from "./BasicCardForm";
import { ClozeCardForm } from "./ClozeCardForm";

interface CardEditorProps {
  deckId: string;
  card?: Card;
  onSaved: (summary?: SessionSummary) => void;
  onClose: () => void;
}

export function CardEditor({ deckId, card, onSaved, onClose }: CardEditorProps) {
  const [type, setType] = useState<Card["type"]>(card?.type ?? "basic");
  const typeName = useId();
  const title = card?.type === "cloze" ? "ویرایش گروه جای خالی" : card ? "ویرایش کارت معمولی" : "افزودن کارت جدید";

  return (
    <section className="surface card-editor">
      <h2>{title}</h2>
      {!card && (
        <fieldset className="card-type-picker">
          <legend>نوع کارت</legend>
          <label><input type="radio" name={typeName} checked={type === "basic"} onChange={() => setType("basic")} /> کارت معمولی</label>
          <label><input type="radio" name={typeName} checked={type === "cloze"} onChange={() => setType("cloze")} /> کارت جای خالی</label>
        </fieldset>
      )}
      {type === "basic" ? (
        <BasicCardForm deckId={deckId} card={card?.type === "basic" ? card : undefined} onSaved={onSaved} onClose={onClose} />
      ) : (
        <ClozeCardForm deckId={deckId} card={card?.type === "cloze" ? card : undefined} onSaved={onSaved} onClose={onClose} />
      )}
    </section>
  );
}
