/** Match query words across headlines and publisher names, ignoring typography. */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function matchesSearch(
  headline: string,
  publisher: string,
  query: string,
): boolean {
  const terms = normalizeSearch(query).split(" ").filter(Boolean);
  const searchable = normalizeSearch(`${headline} ${publisher}`);
  return terms.every((term) => searchable.includes(term));
}

/** Avoid locale-dependent date ordering when comparing HTML date input values. */
export function istDay(timestamp: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
