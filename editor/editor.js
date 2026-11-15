// Generator wpisu JSON: formularz -> gotowy obiekt do wklejenia w data/*.json.
// Nic nie jest wysyłane ani zapisywane — wszystko dzieje się w przeglądarce.
import { slugify } from "./utils.js";

const $ = (id) => document.getElementById(id);
const FILES = { archaeological: "data/archaeological.json", biblical: "data/biblical.json", scripture: "data/scripture.json" };

let idTouched = false;
$("f-id").addEventListener("input", () => { idTouched = true; });
$("f-title").addEventListener("input", () => { if (!idTouched) $("f-id").value = slugify($("f-title").value); });

function syncTrackFields() {
  const t = $("f-track").value;
  for (const k of Object.keys(FILES)) $(`extra-${k}`).hidden = k !== t;
}
$("f-track").addEventListener("change", syncTrackFields);
syncTrackFields();

// Listy powtarzalnych pól
function addRepeat(listId, fields) {
  const wrap = document.createElement("div");
  wrap.className = "repeat-list-item";
  const rm = document.createElement("button");
  rm.type = "button"; rm.className = "remove"; rm.textContent = "usuń";
  rm.addEventListener("click", () => wrap.remove());
  wrap.append(rm);
  for (const f of fields) {
    const d = document.createElement("div");
    d.className = "field";
    d.innerHTML = `<label>${f.label}</label><input type="${f.type ?? "text"}" data-key="${f.key}" ${f.step ? `step="${f.step}"` : ""}>`;
    wrap.append(d);
  }
  $(listId).append(wrap);
}
const collect = (listId) => [...$(listId).querySelectorAll(".repeat-list-item")].map((w) => {
  const o = {};
  for (const i of w.querySelectorAll("input")) o[i.dataset.key] = i.type === "number" ? (i.value === "" ? null : Number(i.value)) : i.value.trim();
  return o;
});

const ALT_FIELDS = [
  { key: "label", label: "Nazwa hipotezy" },
  { key: "from", label: "Od (rok; ujemny = p.n.e., np. -1250)", type: "number" },
  { key: "to", label: "Do (rok; ujemny = p.n.e.)", type: "number" },
  { key: "note", label: "Notatka (kto proponuje, dlaczego)" },
];
$("add-alt").addEventListener("click", () => addRepeat("alt-list", ALT_FIELDS));
$("add-find").addEventListener("click", () => addRepeat("find-list", [
  { key: "name", label: "Nazwa" }, { key: "type", label: "Rodzaj (stela, tabliczka, zwoje…)" }, { key: "note", label: "Notatka" },
]));
$("add-city").addEventListener("click", () => addRepeat("city-list", [
  { key: "name", label: "Nazwa" }, { key: "lat", label: "Szerokość (lat)", type: "number", step: "any" }, { key: "lon", label: "Długość (lon)", type: "number", step: "any" },
]));

const lines = (id) => $(id).value.split("\n").map((s) => s.trim()).filter(Boolean);
const year = (id) => {
  const v = $(id).value;
  return v === "" ? null : Math.abs(Number(v)) * Number($(`${id}-era`).value);
};
const put = (obj, key, value) => { if (value !== "" && value != null) obj[key] = value; };

function buildEvent() {
  const errors = [];
  const track = $("f-track").value;
  const title = $("f-title").value.trim();
  const id = $("f-id").value.trim();
  const dateFrom = year("f-from"), dateTo = year("f-to");
  const summary = $("f-summary").value.trim();

  if (!title) errors.push("Podajcie tytuł.");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) errors.push("Identyfikator: tylko małe litery a–z, cyfry i myślniki (bez polskich znaków).");
  if (dateFrom == null || dateTo == null) errors.push("Podajcie obie daty (Od i Do).");
  else if (dateFrom > dateTo) errors.push("Data „Od” jest późniejsza niż „Do” — sprawdźcie era (p.n.e./n.e.) i kolejność.");
  if (!summary) errors.push("Dodajcie krótkie streszczenie.");

  const alternativeDatings = collect("alt-list").filter((a) => a.label).map((a) => ({ label: a.label, dateFrom: a.from, dateTo: a.to, ...(a.note ? { note: a.note } : {}) }));
  for (const a of alternativeDatings) if (a.dateFrom == null || a.dateTo == null) errors.push(`Alternatywne datowanie „${a.label}”: podajcie obie daty (ujemne = p.n.e.).`);

  const keyFinds = collect("find-list").filter((k) => k.name).map((k) => ({ name: k.name, ...(k.type ? { type: k.type } : {}), ...(k.note ? { note: k.note } : {}) }));
  const cities = collect("city-list").filter((c) => c.name && c.lat != null && c.lon != null);

  const lat = $("f-lat").value, lon = $("f-lon").value;
  const map = lat !== "" && lon !== "" ? { center: [Number(lat), Number(lon)], zoom: Number($("f-zoom").value) || 7, cities } : null;

  const ev = {
    id, track, title, dateFrom, dateTo,
    dateConfidence: $("f-conf").value,
    alternativeDatings,
    regionId: $("f-region").value.trim(),
    summary,
    description: $("f-desc").value.trim(),
    keyFinds,
    capitals: lines("f-capitals"),
    beliefs: lines("f-beliefs"),
    map,
    threadIds: lines("f-threads"),
    sourceIds: lines("f-sources"),
  };
  if (track === "archaeological") {
    put(ev, "evidenceType", $("f-evidence").value.trim()); put(ev, "discoverySite", $("f-site").value.trim()); put(ev, "currentLocation", $("f-location").value.trim());
  } else if (track === "biblical") {
    put(ev, "biblicalRef", $("f-bibref").value.trim()); put(ev, "narrativePeriod", $("f-period").value.trim());
  } else {
    put(ev, "parentWork", $("f-parent").value.trim()); put(ev, "canonicalRef", $("f-canref").value.trim()); put(ev, "genre", $("f-genre").value.trim());
    put(ev, "traditionalAuthor", $("f-trad").value.trim()); put(ev, "criticalTheory", $("f-crit").value.trim());
  }
  return { ev, errors };
}

let lastJson = "", lastId = "event";
$("event-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const { ev, errors } = buildEvent();
  $("form-errors").innerHTML = errors.map((x) => `• ${x}`).join("<br>");
  if (errors.length) { $("output").hidden = true; return; }
  lastJson = JSON.stringify(ev, null, 2);
  lastId = ev.id;
  $("json-out").textContent = lastJson;
  $("target-file").textContent = FILES[ev.track];
  $("output").hidden = false;
  $("output").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("copy-btn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(lastJson); $("copy-status").textContent = "Skopiowano do schowka."; }
  catch { $("copy-status").textContent = "Nie udało się skopiować automatycznie — zaznaczcie tekst ręcznie."; }
});
$("download-btn").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([lastJson], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${lastId}.json`; a.click();
  URL.revokeObjectURL(url);
});
