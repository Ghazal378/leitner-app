import type { TimestampMs } from "../domain/types";

const numberFormat = new Intl.NumberFormat("fa-IR");
const reviewFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function formatReviewTime(timestamp: TimestampMs): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? "زمان نامشخص" : reviewFormat.format(date);
}
