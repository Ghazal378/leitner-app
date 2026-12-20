import { useState } from "react";
import type { FormEvent } from "react";
import { parseCloze } from "../../domain/cloze";
import type { ClozeCard, SessionSummary } from "../../domain/types";
import { useAppState } from "../../state/AppStateContext";
import { formatNumber } from "../../utils/format";
import { CardFormActions } from "./CardFormActions";
import { CardTextField } from "./CardTextField";

interface ClozeCardFormProps {
  deckId: string;
  card?: ClozeCard;
  onSaved: (summary?: SessionSummary) => void;
  onClose: () => void;
}

export function ClozeCardForm({ deckId, card, onSaved, onClose }: ClozeCardFormProps) {
  const { dispatch } = useAppState();
  const [templateText, setTemplateText] = useState(card?.templateText ?? "");
  const [attempted, setAttempted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const parsed = parseCloze(templateText);
  const error = !parsed.ok && (attempted || templateText.length > 0) ? parsed.error : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    setSubmitError(null);
    if (!parsed.ok) return;

    const result = card
      ? dispatch({ type: "cloze/edit", clozeGroupId: card.clozeGroupId, templateText })
      : dispatch({ type: "cloze/create", deckId, templateText });
    if (result.ok) onSaved(result.summary);
    else setSubmitError(result.error);
  }

  return (
    <form className="card-form" onSubmit={handleSubmit} noValidate>
      {card && <p className="secondary-text">متن اصلی همه‌ی کارت‌های این گروه ویرایش می‌شود. سابقه‌ی مرور جای خالی‌های تغییرنکرده حفظ می‌شود.</p>}
      <CardTextField
        label="متن اصلی" value={templateText} rows={5} error={error} autoFocus
        help="هر کلمه یا عبارت مخفی را داخل [[...]] بنویسید. مثال: [[تهران]] پایتخت [[ایران]] است."
        onChange={(value) => { setTemplateText(value); setSubmitError(null); }}
      />
      <p className="cloze-preview" role="status">
        {card ? "تعداد جای خالی متن" : "تعداد کارت‌های جدید"}: {formatNumber(parsed.ok ? parsed.blanks.length : 0)}
      </p>
      {submitError && <p className="field-error" role="alert">{submitError}</p>}
      <CardFormActions editing={card !== undefined} onClose={onClose} />
    </form>
  );
}
