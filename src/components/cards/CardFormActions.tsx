export function CardFormActions({ editing, onClose }: { editing: boolean; onClose: () => void }) {
  return (
    <div className="page-actions">
      <button type="submit" className="button button-primary">{editing ? "ذخیره‌ی تغییرات" : "افزودن کارت"}</button>
      <button type="button" className="button" onClick={onClose}>انصراف</button>
    </div>
  );
}
