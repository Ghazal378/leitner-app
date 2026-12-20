interface StorageMessagesProps {
  warnings: string[];
  error: string | null;
  onDismissWarnings: () => void;
  onDismissError: () => void;
}

export function StorageMessages({ warnings, error, onDismissWarnings, onDismissError }: StorageMessagesProps) {
  return (
    <>
      {error && (
        <div className="message message-error" role="alert">
          <div>
            <strong>خطای ذخیره‌سازی</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="button" aria-label="بستن خطای ذخیره‌سازی" onClick={onDismissError}>بستن</button>
        </div>
      )}
      {warnings.length > 0 && (
        <div className="message message-warning" role="status">
          <div>
            <strong>هشدار داده‌های ذخیره‌شده</strong>
            <ul>
              {warnings.map((warning, index) => <li key={`${index}-${warning}`}>{warning}</li>)}
            </ul>
          </div>
          <button type="button" className="button" aria-label="بستن هشدارهای ذخیره‌سازی" onClick={onDismissWarnings}>بستن</button>
        </div>
      )}
    </>
  );
}
