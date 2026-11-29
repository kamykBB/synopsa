// Serializer kanoniczny plików danych. JEDNO MIEJSCE PRAWDY o układzie JSON w data/.
// Zasady (żeby diffy w gicie dotyczyły tylko zmienionych pól, a merge był bezkonfliktowy):
//   - jedno pole rekordu w jednej linii, kolejność pól wg KEY_ORDER (nieznane pola na końcu, w kolejności z pliku),
//   - tablice skalarów w jednej linii; tablice obiektów / par współrzędnych: jeden element na linię,
//   - małe obiekty (geometry punktu) w jednej linii, duże (fulfillment) po jednym polu w linii,
//   - wcięcie 2 spacje, LF, końcowy newline. Długie teksty zostają w jednej linii.
// Własności (sprawdza editor/selftest.html): JSON.parse(serialize(x)) deep-równe x oraz serialize jest idempotentne.

export const KEY_ORDER = [
  "id", "name", "aliases", "noLink", "type", "category", "layer", "section", "abbr", "order", "region",
  "startYear", "endYear", "confidence",
  "passage", "description", "ancientContext", "compositionNote", "fulfillment", "typology", "teaching",
  "historicalSignificance", "biblicalSignificance",
  "culture", "language",
  "compositionPlace", "compositionAuthors", "compositionSources", "stages",
  "tradition", "dating", "languageGenre", "structure", "sourcesNote", "witnesses", "canonicity", "debates",
  "author", "publisher", "year",
  "color", "areaColor", "geometry",
  "wiki", "articles",
  "relatedLocations", "relatedEvents", "references",
];
const RANK = new Map(KEY_ORDER.map((k, i) => [k, i]));
const INLINE_MAX = 90;

const isScalar = (v) => v === null || typeof v !== "object";
const isScalarArray = (v) => Array.isArray(v) && v.every(isScalar);

/** Sortuje klucze rekordu wg KEY_ORDER; nieznane zostają na końcu w oryginalnej kolejności. */
export function orderKeys(rec) {
  const keys = Object.keys(rec);
  const known = keys.filter((k) => RANK.has(k)).sort((a, b) => RANK.get(a) - RANK.get(b));
  return [...known, ...keys.filter((k) => !RANK.has(k))];
}

/** Zapis w jednej linii: [a, b], { "k": v }. */
function inline(v) {
  if (isScalar(v)) return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(inline).join(", ")}]`;
  const entries = Object.keys(v).map((k) => `${JSON.stringify(k)}: ${inline(v[k])}`);
  return entries.length ? `{ ${entries.join(", ")} }` : "{}";
}

/** Wartość pola; `ind` to wcięcie linii, w której zaczyna się pole. */
function fmt(v, ind) {
  if (isScalar(v)) return JSON.stringify(v);
  if (Array.isArray(v)) {
    if (v.length === 0 || isScalarArray(v)) return inline(v);
    return `[\n${v.map((item) => `${ind}  ${inline(item)}`).join(",\n")}\n${ind}]`;
  }
  const keys = Object.keys(v);
  if (keys.length === 0) return "{}";
  const flat = keys.every((k) => isScalar(v[k]) || isScalarArray(v[k]));
  const one = inline(v);
  if (flat && one.length <= INLINE_MAX) return one;
  return `{\n${keys.map((k) => `${ind}  ${JSON.stringify(k)}: ${fmt(v[k], `${ind}  `)}`).join(",\n")}\n${ind}}`;
}

/** Jeden rekord jako blok z jednym polem w linii. */
export function serializeRecord(rec, ind = "    ") {
  const lines = orderKeys(rec).map((k) => `${ind}  ${JSON.stringify(k)}: ${fmt(rec[k], `${ind}  `)}`);
  return `${ind}{\n${lines.join(",\n")}\n${ind}}`;
}

/** Cały plik danych: { ...pola nagłówkowe (np. _comment), "records": [...] }. */
export function serializeFile(file) {
  const head = Object.keys(file).filter((k) => k !== "records");
  const parts = head.map((k) => `  ${JSON.stringify(k)}: ${fmt(file[k], "  ")}`);
  const records = file.records ?? [];
  parts.push(records.length ? `  "records": [\n${records.map((r) => serializeRecord(r)).join(",\n")}\n  ]` : `  "records": []`);
  return `{\n${parts.join(",\n")}\n}\n`;
}

/** Porównanie strukturalne (kolejność kluczy bez znaczenia). */
export function deepEqual(a, b) {
  if (a === b) return true;
  if (isScalar(a) || isScalar(b)) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}
