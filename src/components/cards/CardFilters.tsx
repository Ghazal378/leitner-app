import { useId } from "react";
import type { CardFilterStatus } from "../../domain/types";

interface CardFiltersProps {
  search: string;
  status: CardFilterStatus;
  onSearch: (value: string) => void;
  onStatus: (value: CardFilterStatus) => void;
}

const options: { value: CardFilterStatus; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "due", label: "سررسیدشده" },
  { value: "not-due", label: "سررسیدنشده" },
];

export function CardFilters({ search, status, onSearch, onStatus }: CardFiltersProps) {
  const searchId = useId();
  const statusName = useId();

  return (
    <div className="surface card-filters">
      <div className="card-search-field">
        <label htmlFor={searchId}>جست‌وجوی سوال و پاسخ</label>
        <input id={searchId} type="search" dir="auto" value={search} onChange={(event) => onSearch(event.target.value)} />
      </div>
      <fieldset className="card-filter-status">
        <legend>وضعیت مرور</legend>
        <div className="card-filter-options">
          {options.map((option) => (
            <label key={option.value} className={status === option.value ? "card-filter-option is-selected" : "card-filter-option"}>
              <input type="radio" name={statusName} checked={status === option.value} onChange={() => onStatus(option.value)} />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
