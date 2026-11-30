import type { SortKey } from "@/lib/db";

/** Years we count and show, newest first. A function: Workers freeze the clock at module load. */
export function getYears() {
  const current = new Date().getUTCFullYear();
  return [current, current - 1];
}

export function parseYear(value: string | string[] | undefined) {
  const years = getYears();
  const n = Number(Array.isArray(value) ? value[0] : value);
  return years.includes(n) ? n : years[0];
}

export function parseSort(value: string | string[] | undefined): SortKey {
  return (Array.isArray(value) ? value[0] : value) === "external" ? "external" : "total";
}
