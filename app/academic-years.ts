import type { Row } from "./model";

// The first year is the active term. Future choices are for editing only.
export function academicYearChoices(years: number[], rows: Row[]) {
  const current = years[0];
  const options = new Set(Array.from({ length: 6 }, (_, i) => current + i));
  const existing = rows
    .filter((r) => ["person", "house", "pledge"].includes(r.kind))
    .map((r) => Number(r.data.year))
    .filter((year) => Number.isInteger(year) && year >= 1000 && year <= 9999);
  for (const year of [...years, ...existing, current - 1, current - 2].sort(
    (a, b) => b - a,
  ))
    options.add(year);
  return [...options];
}

export function directoryYear(rows: Row[], years: number[], index: number) {
  if (index === 0) return String(years[0]);
  const available = years.find((year) =>
    rows.some(
      (r) =>
        Number(r.data.year) === year &&
        (index === 2
          ? r.kind === "house"
          : r.kind === "person" && r.data.tag === "บริหาร"),
    ),
  );
  return String(available ?? years[0]);
}
