// Klikalne wzmianki w opisach: znajduje w tekście nazwy rekordów (miejsca, państwa, osoby, wydarzenia, narracje).
// Dopasowanie jest przybliżone, bo polskie słowa się odmieniają: porównujemy rdzenie wyrazów (bez 1–2 końcowych liter),
// bez polskich znaków i wielkości liter. Rekord może mieć pole "aliases" (dodatkowe nazwy) albo "noLink": true (nie linkuj).

import { fold } from "./utils.js";

const WORD = /[\p{L}\p{N}]+/gu;
const MIN_NAME = 4;

/** Rdzeń wyrazu nazwy: odcina końcówki fleksyjne (krótkie wyrazy zostają bez zmian). */
const stemOf = (w) => (w.length >= 7 ? w.slice(0, -2) : w.length >= 5 ? w.slice(0, -1) : w);
const tokens = (s) => (fold(s).match(WORD) ?? []);

export function createMentionLinker(model) {
  // pierwszy rdzeń → lista wpisów { id, stems: [rdzenie], max: [maks. długości wyrazów] }
  const byFirst = new Map();
  const seen = new Map(); // znormalizowana nazwa → id (lub null, gdy wieloznaczna)

  const candidates = [...model.byId.values()].filter((r) =>
    (r.kind === "location" || r.kind === "timeline" || r.geometry) && !r.noLink && !r.id.startsWith("canon-") && !r.id.startsWith("comp-"));

  // Nazwy rekordu: pełna (bez nawiasów), człon przed " — " (np. "Etemenanki", "Sychem") i aliasy z danych.
  const namesOf = (rec) => {
    const full = rec.name?.replace(/\s*\(.*?\)\s*/g, " ").trim();
    const head = full?.split(/\s+[—–]\s+/)[0];
    return [...new Set([full, head, ...(rec.aliases ?? [])].filter(Boolean))];
  };
  for (const rec of candidates) {
    for (const name of namesOf(rec)) {
      const toks = tokens(name);
      if (!toks.length || toks.join("").length < MIN_NAME) continue;
      const key = toks.join(" ");
      if (seen.has(key) && seen.get(key) !== rec.id) {
        // Wspólny człon (np. "Egipt"): wygrywa miejsce na mapie (obszar, miasto), inaczej nazwa jest wieloznaczna.
        if (seen.get(key) === null) continue;
        const other = model.byId.get(seen.get(key));
        const place = (r) => r?.kind === "location";
        if (place(rec) && !place(other)) seen.set(key, rec.id);
        else if (!(place(other) && !place(rec))) seen.set(key, null);
        continue;
      }
      seen.set(key, rec.id);
    }
  }
  for (const rec of candidates) {
    for (const name of namesOf(rec)) {
      const toks = tokens(name);
      if (!toks.length || toks.join("").length < MIN_NAME || seen.get(toks.join(" ")) !== rec.id) continue;
      const entry = { id: rec.id, stems: toks.map(stemOf), max: toks.map((t) => t.length + 3) };
      const list = byFirst.get(entry.stems[0]) ?? [];
      list.push(entry);
      byFirst.set(entry.stems[0], list);
    }
  }
  for (const list of byFirst.values()) list.sort((a, b) => b.stems.length - a.stems.length);

  const fits = (word, stem, max) => word.startsWith(stem) && word.length <= max;

  /** Znajduje wzmianki: [{ start, end, id }] bez nakładania się; rekord linkowany raz, `selfId` pomijany. */
  function find(text, selfId) {
    const words = [...String(text).matchAll(WORD)].map((m) => ({ start: m.index, end: m.index + m[0].length, w: fold(m[0]) }));
    const out = [];
    const used = new Set([selfId]);
    for (let i = 0; i < words.length; i++) {
      // kandydaci wg pierwszego wyrazu: sprawdzamy kilka długości rdzenia pierwszego słowa
      let hit = null;
      for (const stem of new Set([stemOf(words[i].w), words[i].w, words[i].w.slice(0, -1), words[i].w.slice(0, -2)])) {
        for (const e of byFirst.get(stem) ?? []) {
          if (used.has(e.id) || !fits(words[i].w, e.stems[0], e.max[0])) continue;
          let ok = true;
          for (let k = 1; k < e.stems.length; k++) {
            const nxt = words[i + k];
            // wyrazy nazwy muszą następować po sobie, rozdzielone tylko spacją/łącznikiem
            if (!nxt || !fits(nxt.w, e.stems[k], e.max[k]) || /[^\s\-–]/.test(text.slice(words[i + k - 1].end, nxt.start))) { ok = false; break; }
          }
          if (ok && (!hit || e.stems.length > hit.e.stems.length)) hit = { e };
        }
      }
      if (hit) {
        const last = words[i + hit.e.stems.length - 1];
        out.push({ start: words[i].start, end: last.end, id: hit.e.id });
        used.add(hit.e.id);
        i += hit.e.stems.length - 1;
      }
    }
    return out;
  }

  return { find };
}
