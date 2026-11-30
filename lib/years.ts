import type { SortKey } from "@/lib/db";

/** The year the board counts. A function: Workers freeze the clock at module load. */
export function currentYear() {
  return new Date().getUTCFullYear();
}

export function parseSort(value: string | string[] | undefined): SortKey {
  return (Array.isArray(value) ? value[0] : value) === "external" ? "external" : "total";
}
