// Wspólne funkcje pomocnicze.
//
// KONWENCJA DAT: liczby całkowite, BEZ roku zerowego (jak u historyków).
// Ujemna = lata p.n.e. wprost (-1208 => 1208 p.n.e.), dodatnia = lata n.e. wprost (70 => 70 n.e.).
// Różnica jednego roku względem numeracji astronomicznej jest nieistotna przy skali tysiącleci,
// a prosta konwencja jest mniej myląca przy ręcznym wpisywaniu danych.

export function formatYear(year) {
  if (year == null || Number.isNaN(year)) return "?";
  if (year < 0) return `${Math.abs(year)} p.n.e.`;
  if (year === 0) return "1 p.n.e."; // umownie
  return `${year} n.e.`;
}

export function formatYearRange(from, to) {
  return from === to ? formatYear(from) : `${formatYear(from)} – ${formatYear(to)}`;
}

export function slugify(text) {
  const map = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  return text
    .toLowerCase()
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function escapeHtml(str) {
  if (str == null) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// "Ładny" krok znaczników osi (100, 200, 500, 1000...).
export function niceTickStep(rawStep) {
  const steps = [10, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  for (const s of steps) if (rawStep <= s) return s;
  return Math.ceil(rawStep / 5000) * 5000;
}
