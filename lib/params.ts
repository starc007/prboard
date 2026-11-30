import type { SortKey, Visibility } from "@/lib/db";

/** The year the board counts. A function: Workers freeze the clock at module load. */
export function currentYear() {
  return new Date().getUTCFullYear();
}

/** Most rows the board loads. The list is virtualized, so this is a payload limit, not a render one. */
export const BOARD_LIMIT = 1000;

const first =(value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export function parseSort(value: string | string[] | undefined): SortKey {
  return first(value) === "external" ? "external" : "total";
}

export function parseVisibility(value: string | string[] | undefined): Visibility {
  const v = first(value);
  // Public is the default: it's the only view where everyone is measured the same way.
  return v === "all" || v === "private" ? v : "public";
}
