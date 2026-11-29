// Oś czasu w stylu wykresu Gantta. Skala dopasowuje się do okna czasu z suwaka
// (bez poziomego przewijania); przewijanie pionowe, gdy wierszy jest dużo.

import { h, clamp, formatYear, formatRange } from "./utils.js";
import { confidenceLabel, typeLabel, REGION_COLORS } from "./labels.js";

// Wymiary paska zależą od skali czcionki (--s ustawiane przez main.js na <html>).
const scale = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--s")) || 1;
const barH = () => Math.round(22 * scale());
const laneH = () => Math.round(26 * scale());
const fontCss = () => `${(12 * scale()).toFixed(1)}px "Source Sans 3", "Segoe UI", sans-serif`;
const CONFIDENCE_OPACITY = { established: 1, probable: 0.88, approximate: 0.74, disputed: 0.6 };
const TICK_STEPS = [10, 20, 25, 50, 100, 200, 250, 500, 1000];

const measureCtx = document.createElement("canvas").getContext("2d");
function textWidth(text) {
  measureCtx.font = fontCss();
  return measureCtx.measureText(text).width;
}

export function createTimeline({ mount, model, onSelect, onToggleGroup }) {
  let last = null;
  let lastSelected = null;

  mount.addEventListener("click", (e) => {
    const item = e.target.closest(".tl-item, .tl-row-label");
    if (item) onSelect(item.dataset.id);
  });

  // Zmiana rozmiaru (okno, panel opisu, granice układu) przerysowuje oś JEDEN raz, po ustaniu zmian
  // (skokowo), zamiast przebudowywać setki elementów w każdej klatce przeciągania.
  let resizeTimer = 0;
  let renderedWidth = -1;
  new ResizeObserver(() => {
    if (!last || mount.clientWidth === renderedWidth) return; // zmiana samej wysokości nie wymaga przerysowania
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => render(last.state, last.view), 150);
  }).observe(mount);

  function labelWidth() {
    // --label-w to szerokość bazowa z CSS (inna na wąskim ekranie); skalujemy ją i oddajemy CSS jako --lw.
    const base = parseInt(getComputedStyle(mount).getPropertyValue("--label-w"), 10);
    const w = Math.round((Number.isFinite(base) ? base : 150) * scale());
    mount.style.setProperty("--lw", `${w}px`);
    return w;
  }

  /** Układa elementy wiersza w "pasach" tak, aby się nie nakładały (z etykietami poza paskiem). */
  // Układ liczony we współrzędnych CAŁEJ osi (min..max), a nie bieżącego okna: położenie okna
  // nie wpływa wtedy na tryb etykiet ani pasy, więc przesuwanie w bok nie zmienia zawartości.
  function layoutRow(records, x, plotW) {
    const { min, max } = model.config.range;
    const lo = x(min);
    const hi = x(max);
    const laneEnds = [];
    const placed = [];
    const sorted = [...records].sort((a, b) => a.startYear - b.startYear || b.endYear - a.endYear);
    for (const rec of sorted) {
      const isPoint = rec.startYear === rec.endYear;
      const s = x(rec.startYear);
      const e = x(rec.endYear);
      let left = s;
      let width = Math.max(e - s, 6);
      if (isPoint) { width = 10; left = s - 5; }
      const tw = textWidth(rec.name) + 14;

      let mode = "in";
      let occStart = left;
      let occEnd = left + width;
      if (width < tw || rec.stages) {
        if (left + width + 5 + tw <= hi) { mode = "right"; occEnd = left + width + 5 + tw; }
        else if (left - 5 - tw >= lo) { mode = "left"; occStart = left - 5 - tw; }
      }

      let lane = laneEnds.findIndex((end) => end <= occStart - 4);
      if (lane === -1) { lane = laneEnds.length; laneEnds.push(0); }
      laneEnds[lane] = occEnd;
      placed.push({ rec, left, width, mode, lane, isPoint, x, plotW, occStart, occEnd });
    }
    return { placed, laneCount: Math.max(1, laneEnds.length) };
  }

  function buildAxis(from, to, plotW, labelW) {
    const span = to - from;
    const step = TICK_STEPS.find((s) => span / s <= 12) ?? 1000;
    const x = (y) => ((y - from) / span) * plotW;
    const ticks = [];
    for (let y = Math.ceil(from / step) * step; y <= to; y += step) {
      ticks.push({ year: y, left: x(y) });
    }
    const axis = h("div", { class: "tl-axis" },
      h("div", { class: "tl-axis-label" }, "Oś czasu"),
      h("div", { class: "tl-axis-plot", style: { width: `${plotW}px` } },
        ticks.map((t) => h("span", { class: "tl-tick-label", style: { left: `${t.left}px` } }, t.year === 0 ? "0" : formatYear(t.year)))),
    );
    const grid = h("div", { class: "tl-grid", style: { left: `${labelW}px`, width: `${plotW}px` } },
      ticks.map((t) => h("i", { style: { left: `${t.left}px` } })));
    return { axis, grid };
  }

  /**
   * Przy zaznaczeniu: dwie minimalnie cienkie pionowe kreski (początek i koniec zakresu zaznaczonego elementu)
   * w jego kolorze, w wierszu osi z datami – po przewinięciu widać, jaki czas jest w centrum uwagi.
   */
  function buildFocusLines(view, from, to, plotW, labelW) {
    const sel = view.selection;
    const rec = sel ? model.byId.get(sel.id) : null;
    if (!rec || rec.startYear == null || rec.startYear > to || rec.endYear < from) return [];
    const x = (y) => clamp(((y - from) / (to - from)) * plotW, 0, plotW);
    const years = rec.startYear === rec.endYear ? [rec.startYear] : [rec.startYear, rec.endYear];
    return years.filter((y) => y >= from && y <= to).map((y) =>
      h("div", { class: "tl-focus-edge", style: { left: `${x(y)}px`, "--edge": rec.color } }));
  }

  /** Pasek szerszy niż okno zaczyna się poza ekranem: nazwa wewnątrz paska ma zostać widoczna przy lewej krawędzi okna. */
  function inLabelShift(p) {
    if (p.mode !== "in" || p.left >= 0) return {};
    const shift = Math.min(-p.left, Math.max(0, p.width - textWidth(p.rec.name) - 14));
    return { marginLeft: `${shift}px` };
  }

  function buildItem(p, state, view) {
    const { rec } = p;
    // Etapy powstania (przekaz ustny / spisanie / redakcja) jako odcinki wewnątrz paska.
    p.stagesEls = () => (rec.stages ?? []).map((st) => {
      const a = p.x(st.from) - p.left;
      const b = p.x(st.to) - p.left;
      return h("span", { class: `tl-stage st-${st.kind}`, style: { left: `${Math.min(a, b)}px`, width: `${Math.max(Math.abs(b - a), 3)}px` } });
    });
    const sel = view.selection;
    const isSelected = sel?.id === rec.id;
    const isRelated = sel?.eventIds.has(rec.id);
    const muted = sel && !isSelected && !isRelated;
    const classes = ["tl-item", `conf-${rec.confidence ?? "approximate"}`, `mode-${p.mode}`];
    if (p.isPoint) classes.push("is-point");
    if (rec.layer) classes.push(`layer-${rec.layer}`);
    if (rec.stages) classes.push("has-stages");
    const regionColor = REGION_COLORS[rec.region];
    if (regionColor) classes.push("has-region");
    if (isSelected) classes.push("is-selected");
    if (isRelated) classes.push("is-related");
    if (muted) classes.push("is-muted");

    const title = `${rec.name}${rec.region ? ` (${rec.region})` : ""}\n${formatRange(rec.startYear, rec.endYear)} · ${typeLabel(rec.type)}${rec.confidence ? ` · ${confidenceLabel(rec.confidence)}` : ""}`;
    return h("button", {
      type: "button", class: classes.join(" "), title, dataset: { id: rec.id },
      "aria-pressed": isSelected ? "true" : "false",
      style: {
        left: `${p.left}px`, width: `${p.width}px`, top: `${3 + p.lane * laneH()}px`, height: `${barH()}px`,
        "--o": String(CONFIDENCE_OPACITY[rec.confidence] ?? 0.8), "--group-color": rec.color,
        ...(regionColor ? { "--region": regionColor } : {}),
      },
    }, rec.stages ? p.stagesEls() : null, h("span", { class: "tl-item-label", style: inLabelShift(p) }, rec.name));
  }

  function render(state, view) {
    last = { state, view };
    clearTimeout(resizeTimer);
    renderedWidth = mount.clientWidth;
    const labelW = labelWidth();
    const plotW = Math.max(240, mount.clientWidth - labelW - 1);
    const { from, to } = state;
    const x = (y) => ((y - from) / (to - from)) * plotW;

    const body = h("div", { class: "tl-body", style: { "--bar-h": `${barH()}px` } });
    const { axis, grid } = buildAxis(from, to, plotW, labelW);
    body.append(axis, grid);
    // Kreski tylko w wierszu osi z datami (przyklejonym na górze), nie w treści wierszy.
    axis.querySelector(".tl-axis-plot").append(...buildFocusLines(view, from, to, plotW, labelW));

    const byRow = new Map();
    for (const rec of view.layoutTimeline ?? view.visibleTimeline) {
      if (!byRow.has(rec.row.id)) byRow.set(rec.row.id, []);
      byRow.get(rec.row.id).push(rec);
    }

    let anyRow = false;
    for (const group of model.groups) {
      const rowsWithData = group.rows.filter((r) => byRow.has(r.id));
      if (rowsWithData.length === 0) continue;
      anyRow = true;
      const count = rowsWithData.reduce((n, r) => n + byRow.get(r.id).filter((rec) => view.visibleIds.has(rec.id)).length, 0);
      const closed = state.collapsed.has(group.id);
      body.append(h("div", {
        class: `tl-group${closed ? " is-collapsed" : ""}`, style: { "--group-color": group.color },
        role: "button", tabindex: "0", "aria-expanded": String(!closed),
        onclick: () => onToggleGroup?.(group.id),
        onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggleGroup?.(group.id); } },
      }, h("span", { class: "chevron", "aria-hidden": "true" }),
        h("span", { class: "tl-group-name" }, group.name),
        h("span", { class: "tl-group-count" }, `${count}`)));
      if (closed) continue;

      for (const row of rowsWithData) {
        const { placed, laneCount } = layoutRow(byRow.get(row.id), x, plotW);
        const lanes = h("div", { class: "tl-lanes", style: { height: `${laneCount * laneH() + 6}px`, width: `${plotW}px` } },
          placed.filter((p) => p.occEnd > 0 && p.occStart < plotW).map((p) => buildItem(p, state, view)));
        body.append(h("div", { class: "tl-row", style: { "--group-color": group.color } },
          h("button", {
            type: "button", dataset: { id: row.id }, title: `${row.name} — pokaż opis`,
            class: `tl-row-label${view.selection?.id === row.id ? " is-selected" : ""}${view.selection?.eventIds.has(row.id) ? " is-related" : ""}`,
            "aria-pressed": view.selection?.id === row.id ? "true" : "false",
          }, row.name),
          lanes));
      }
    }

    if (!anyRow) {
      body.append(h("p", { class: "tl-empty" }, "Brak elementów dla bieżących filtrów, wyszukiwania i zakresu czasu."));
    }

    const scrollTop = mount.scrollTop;
    mount.replaceChildren(body);
    mount.scrollTop = scrollTop;

    if (state.selectedId !== lastSelected) {
      lastSelected = state.selectedId;
      mount.querySelector(".is-selected")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  return { update: render };
}
