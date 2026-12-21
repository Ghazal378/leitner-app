import type { Card } from "./types";

export function compareCreatedAtAndId(first: Card, second: Card): number {
  const byCreation = first.createdAt - second.createdAt;
  if (byCreation !== 0) return byCreation;
  if (first.id < second.id) return -1;
  if (first.id > second.id) return 1;
  return 0;
}
