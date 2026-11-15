// Panel sterowania (lewa góra) oraz suwak czasu (nad osią czasu).

import { h, formatYear, formatRange, fold } from "./utils.js";

/** Panel: wyszukiwarka + grupy/wiersze osi czasu do włączania i wyłączania. */
export function createControls({ mount, model, store, onSelectBook }) {
  const search = h("input", {
    type: "search", class: "search", placeholder: "Szukaj: nazwa, opis, kultura…", "aria-label": "Szukaj w danych",
    autocomplete: "off", value: store.get().query,
    oninput: (e) => store.set({ query: e.target.value }),
  });

  const groupEls = new Map(); // groupId -> { box, countEl }
  const rowEls = new Map();   // rowId -> { box, countEl }

  const toggleCollapsed = (id) => {
    const next = new Set(store.get().collapsed);
    next.has(id) ? next.delete(id) : next.add(id);
    store.set({ collapsed: next });
  };

  const groupsEl = h("div", { class: "groups" });
  for (const group of model.groups) {
    const groupBox = h("input", {
      type: "checkbox", "aria-label": `Grupa: ${group.name}`,
      onclick: (e) => e.stopPropagation(),
      onchange: (e) => {
        const next = new Set(store.get().enabledRows);
        for (const row of group.rows) e.target.checked ? next.add(row.id) : next.delete(row.id);
        store.set({ enabledRows: next });
      },
    });
    const rowsEl = h("div", { class: "rows" });
    for (const row of group.rows) {
      const box = h("input", {
        type: "checkbox",
        onchange: (e) => {
          const next = new Set(store.get().enabledRows);
          e.target.checked ? next.add(row.id) : next.delete(row.id);
          store.set({ enabledRows: next });
        },
      });
      const countEl = h("span", { class: "count" });
      rowEls.set(row.id, { box, countEl });
      rowsEl.append(h("label", { class: "row-toggle" }, box, h("span", { class: "row-name" }, row.name), countEl));
    }
    const head = h("div", {
      class: "group-toggle", role: "button", tabindex: "0",
      onclick: () => toggleCollapsed(group.id),
      onkeydown: (e) => { if (e.target === head && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleCollapsed(group.id); } },
    }, groupBox, h("span", { class: "group-name" }, group.name), h("span", { class: "chevron", "aria-hidden": "true" }));
    const el = h("div", { class: "group", style: { "--group-color": group.color } }, head, rowsEl);
    groupEls.set(group.id, { box: groupBox, el, head, rowsEl });
    groupsEl.append(el);
  }

  const allRows = () => [...model.rows.keys()];
  const quick = h("div", { class: "quick" },
    h("button", { type: "button", onclick: () => store.set({ enabledRows: new Set(allRows()) }) }, "Włącz wszystko"),
    h("button", { type: "button", onclick: () => store.set({ enabledRows: new Set() }) }, "Wyłącz wszystko"),
    h("button", { type: "button", onclick: () => { search.value = ""; store.set({ query: "", selectedId: null }); } }, "Wyczyść"),
  );

  const layersPanel = h("div", { class: "tab-panel", id: "panel-layers", role: "tabpanel", "aria-labelledby": "tab-layers" },
    h("div", { class: "search-wrap" }, search),
    quick,
    groupsEl,
    h("p", { class: "legend-note" }, "Przezroczystość i prążki paska pokazują pewność datowania: pełny = ugruntowane, prążkowany = sporne. Kolor paska wskazuje rodzaj: państwa, kultury, języki, archeologia."),
  );

  const picker = createBookPicker({ model, store, onSelectBook });
  const booksPanel = h("div", { class: "tab-panel", id: "panel-books", role: "tabpanel", "aria-labelledby": "tab-books" }, picker.el);

  const tabButtons = {};
  const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Panel sterowania" },
    [["layers", "Warstwy"], ["books", "Księgi"]].map(([id, label]) => {
      const btn = h("button", {
        type: "button", role: "tab", id: `tab-${id}`, "aria-controls": `panel-${id}`, class: "tab",
        onclick: () => store.set({ tab: id }),
        onkeydown: (e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const next = id === "layers" ? "books" : "layers";
          store.set({ tab: next });
          tabButtons[next].focus();
        },
      }, label);
      tabButtons[id] = btn;
      return btn;
    }));

  mount.append(tabs, layersPanel, booksPanel);

  function update(state, view) {
    for (const [id, btn] of Object.entries(tabButtons)) {
      const on = state.tab === id;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
      btn.tabIndex = on ? 0 : -1;
    }
    layersPanel.hidden = state.tab !== "layers";
    booksPanel.hidden = state.tab !== "books";
    picker.update(state);
    for (const [rowId, { box, countEl }] of rowEls) {
      box.checked = state.enabledRows.has(rowId);
      countEl.textContent = String(view.rowCounts.get(rowId) ?? 0);
    }
    for (const group of model.groups) {
      const on = group.rows.filter((r) => state.enabledRows.has(r.id)).length;
      const { box, el, head } = groupEls.get(group.id);
      const closed = state.collapsed.has(group.id);
      el.classList.toggle("is-collapsed", closed);
      head.setAttribute("aria-expanded", String(!closed));
      box.checked = on === group.rows.length;
      box.indeterminate = on > 0 && on < group.rows.length;
    }
  }

  return { update, focusSearch: () => { store.set({ tab: "layers" }); search.focus(); } };
}

/** Wybór księgi: szukajka + siatka skrótów pogrupowana na działy kanonu (w kolejności kanonu). */
function createBookPicker({ model, store, onSelectBook }) {
  const books = model.timelineRecords.filter((r) => r.id.startsWith("canon-") && r.section).sort((a, b) => a.order - b.order);
  const search = h("input", {
    type: "search", class: "search", placeholder: "Szukaj księgi: nazwa lub skrót…", "aria-label": "Szukaj księgi",
    autocomplete: "off", oninput: () => applyFilter(),
  });
  const buttons = new Map(); // id -> { btn, hay }
  const sections = [];       // { el, ids }
  const empty = h("p", { class: "book-empty", hidden: true }, "Nie znaleziono księgi.");

  const sectionNames = [...new Set(books.map((b) => b.section))];
  const sectionEls = sectionNames.map((name) => {
    const items = books.filter((b) => b.section === name);
    const grid = h("div", { class: "book-grid", role: "group", "aria-label": name },
      items.map((b) => {
        const btn = h("button", {
          type: "button", class: "book-chip", title: `${b.name} (${formatRange(b.startYear, b.endYear)})`,
          "aria-pressed": "false", onclick: () => onSelectBook(b.id),
          onkeydown: (e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            const all = [...mount.querySelectorAll(".book-chip:not([hidden])")];
            const next = all[all.indexOf(btn) + (e.key === "ArrowRight" ? 1 : -1)];
            if (next) { e.preventDefault(); next.focus(); }
          },
        }, b.abbr);
        buttons.set(b.id, { btn, hay: fold(`${b.name} ${b.abbr}`) });
        return btn;
      }));
    const el = h("section", { class: "book-section" }, h("h3", {}, name), grid);
    sections.push({ el, ids: items.map((b) => b.id) });
    return el;
  });

  const mount = h("div", { class: "book-picker" },
    h("div", { class: "search-wrap" }, search),
    h("p", { class: "book-hint" }, "Wybierz księgę, aby zobaczyć na osi i mapie tło historyczne, opisywane wydarzenia i powstawanie tekstu."),
    sectionEls, empty);

  function applyFilter() {
    const q = fold(search.value).split(/\s+/).filter(Boolean);
    let any = false;
    for (const { el, ids } of sections) {
      let shown = 0;
      for (const id of ids) {
        const { btn, hay } = buttons.get(id);
        const ok = q.every((tok) => hay.includes(tok));
        btn.hidden = !ok;
        if (ok) shown++;
      }
      el.hidden = shown === 0;
      any ||= shown > 0;
    }
    empty.hidden = any;
  }

  function update(state) {
    // Aktywna księga = aktualnie zaznaczony element osi (canon-*) lub jej rekord powstania (comp-*).
    const sel = state.selectedId ?? "";
    const active = sel.startsWith("comp-") ? `canon-${sel.slice(5)}` : sel;
    for (const [id, { btn }] of buttons) btn.setAttribute("aria-pressed", String(active === id));
  }
  return { el: mount, update };
}

/** Suwak czasu z dwoma uchwytami (od / do) + gotowe zakresy. */
export function createTimeBar({ mount, model, store }) {
  const { min, max } = model.config.range;
  const MIN_SPAN = 50;

  const fromInput = h("input", { type: "range", min, max, step: 10, value: min, "aria-label": "Początek zakresu czasu" });
  const toInput = h("input", { type: "range", min, max, step: 10, value: max, "aria-label": "Koniec zakresu czasu" });
  const fill = h("div", { class: "range-fill" });
  const fromLabel = h("strong", {});
  const toLabel = h("strong", {});

  fromInput.addEventListener("input", () => {
    const to = store.get().to;
    store.set({ from: Math.min(Number(fromInput.value), to - MIN_SPAN) });
  });
  toInput.addEventListener("input", () => {
    const from = store.get().from;
    store.set({ to: Math.max(Number(toInput.value), from + MIN_SPAN) });
  });

  /** Równe podziały skali (co 500 lat), położone proporcjonalnie do zakresu. */
  function scaleTicks() {
    const out = [];
    for (let y = Math.ceil(min / 500) * 500; y <= max; y += 500) {
      const left = ((y - min) / (max - min)) * 100;
      out.push(h("span", { style: { left: `${left}%` } }, y === 0 ? "0" : formatYear(y).replace(" p.n.e.", "")));
    }
    return out;
  }

  const presetButtons = model.config.presets.map((p) =>
    h("button", { type: "button", class: "preset", title: p.title, onclick: () => store.set({ from: p.from, to: p.to }) }, p.label));

  mount.append(
    h("div", { class: "time-range" },
      h("div", { class: "time-labels" }, h("span", {}, "Zakres: ", fromLabel, " – ", toLabel)),
      h("div", { class: "range-dual" }, h("div", { class: "range-track" }, fill), fromInput, toInput),
      h("div", { class: "range-scale" }, scaleTicks())),
    h("div", { class: "presets" }, presetButtons.flatMap((btn, i) => {
      const group = model.config.presets[i].group;
      const prev = model.config.presets[i - 1]?.group;
      return group && group !== prev ? [h("span", { class: "preset-group" }, group), btn] : [btn];
    })),
  );

  function update(state) {
    fromInput.value = state.from;
    toInput.value = state.to;
    const pct = (y) => ((y - min) / (max - min)) * 100;
    fill.style.left = `${pct(state.from)}%`;
    fill.style.width = `${pct(state.to) - pct(state.from)}%`;
    fromLabel.textContent = formatYear(state.from);
    toLabel.textContent = formatYear(state.to);
    model.config.presets.forEach((p, i) => {
      presetButtons[i].classList.toggle("is-active", p.from === state.from && p.to === state.to);
    });
  }

  return { update };
}

/**
 * Poziomy pasek przewijania osi czasu: cały zakres (np. 3500 p.n.e. – 0) to tor,
 * a uchwyt to bieżące okno z suwaka. Przeciąganie przesuwa okno, nie zmieniając jego szerokości.
 * Dodatkowo: kółko z Shift / przewijanie poziome nad osią oraz strzałki na uchwycie.
 */
export function createPanBar({ mount, wheelTarget, model, store }) {
  const { min, max } = model.config.range;
  const STEP = 10;
  const thumb = h("div", { class: "pan-thumb", role: "scrollbar", tabindex: "0", "aria-orientation": "horizontal", "aria-label": "Przesuwanie osi czasu" });
  const track = h("div", { class: "pan-track" }, thumb);
  mount.append(track);

  const snap = (v) => Math.round(v / STEP) * STEP;
  function moveTo(from) {
    const { from: f, to: t } = store.get();
    const span = t - f;
    const next = Math.min(max - span, Math.max(min, snap(from)));
    if (next !== f) store.set({ from: next, to: next + span });
  }
  const panBy = (years) => moveTo(store.get().from + years);

  thumb.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    thumb.setPointerCapture(e.pointerId);
    thumb.classList.add("is-dragging");
    const startX = e.clientX;
    const startFrom = store.get().from;
    const yearsPerPx = (max - min) / track.getBoundingClientRect().width;
    const move = (ev) => moveTo(startFrom + (ev.clientX - startX) * yearsPerPx);
    const up = (ev) => {
      thumb.releasePointerCapture?.(ev.pointerId);
      thumb.classList.remove("is-dragging");
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", up);
      thumb.removeEventListener("pointercancel", up);
    };
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", up);
    thumb.addEventListener("pointercancel", up);
  });

  // Klik w tor poza uchwytem: wyśrodkuj okno w tym miejscu.
  track.addEventListener("pointerdown", (e) => {
    if (e.target !== track) return;
    const rect = track.getBoundingClientRect();
    const year = min + ((e.clientX - rect.left) / rect.width) * (max - min);
    const { from, to } = store.get();
    moveTo(year - (to - from) / 2);
  });

  thumb.addEventListener("keydown", (e) => {
    const span = store.get().to - store.get().from;
    const step = e.shiftKey ? span / 2 : span / 10;
    if (e.key === "ArrowLeft") { e.preventDefault(); panBy(-step); }
    else if (e.key === "ArrowRight") { e.preventDefault(); panBy(step); }
    else if (e.key === "Home") { e.preventDefault(); moveTo(min); }
    else if (e.key === "End") { e.preventDefault(); moveTo(max); }
  });

  wheelTarget?.addEventListener("wheel", (e) => {
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
    if (!horizontal) return;
    e.preventDefault();
    const { from, to } = store.get();
    const plotPx = Math.max(240, wheelTarget.clientWidth - 170);
    const delta = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * ((to - from) / plotPx);
    panBy(delta);
  }, { passive: false });

  function update(state) {
    const range = max - min;
    thumb.style.left = `${((state.from - min) / range) * 100}%`;
    thumb.style.width = `${((state.to - state.from) / range) * 100}%`;
    thumb.classList.toggle("is-full", state.from <= min && state.to >= max);
    thumb.setAttribute("aria-valuemin", String(min));
    thumb.setAttribute("aria-valuemax", String(max));
    thumb.setAttribute("aria-valuenow", String(state.from));
    thumb.title = `${formatYear(state.from)} – ${formatYear(state.to)}`;
  }
  return { update };
}
