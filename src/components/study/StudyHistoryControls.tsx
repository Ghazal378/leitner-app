interface StudyHistoryControlsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export function StudyHistoryControls({ canUndo, canRedo, onUndo, onRedo }: StudyHistoryControlsProps) {
  return (
    <div className="study-history-actions" role="group" aria-label="تاریخچهٔ پاسخ‌ها">
      <button type="button" className="button" disabled={!canUndo} onClick={onUndo}>واگرد (Undo)</button>
      <button type="button" className="button" disabled={!canRedo} onClick={onRedo}>انجام دوباره (Redo)</button>
    </div>
  );
}
