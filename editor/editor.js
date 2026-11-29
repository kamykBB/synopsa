// Edytor danych: wybór typu wpisu → lista → formularz → zapis do plików JSON w repozytorium.
// Logika danych: schema.js (pola), validate.js (reguły), serialize.js (format plików), fsstore.js (pliki), geomap.js (mapa).

import { h, fold, formatRange } from "../js/utils.js";
import { TYPE_LABELS, CONFIDENCE_LABELS, LAYERS } from "../js/labels.js";
import { COLLECTIONS } from "./schema.js";
import { serializeFile, serializeRecord } from "./serialize.js";
import { validateRecord, findReferrers } from "./validate.js";
import { createGeoEditor } from "./geomap.js";
import { canUseFs, pickFolder, restoreFolder, fetchOnly } from "./fsstore.js";

const $ = (id) => document.getElementById(id);
const BASE_FILES = ["empires", "archaeology", "biblical-events", "biblical-books", "canon-books", "locations", "sources"];
const FULFILLMENT = [["economy", "Ekonomia zbawienia"], ["christ", "Jezus Chrystus"], ["church", "Kościół i sakramenty"], ["eschaton", "Koniec czasów i odkupienie"], ["nt", "Teksty Nowego Testamentu"]];

let store = null;
let cfg = null;
const files = new Map();     // ścieżka ("locations", "narratives/rdz") -> { data }
let index = new Map();       // id -> { path, rec }
let rowOptions = [];
let coll = COLLECTIONS[0];
let cur = null;              // { path, orig, isNew, controls, wrappers, baseline, idTouched, fileSelect }
let geo = null;
let listFilter = "";

// ---------------------------------------------------------------------------------------------------
// Pomocnicze
// ---------------------------------------------------------------------------------------------------
const slug = (s) => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const isDirty = () => !!cur && serializeRecord(collect()) !== cur.baseline;

function toast(msg, kind = "ok") {
  const t = $("toast");
  t.textContent = msg; t.className = `toast is-${kind} is-visible`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("is-visible"), kind === "ok" ? 6000 : 9000);
}

function collFiles(c) {
  return c.files.flatMap((f) => f === "@formation" ? (cfg.formationFiles ?? []).map((n) => `formation/${n}`)
    : f === "@narratives" ? (cfg.narrativeFiles ?? []).map((n) => `narratives/${n}`) : [f]);
}
const collEntries = (c) => collFiles(c).flatMap((path) => (files.get(path)?.data.records ?? []).map((rec) => ({ path, rec })));

function rebuildIndex() {
  index = new Map();
  for (const [path, { data }] of files) for (const rec of data.records) index.set(rec.id, { path, rec });
}

async function loadAll() {
  cfg = JSON.parse(await store.readText("timeline.json"));
  const paths = [...BASE_FILES, ...(cfg.narrativeFiles ?? []).map((n) => `narratives/${n}`), ...(cfg.formationFiles ?? []).map((n) => `formation/${n}`)];
  files.clear();
  for (const p of paths) files.set(p, { data: JSON.parse(await store.readText(`${p}.json`)) });
  rebuildIndex();
  rowOptions = cfg.groups.flatMap((g) => g.rows.map((r) => ({ value: r.id, label: `${g.name} › ${r.name}` })));
}

function optionsFor(source) {
  if (source === "rows") return rowOptions;
  if (source === "confidence") return Object.entries(CONFIDENCE_LABELS).map(([value, label]) => ({ value, label }));
  if (source === "layers") return LAYERS.map((l) => ({ value: l.id, label: l.name }));
  if (source === "types") {
    const set = new Set(Object.keys(TYPE_LABELS));
    for (const { rec } of index.values()) if (rec.type) set.add(rec.type);
    return [...set].sort().map((value) => ({ value, label: TYPE_LABELS[value] ?? "" }));
  }
  if (source === "placeCategories") {
    const set = new Set((files.get("locations")?.data.records ?? []).map((r) => r.category).filter(Boolean));
    return [...set].sort().map((value) => ({ value, label: "" }));
  }
  return [];
}

// ---------------------------------------------------------------------------------------------------
// Kontrolki pól: każda zwraca { el, get() }
// ---------------------------------------------------------------------------------------------------
function textControl(f, value, changed, type = "text") {
  const input = h("input", { type, class: "ctl" });
  input.value = value ?? "";
  input.addEventListener("input", changed);
  return { el: input, input, get: () => (input.value.trim() === "" ? undefined : input.value.trim()) };
}

function numberControl(f, value, changed) {
  const input = h("input", { type: "number", step: "any", class: "ctl ctl-narrow" });
  input.value = value ?? "";
  input.addEventListener("input", changed);
  return { el: input, get: () => (input.value === "" ? undefined : Number(input.value)) };
}

function textareaControl(f, value, changed) {
  const ta = h("textarea", { class: "ctl", rows: String(f.rows ?? 4), spellcheck: "true", lang: "pl" });
  ta.value = value ?? "";
  ta.addEventListener("input", changed);
  return { el: ta, get: () => (ta.value.trim() === "" ? undefined : ta.value.trim()) };
}

function yearControl(f, value, changed) {
  const num = h("input", { type: "number", min: "0", step: "1", class: "ctl ctl-narrow", placeholder: "rok" });
  const era = h("select", { class: "ctl ctl-era" }, h("option", { value: "bc" }, "p.n.e."), h("option", { value: "ad" }, "n.e."));
  if (typeof value === "number") { num.value = String(Math.abs(value)); era.value = value < 0 ? "bc" : "ad"; }
  num.addEventListener("input", changed); era.addEventListener("change", changed);
  return { el: h("span", { class: "year-ctl" }, num, era), get: () => (num.value === "" ? null : (era.value === "bc" ? -1 : 1) * Number(num.value) || 0) };
}

function selectControl(f, value, changed) {
  const opts = optionsFor(f.source);
  const sel = h("select", { class: "ctl" }, h("option", { value: "" }, "—"), opts.map((o) => h("option", { value: o.value }, o.label ? `${o.label} (${o.value})` : o.value)));
  if (value && !opts.some((o) => o.value === value)) sel.append(h("option", { value }, value));
  sel.value = value ?? "";
  sel.addEventListener("change", changed);
  return { el: sel, get: () => sel.value || undefined };
}

let datalistSeq = 0;
function datalistControl(f, value, changed) {
  const id = `dl-${f.key}-${datalistSeq++}`;
  const input = h("input", { type: "text", class: "ctl", list: id });
  input.value = value ?? "";
  input.addEventListener("input", changed);
  const dl = h("datalist", { id }, optionsFor(f.source).map((o) => h("option", { value: o.value }, o.label)));
  return { el: h("span", {}, input, dl), get: () => (input.value.trim() === "" ? undefined : input.value.trim()) };
}

function boolControl(f, value, changed) {
  const box = h("input", { type: "checkbox" });
  box.checked = !!value;
  box.addEventListener("change", changed);
  return { el: box, get: () => (box.checked ? true : undefined) };
}

/** Lista tekstów (aliasy, nauczanie): wiersze z polem tekstowym i przyciskiem usuń. */
function listControl(f, value, changed) {
  const wrap = h("div", { class: "rows-list" });
  const add = (text = "") => {
    const ta = h("textarea", { class: "ctl", rows: String(f.rows ?? 1) });
    ta.value = text;
    ta.addEventListener("input", changed);
    const row = h("div", { class: "row-item" }, ta, h("button", { type: "button", class: "mini-btn", title: "Usuń pozycję", onclick: () => { row.remove(); changed(); } }, "×"));
    wrap.append(row);
  };
  (value ?? []).forEach(add);
  const addBtn = h("button", { type: "button", class: "mini-btn", onclick: () => { add(); changed(); } }, "+ Dodaj");
  return { el: h("div", {}, wrap, addBtn), get: () => [...wrap.querySelectorAll("textarea")].map((t) => t.value.trim()).filter(Boolean) };
}

/** Lista obiektów o stałych kolumnach (etapy, typologia, artykuły). */
function rowsControl(columns, value, changed, empty) {
  const wrap = h("div", { class: "rows-list" });
  const add = (item = empty) => {
    const cells = columns.map((c) => {
      let ctl;
      if (c.kind === "select") {
        ctl = h("select", { class: "ctl" }, c.options.map(([v, l]) => h("option", { value: v }, l)));
        ctl.value = item[c.key] ?? c.options[0][0];
        ctl.addEventListener("change", changed);
      } else if (c.kind === "year") {
        ctl = h("input", { type: "number", step: "1", class: "ctl ctl-narrow", placeholder: c.label });
        ctl.value = item[c.key] ?? "";
        ctl.addEventListener("input", changed);
      } else {
        ctl = h(c.long ? "textarea" : "input", { class: "ctl", placeholder: c.label, rows: c.long ? "2" : null, type: c.long ? null : "text" });
        ctl.value = item[c.key] ?? "";
        ctl.addEventListener("input", changed);
      }
      ctl.dataset.key = c.key; ctl.dataset.kind = c.kind ?? "text";
      return h("label", { class: "cell", style: { flex: c.flex ?? "1" } }, h("span", {}, c.label), ctl);
    });
    const row = h("div", { class: "row-item row-grid" }, cells, h("button", { type: "button", class: "mini-btn", title: "Usuń", onclick: () => { row.remove(); changed(); } }, "×"));
    wrap.append(row);
  };
  (value ?? []).forEach((v) => add(v));
  const get = () => [...wrap.children].map((row) => {
    const o = {};
    for (const ctl of row.querySelectorAll("[data-key]")) {
      const v = ctl.dataset.kind === "year" ? (ctl.value === "" ? undefined : Number(ctl.value)) : ctl.value.trim();
      if (v !== undefined && v !== "") o[ctl.dataset.key] = v;
    }
    return o;
  }).filter((o) => Object.keys(o).length);
  return { el: h("div", {}, wrap, h("button", { type: "button", class: "mini-btn", onclick: () => { add(); changed(); } }, "+ Dodaj")), get };
}

function fulfillmentControl(f, value, changed) {
  const tas = FULFILLMENT.map(([k, label]) => {
    const ta = h("textarea", { class: "ctl", rows: "3" });
    ta.value = value?.[k] ?? "";
    ta.addEventListener("input", changed);
    ta.dataset.key = k;
    return h("label", { class: "sub-field" }, h("span", {}, label), ta);
  });
  return { el: h("div", {}, tas), get: () => { const o = {}; for (const ta of tas.map((l) => l.querySelector("textarea"))) if (ta.value.trim()) o[ta.dataset.key] = ta.value.trim(); return Object.keys(o).length ? o : undefined; } };
}

/** Pole powiązań: chipsy z podpowiedziami (autouzupełnianie po nazwie i id). */
function idsControl(f, value, changed) {
  let items = [...(value ?? [])];
  const free = f.kind === "refs";
  const chips = h("div", { class: "chips-edit" });
  const input = h("input", { type: "text", class: "ctl", placeholder: free ? "Wpisz nazwę pozycji lub zwykły tekst (Enter dodaje)" : "Wpisz nazwę lub id…", autocomplete: "off" });
  const menu = h("ul", { class: "suggest", hidden: true });
  let active = 0;
  let shown = [];

  const pool = () => [...index.values()].map(({ rec, path }) => ({ rec, path })).filter(({ rec, path }) =>
    free ? path === "sources" : f.scope === "places" ? (path === "locations" || rec.geometry) : path !== "sources");

  const paint = () => {
    chips.replaceChildren(...items.map((id, i) => {
      const hit = index.get(id);
      return h("span", { class: `chip-edit${hit || free ? "" : " is-bad"}`, title: hit ? `${hit.rec.name} — ${id}` : id },
        hit ? hit.rec.name : id, h("button", { type: "button", "aria-label": `Usuń ${id}`, onclick: () => { items.splice(i, 1); paint(); changed(); } }, "×"));
    }));
  };
  const add = (id) => { if (id && !items.includes(id)) { items.push(id); paint(); changed(); } input.value = ""; menu.hidden = true; };
  const showMenu = () => {
    const q = fold(input.value.trim());
    if (!q) { menu.hidden = true; return; }
    // Najpierw nazwy zaczynające się od wpisanego tekstu, potem zawierające go; przy remisie miejsca z listy miejsc.
    const score = ({ rec, path }) => {
      const n = fold(rec.name);
      const s = n.startsWith(q) ? 0 : n.split(/[^a-z0-9]+/).some((w) => w.startsWith(q)) ? 1 : n.includes(q) || rec.id.includes(q) ? 2 : 9;
      return s * 2 + (path === "locations" ? 0 : 1);
    };
    shown = pool().map((e) => ({ ...e, s: score(e) })).filter((e) => e.s < 18).sort((a, b) => a.s - b.s).slice(0, 10);
    active = 0;
    menu.replaceChildren(...shown.map(({ rec }, i) => h("li", { class: i === 0 ? "is-active" : "", onmousedown: (e) => { e.preventDefault(); add(rec.id); } }, rec.name, h("small", {}, ` ${rec.id}`))));
    menu.hidden = shown.length === 0;
  };
  input.addEventListener("input", showMenu);
  input.addEventListener("blur", () => setTimeout(() => { menu.hidden = true; }, 120));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); active = Math.max(0, Math.min(shown.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
      [...menu.children].forEach((li, i) => li.classList.toggle("is-active", i === active));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!menu.hidden && shown[active]) add(shown[active].rec.id);
      else if (free && input.value.trim()) add(input.value.trim());
    }
  });
  paint();
  return { el: h("div", { class: "ids-ctl" }, chips, h("div", { class: "suggest-wrap" }, input, menu)), get: () => (items.length ? [...items] : undefined) };
}

function geometryControl(f, value, changed) {
  geo.set(value ?? null, null);
  return { el: h("p", { class: "hint" }, "Edytuj w panelu „Mapa” po prawej →"), get: () => geo.get() ?? undefined };
}

function makeControl(f, value, changed) {
  switch (f.kind) {
    case "textarea": return textareaControl(f, value, changed);
    case "year": return yearControl(f, value, changed);
    case "select": return selectControl(f, value, changed);
    case "datalist": return datalistControl(f, value, changed);
    case "bool": return boolControl(f, value, changed);
    case "list": return listControl(f, value, changed);
    case "ids": case "refs": return idsControl(f, value, changed);
    case "geometry": return geometryControl(f, value, changed);
    case "number": return numberControl(f, value, changed);
    case "fulfillment": return fulfillmentControl(f, value, changed);
    case "stages": return rowsControl([
      { key: "kind", label: "Etap", kind: "select", options: [["oral", "Tradycja ustna"], ["written", "Spisanie"], ["redaction", "Redakcja"]], flex: "1.2" },
      { key: "from", label: "Od (rok, p.n.e. ujemne)", kind: "year" }, { key: "to", label: "Do (rok)", kind: "year" }], value, changed, { kind: "written" });
    case "typology": return rowsControl([{ key: "type", label: "Typ (zapowiedź)" }, { key: "antitype", label: "Wypełnienie" }, { key: "nt", label: "Teksty NT" }], value, changed, {});
    case "articles": return rowsControl([{ key: "title", label: "Tytuł", flex: "1.4" }, { key: "url", label: "Adres (https://…)", flex: "1.6" }, { key: "note", label: "Opis" }], value, changed, {});
    case "url": return textControl(f, value, changed, "url");
    default: return textControl(f, value, changed);
  }
}

// ---------------------------------------------------------------------------------------------------
// Formularz i walidacja
// ---------------------------------------------------------------------------------------------------
function collect() {
  const out = {};
  const known = new Set(coll.fields.map((f) => f.key));
  for (const k of Object.keys(cur.orig)) if (!known.has(k)) out[k] = structuredClone(cur.orig[k]); // pola spoza schematu zostają
  for (const f of coll.fields) {
    const v = cur.controls.get(f.key).get();
    if (v === null) { if (f.key in cur.orig || coll.id === "locations" || coll.id === "sources") out[f.key] = null; continue; }
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
    out[f.key] = v;
  }
  return out;
}

function showProblems(list) {
  for (const w of cur.wrappers.values()) { w.classList.remove("has-error", "has-warn"); }
  for (const p of list) cur.wrappers.get(p.field)?.classList.add(p.level === "error" ? "has-error" : "has-warn");
  const box = $("problems");
  box.replaceChildren(...list.map((p) => h("li", { class: `problem is-${p.level}` }, h("b", {}, p.level === "error" ? "Błąd: " : "Uwaga: "), p.msg)));
  box.hidden = list.length === 0;
}

function refresh() {
  if (!cur) return;
  const draft = collect();
  const problems = validateRecord(draft, coll, { idIndex: index, rowIds: new Set(rowOptions.map((r) => r.value)), range: cfg.range }, { isNew: cur.isNew });
  showProblems(problems);
  const hasErr = problems.some((p) => p.level === "error");
  const dirty = serializeRecord(draft) !== cur.baseline;
  $("save").disabled = !dirty || hasErr;
  $("save").title = hasErr ? "Popraw błędy, aby zapisać" : dirty ? "Zapisz w pliku" : "Brak zmian";
  $("revert").disabled = !dirty;
  $("clone").disabled = cur.isNew;
  $("delete").disabled = cur.isNew;
  $("view").disabled = cur.isNew;
  $("dirty").hidden = !dirty;
  paintList();
  paintBar(draft);
}

function paintBar(draft) {
  const box = $("bar-preview");
  const f = coll.fields.some((x) => x.key === "startYear");
  box.hidden = !f || typeof draft.startYear !== "number";
  if (box.hidden) return;
  const { min, max } = cfg.range;
  const a = Math.max(min, draft.startYear), b = Math.min(max, draft.endYear ?? draft.startYear);
  const color = draft.color ?? LAYERS.find((l) => l.id === draft.layer)?.color ?? "#3a4554";
  box.querySelector(".bar-fill").style.cssText = `left:${((a - min) / (max - min)) * 100}%;width:max(${((b - a) / (max - min)) * 100}%,6px);background:${color}`;
  box.querySelector(".bar-text").textContent = `${draft.name ?? "…"}: ${formatRange(draft.startYear, draft.endYear)}`;
}

function openForm(path, orig, isNew) {
  const form = $("form");
  const rec = structuredClone(orig);
  const changed = () => { if (cur) { onNameMaybe(); refresh(); } };
  cur = { path, orig: rec, isNew, controls: new Map(), wrappers: new Map(), baseline: null, idTouched: false };
  form.replaceChildren();
  for (const f of coll.fields) {
    const control = makeControl(f, rec[f.key], changed);
    cur.controls.set(f.key, control);
    const err = h("span", { class: "field-msg" });
    const wrapper = h("div", { class: `field kind-${f.kind}${f.required ? " is-required" : ""}`, dataset: { key: f.key } },
      h("label", {}, f.label, f.required ? h("i", { title: "Pole wymagane" }, " *") : null), control.el,
      f.hint ? h("p", { class: "hint" }, f.hint) : null, err);
    cur.wrappers.set(f.key, wrapper);
    form.append(wrapper);
  }
  const idc = cur.controls.get("id");
  if (idc?.input) {
    if (!isNew) { idc.input.readOnly = true; idc.input.title = "Id istniejącego wpisu jest nieedytowalne"; }
    else idc.input.addEventListener("input", () => { cur.idTouched = true; });
  }
  // Nowy wpis w kolekcji z wieloma plikami: wybór pliku.
  const targets = collFiles(coll);
  $("file-row").hidden = !(isNew && targets.length > 1);
  if (isNew) { const sel = $("file-select"); sel.replaceChildren(...targets.map((p) => h("option", { value: p }, `data/${p}.json`))); sel.value = path; }
  $("title").textContent = isNew ? "Nowy wpis" : rec.name;
  $("form-area").hidden = false;
  $("empty-hint").hidden = true;
  const hasGeo = coll.fields.some((f) => f.kind === "geometry");
  $("geo-panel").hidden = !hasGeo;
  if (hasGeo) { geo.set(rec.geometry ?? null, rec.areaColor ?? rec.color ?? null); setTimeout(() => geo.refresh(), 0); }
  cur.baseline = isNew ? null : serializeRecord(collect());
  refresh();
  $("form-area").scrollTop = 0;
  growAll();
}

/** Pola tekstowe rosną razem z treścią, żeby długie opisy dało się czytać bez przewijania w polu. */
function grow(ta) {
  ta.style.height = "auto";
  ta.style.height = `${Math.max(ta.scrollHeight + 2, 40)}px`;
}
function growAll() { $("form").querySelectorAll("textarea.ctl").forEach(grow); }

function onNameMaybe() {
  if (!cur?.isNew || cur.idTouched) return;
  const name = cur.controls.get("name")?.get();
  const idc = cur.controls.get("id");
  if (!idc?.input || !name) return;
  const base = (coll.idPrefix ?? "") + slug(name);
  let id = base, n = 2;
  while (index.has(id)) id = `${base}-${n++}`;
  idc.input.value = id;
}

// ---------------------------------------------------------------------------------------------------
// Lista, wybór kolekcji i akcje
// ---------------------------------------------------------------------------------------------------
function paintList() {
  const ul = $("list");
  const q = fold(listFilter);
  const entries = collEntries(coll).filter(({ rec }) => !q || fold(`${rec.name} ${rec.id}`).includes(q));
  $("count").textContent = `${entries.length} / ${collEntries(coll).length}`;
  ul.replaceChildren(...entries.map(({ path, rec }) => {
    const isCur = cur && !cur.isNew && cur.orig.id === rec.id;
    return h("li", { class: isCur ? "is-current" : "", dataset: { id: rec.id }, onclick: () => guarded(() => openForm(path, rec, false)) },
      h("span", { class: "li-name" }, isCur && !$("dirty").hidden ? "● " : "", rec.name),
      h("span", { class: "li-meta" }, rec.id, typeof rec.startYear === "number" ? ` · ${formatRange(rec.startYear, rec.endYear)}` : ""));
  }));
}

function guarded(action) {
  if (cur && isDirty() && !confirm("Masz niezapisane zmiany w tym wpisie. Odrzucić je?")) return;
  action();
}

function setCollection(id) {
  coll = COLLECTIONS.find((c) => c.id === id) ?? COLLECTIONS[0];
  cur = null;
  listFilter = ""; $("search").value = "";
  $("form-area").hidden = true; $("geo-panel").hidden = true; $("problems").hidden = true; $("empty-hint").hidden = false;
  $("bar-preview").hidden = true;
  $("title").textContent = coll.label;
  paintList();
}

function newRecord() {
  const targets = collFiles(coll);
  const base = { ...coll.defaults };
  openForm(targets[0], base, true);
}

function cloneRecord() {
  if (!cur || cur.isNew) return;
  const copy = collect();
  copy.id = ""; copy.name = `${copy.name ?? ""} (kopia)`;
  openForm(cur.path, copy, true);
  toast("To kopia: zmień nazwę (id uzupełni się samo), a potem zapisz.", "ok");
}

async function writeFile(path) {
  const text = serializeFile(files.get(path).data);
  await store.writeText(`${path}.json`, text);
}

async function save() {
  const draft = collect();
  const problems = validateRecord(draft, coll, { idIndex: index, rowIds: new Set(rowOptions.map((r) => r.value)), range: cfg.range }, { isNew: cur.isNew });
  if (problems.some((p) => p.level === "error")) { refresh(); return; }
  const path = cur.isNew ? ($("file-row").hidden ? cur.path : $("file-select").value) : cur.path;
  const data = files.get(path).data;
  if (cur.isNew) data.records.push(draft);
  else { const i = data.records.indexOf(findOrig()); if (i < 0) { toast("Nie znaleziono rekordu w pliku.", "err"); return; } data.records[i] = draft; }
  try { await writeFile(path); } catch (e) { toast(`Nie udało się zapisać: ${e.message}`, "err"); return; }
  rebuildIndex();
  toast(store.mode === "fs" ? `Zapisano w data/${path}.json. Zmiany zobaczysz w git (git add data, commit, push).` : `Pobrano data/${path}.json: wgraj go do folderu data/ projektu.`);
  openForm(path, draft, false);
}

/** Zapisany rekord w pliku o tym samym id co edytowany. */
function findOrig() { return index.get(cur.orig.id)?.rec; }

async function deleteRecord() {
  if (!cur || cur.isNew) return;
  const rec = index.get(cur.orig.id)?.rec;
  const refs = findReferrers(rec.id, index);
  const rowRefs = cfg.groups.flatMap((g) => g.rows).filter((r) => r.relatedLocations?.includes(rec.id));
  const names = [...refs.map((r) => r.name), ...rowRefs.map((r) => `wiersz osi: ${r.name}`)];
  const msg = `Usunąć „${rec.name}”?` + (names.length ? `\n\nOdwołania do niego zostaną usunięte z ${names.length} miejsc:\n- ${names.slice(0, 12).join("\n- ")}${names.length > 12 ? "\n…" : ""}` : "");
  if (!confirm(msg)) return;
  const changed = new Set([cur.path]);
  files.get(cur.path).data.records = files.get(cur.path).data.records.filter((r) => r !== rec);
  for (const r of refs) {
    for (const k of ["relatedLocations", "relatedEvents", "references"]) {
      if (r[k]?.includes(rec.id)) { r[k] = r[k].filter((x) => x !== rec.id); if (!r[k].length) delete r[k]; }
    }
    changed.add(index.get(r.id).path);
  }
  try {
    for (const p of changed) await writeFile(p);
    if (rowRefs.length) await removeFromTimelineConfig(rec.id);
  } catch (e) { toast(`Nie udało się zapisać: ${e.message}`, "err"); return; }
  rebuildIndex();
  const written = [...[...changed].map((p) => `${p}.json`), ...(rowRefs.length ? ["timeline.json"] : [])];
  toast(`Usunięto „${rec.name}” (zmienione pliki: ${written.join(", ")}).`);
  setCollection(coll.id);
}

/** Usuwa id z list relatedLocations wierszy w timeline.json punktowo (zachowuje ręczny układ tego pliku). */
async function removeFromTimelineConfig(id) {
  const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let text = await store.readText("timeline.json");
  text = text.replace(new RegExp(`"${esc}"\\s*,\\s*`, "g"), "").replace(new RegExp(`\\s*,\\s*"${esc}"`, "g"), "").replace(new RegExp(`"${esc}"`, "g"), "");
  const parsed = JSON.parse(text); // musi pozostać poprawnym JSON
  await store.writeText("timeline.json", text);
  cfg = parsed;
}

// ---------------------------------------------------------------------------------------------------
// Narzędzia: normalizacja formatu i kontrola wszystkich danych
// ---------------------------------------------------------------------------------------------------
async function normalizeAll() {
  if (!confirm("Przepisać wszystkie pliki danych do jednolitego formatu (jedno pole w linii)?\nZawartość się nie zmieni, zmieni się tylko układ. Zrób to raz, przed rozdaniem projektu, i zrób commit.")) return;
  let changedCount = 0;
  for (const [path, { data }] of files) {
    const before = await store.readText(`${path}.json`);
    const after = serializeFile(data);
    if (before !== after) { await store.writeText(`${path}.json`, after); changedCount++; }
  }
  toast(`Znormalizowano pliki: ${changedCount}.`);
}

function checkAll() {
  const ctx = { idIndex: index, rowIds: new Set(rowOptions.map((r) => r.value)), range: cfg.range };
  const rows = [];
  let errors = 0, warns = 0;
  for (const c of COLLECTIONS) {
    for (const { rec } of collEntries(c)) {
      for (const p of validateRecord(rec, c, ctx, { isNew: false })) {
        if (p.level === "error") errors++; else warns++;
        rows.push({ c, rec, p });
      }
    }
  }
  const dlg = $("report");
  $("report-body").replaceChildren(
    h("p", {}, `Błędy: ${errors}, uwagi: ${warns}. Kliknij pozycję, aby otworzyć wpis.`),
    h("ul", { class: "report-list" }, rows.filter((r) => r.p.level === "error").concat(rows.filter((r) => r.p.level === "warn")).slice(0, 200).map(({ c, rec, p }) =>
      h("li", { class: `is-${p.level}`, onclick: () => { dlg.close(); $("coll").value = c.id; setCollection(c.id); openForm(index.get(rec.id).path, rec, false); } },
        h("b", {}, rec.name), ` (${c.label.split(" ")[0]}) — ${p.msg}`))));
  dlg.showModal();
}

// ---------------------------------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------------------------------
async function start(newStore) {
  store = newStore;
  try { await loadAll(); } catch (e) { toast(`Błąd wczytywania danych: ${e.message}`, "err"); return false; }
  $("welcome").hidden = true;
  $("app").hidden = false;
  $("project").textContent = store.label;
  if (!geo) { geo = createGeoEditor({ onChange: () => refresh() }); $("geo-mount").append(geo.el); }
  $("coll").replaceChildren(...COLLECTIONS.map((c) => h("option", { value: c.id }, c.label)));
  setCollection(COLLECTIONS[0].id);
  return true;
}

function bind() {
  $("form").addEventListener("input", (e) => { if (e.target.matches("textarea.ctl")) grow(e.target); });
  $("coll").addEventListener("change", (e) => { const v = e.target.value; if (cur && isDirty() && !confirm("Masz niezapisane zmiany. Odrzucić je?")) { e.target.value = coll.id; return; } setCollection(v); });
  $("search").addEventListener("input", (e) => { listFilter = e.target.value; paintList(); });
  $("new").addEventListener("click", () => guarded(newRecord));
  $("save").addEventListener("click", save);
  $("clone").addEventListener("click", () => guarded(cloneRecord));
  $("delete").addEventListener("click", deleteRecord);
  $("revert").addEventListener("click", () => cur && openForm(cur.path, cur.isNew ? coll.defaults : (index.get(cur.orig.id)?.rec ?? cur.orig), cur.isNew));
  $("view").addEventListener("click", () => cur && !cur.isNew && window.open(new URL(`../index.html#${cur.orig.id}`, import.meta.url).href, "_blank", "noopener"));
  $("normalize").addEventListener("click", normalizeAll);
  $("check").addEventListener("click", checkAll);
  $("report-close").addEventListener("click", () => $("report").close());
  $("open").addEventListener("click", async () => { try { await start(await pickFolder()); } catch (e) { if (e.name !== "AbortError") toast(e.message, "err"); } });
  $("reconnect").addEventListener("click", async () => { try { const r = await restoreFolder({ ask: true }); if (r && !r.needsPermission) await start(r); else toast("Brak zgody na dostęp do folderu.", "err"); } catch (e) { toast(e.message, "err"); } });
  $("readonly").addEventListener("click", () => start(fetchOnly()));
  window.addEventListener("beforeunload", (e) => { if (cur && isDirty()) { e.preventDefault(); e.returnValue = ""; } });
  window.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); if (!$("save").disabled) save(); } });
}

/** Parametry adresu (przydatne też do testów): ?mode=readonly (bez zapisu) i &open=<id> (od razu otwórz wpis). */
async function startFromParams(params) {
  if (!(await start(fetchOnly()))) return;
  const id = params.get("open");
  const hit = id && index.get(id);
  if (!hit) return;
  const c = COLLECTIONS.find((x) => collEntries(x).some((e) => e.rec === hit.rec));
  if (!c) return;
  $("coll").value = c.id; setCollection(c.id); openForm(hit.path, hit.rec, false);
}

async function init() {
  bind();
  const params = new URLSearchParams(location.search);
  if (params.get("mode") === "readonly") { await startFromParams(params); return; }
  if (!canUseFs()) {
    $("fs-note").hidden = false;
    $("open").hidden = true;
    return;
  }
  const r = await restoreFolder();
  if (r && !r.needsPermission) { await start(r); return; }
  if (r?.needsPermission) { $("reconnect").hidden = false; $("reconnect").textContent = `Wznów dostęp do folderu „${r.name}”`; }
}
init();
