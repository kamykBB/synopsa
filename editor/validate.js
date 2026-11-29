// Walidacja rekordu przed zapisem. Reguły zgodne z scripts/audit.ps1.
// Wynik: [{ level: "error" | "warn", field, msg }]. Błędy blokują zapis, ostrzeżenia nie.

import { MIN_DESC, CONFIDENCE_VALUES, GEOMETRY_KINDS } from "./schema.js";

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const blank = (v) => v == null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);

/**
 * @param rec   rekord po złożeniu z formularza
 * @param coll  kolekcja ze schematu
 * @param ctx   { idIndex: Map(id -> { rec }), rowIds: Set, range: {min,max} }
 * @param opts  { isNew }
 */
export function validateRecord(rec, coll, ctx, { isNew }) {
  const out = [];
  const err = (field, msg) => out.push({ level: "error", field, msg });
  const warn = (field, msg) => out.push({ level: "warn", field, msg });

  for (const f of coll.fields) {
    if (f.required && blank(rec[f.key])) err(f.key, `Pole „${f.label}” jest wymagane.`);
  }

  if (rec.id) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(rec.id)) err("id", "Id może zawierać tylko małe litery bez polskich znaków, cyfry i myślniki.");
    if (isNew && ctx.idIndex.has(rec.id)) err("id", `Id „${rec.id}” jest już użyte (${ctx.idIndex.get(rec.id).rec.name}).`);
    if (isNew && ctx.rowIds.has(rec.id)) err("id", `Id „${rec.id}” jest zajęte przez wiersz osi czasu.`);
  }

  const timelineLike = coll.fields.some((f) => f.key === "category" && f.source === "rows");
  if (timelineLike && rec.category && !ctx.rowIds.has(rec.category)) err("category", `Nie ma wiersza osi „${rec.category}”.`);

  const hasYears = coll.fields.some((f) => f.key === "startYear");
  if (hasYears) {
    const { min, max } = ctx.range;
    if (timelineLike) {
      if (!isNum(rec.startYear)) err("startYear", "Podaj rok początku.");
      if (!isNum(rec.endYear)) err("endYear", "Podaj rok końca (dla zdarzenia jednorazowego taki sam jak początek).");
    }
    if (isNum(rec.startYear) && isNum(rec.endYear) && rec.startYear > rec.endYear) err("endYear", "Koniec jest wcześniejszy niż początek.");
    for (const k of ["startYear", "endYear"]) {
      if (isNum(rec[k]) && (rec[k] < min || rec[k] > max)) warn(k, `Rok ${rec[k]} jest poza zakresem osi (${min}…${max}).`);
    }
  }

  if (rec.confidence && !CONFIDENCE_VALUES.includes(rec.confidence)) err("confidence", "Nieznana wartość pewności datowania.");
  if (timelineLike && !rec.confidence) warn("confidence", "Brak pewności datowania.");

  for (const field of ["relatedLocations", "relatedEvents"]) {
    for (const id of rec[field] ?? []) {
      if (!ctx.idIndex.has(id) && id !== rec.id) err(field, `Nie ma rekordu o id „${id}”.`);
      if (id === rec.id) warn(field, "Wpis wskazuje sam siebie.");
    }
  }
  for (const ref of rec.references ?? []) {
    if (/^(src|bib)-/.test(ref) && !ctx.idIndex.has(ref)) warn("references", `„${ref}” wygląda na id, ale takiego rekordu nie ma.`);
  }

  if (rec.geometry) {
    const g = rec.geometry;
    const min = GEOMETRY_KINDS[g.kind];
    if (!min) err("geometry", "Nieznany rodzaj geometrii.");
    else if (g.kind === "point") {
      if (!Array.isArray(g.coords) || g.coords.length !== 2 || !g.coords.every(isNum)) err("geometry", "Punkt wymaga współrzędnych [szerokość, długość].");
    } else if (!Array.isArray(g.coords) || g.coords.length < min || !g.coords.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum))) {
      err("geometry", g.kind === "area" ? "Obszar wymaga co najmniej 3 punktów." : "Trasa wymaga co najmniej 2 punktów.");
    }
    if (Array.isArray(g.coords)) {
      const pts = g.kind === "point" ? [g.coords] : g.coords;
      if (pts.some((p) => Array.isArray(p) && (Math.abs(p[0]) > 90 || Math.abs(p[1]) > 180))) err("geometry", "Współrzędne poza zakresem (szerokość ±90, długość ±180).");
    }
  }

  if (!blank(rec.description) && String(rec.description).trim().length < MIN_DESC) warn("description", `Opis ma mniej niż ${MIN_DESC} znaków.`);
  if (!blank(rec.wiki) && !/^https?:\/\//.test(rec.wiki)) err("wiki", "Adres musi zaczynać się od https://");
  if (blank(rec.wiki) && coll.id !== "sources" && coll.id !== "narratives" && coll.id !== "formation") warn("wiki", "Brak linku do Wikipedii.");
  for (const a of rec.articles ?? []) {
    if (a.url && !/^https?:\/\//.test(a.url)) err("articles", `Adres artykułu „${a.title ?? ""}” musi zaczynać się od https://`);
  }
  return out;
}

/** Rekordy, które wskazują na dany id (w polach relacji i odniesień). */
export function findReferrers(id, idIndex) {
  const out = [];
  for (const [otherId, { rec }] of idIndex) {
    if (otherId === id) continue;
    if ([...(rec.relatedLocations ?? []), ...(rec.relatedEvents ?? []), ...(rec.references ?? [])].includes(id)) out.push(rec);
  }
  return out;
}
