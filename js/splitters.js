// Przeciągane granice układu: wysokość (góra: panel + mapa / dół: osie czasu),
// szerokość (panel warstw / mapa) oraz szerokość panelu opisu.
//
// Podczas przeciągania rusza się tylko cienka linia-podgląd; nowy układ jest stosowany
// JEDEN raz po puszczeniu przycisku (skokowo, jak po dwukliku). Dzięki temu oś czasu i mapa
// nie są przeliczane w każdej klatce. Wartości zapamiętywane w localStorage.
// Dwuklik przywraca ustawienie domyślne; strzałki działają z klawiatury.

const KEY = "atlas-layout-v1";
const MIN_TOP = 140, MIN_BOTTOM = 150, MIN_CONTROLS = 170, MIN_MAP = 240, MIN_DETAIL = 260, MIN_TIMELINE = 320;
const HANDLE = 8;

export function createSplitters({ atlas, top, wrap }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const save = (patch) => {
    Object.assign(saved, patch);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* tryb prywatny */ }
  };

  // Każdy splitter: clampPx (dozwolona wartość), apply (ustawia zmienną CSS), current (aktualna wartość), reset.
  const defs = {
    top: {
      el: document.getElementById("split-h"), axis: "y", container: atlas, key: "topH",
      clampPx: (px) => clamp(px, MIN_TOP, Math.max(MIN_TOP, atlas.clientHeight - HANDLE - MIN_BOTTOM)),
      apply(px) { atlas.style.setProperty("--top-h", `${this.clampPx(px)}px`); },
      current: () => top.getBoundingClientRect().height,
      reset: () => atlas.style.removeProperty("--top-h"),
    },
    controls: {
      el: document.getElementById("split-v"), axis: "x", container: top, key: "controlsW",
      clampPx: (px) => clamp(px, MIN_CONTROLS, Math.max(MIN_CONTROLS, top.clientWidth - HANDLE - MIN_MAP)),
      apply(px) { top.style.setProperty("--controls-w", `${this.clampPx(px)}px`); },
      current: () => document.getElementById("controls").getBoundingClientRect().width,
      reset: () => top.style.removeProperty("--controls-w"),
    },
    detail: {
      el: document.getElementById("split-d"), axis: "x", container: wrap, key: "detailW", invert: true,
      clampPx: (px) => clamp(px, MIN_DETAIL, Math.max(MIN_DETAIL, wrap.clientWidth - HANDLE - MIN_TIMELINE)),
      apply(px) { wrap.style.setProperty("--detail-w", `${this.clampPx(px)}px`); },
      current: () => document.getElementById("detail").getBoundingClientRect().width,
      reset: () => wrap.style.removeProperty("--detail-w"),
    },
  };

  function attach(def) {
    const { el, axis, container, key, invert = false } = def;
    if (!el) return;

    /** Wartość (px) odpowiadająca pozycji wskaźnika. */
    const valueAt = (ev) => {
      const r = container.getBoundingClientRect();
      if (axis === "y") return ev.clientY - r.top - HANDLE / 2;
      return invert ? r.right - ev.clientX - HANDLE / 2 : ev.clientX - r.left - HANDLE / 2;
    };

    /** Linia-podgląd w miejscu, gdzie granica znajdzie się po puszczeniu. */
    function placeGhost(ghost, value) {
      const r = container.getBoundingClientRect();
      if (axis === "y") {
        Object.assign(ghost.style, { left: `${r.left}px`, width: `${r.width}px`, top: `${r.top + value + HANDLE / 2 - 1.5}px`, height: "3px" });
      } else {
        const x = invert ? r.right - value - HANDLE / 2 : r.left + value + HANDLE / 2;
        Object.assign(ghost.style, { top: `${r.top}px`, height: `${r.height}px`, left: `${x - 1.5}px`, width: "3px" });
      }
    }

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
      document.body.classList.add("is-resizing");
      const ghost = document.createElement("div");
      ghost.className = "splitter-ghost";
      document.body.append(ghost);
      let value = def.clampPx(valueAt(e));
      placeGhost(ghost, value);

      let frame = 0;
      const move = (ev) => {
        value = def.clampPx(valueAt(ev));
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; placeGhost(ghost, value); });
      };
      const up = (ev) => {
        cancelAnimationFrame(frame);
        el.releasePointerCapture?.(ev.pointerId);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        ghost.remove();
        el.classList.remove("is-dragging");
        document.body.classList.remove("is-resizing");
        if (ev.type === "pointerup") { def.apply(value); save({ [key]: value }); } // jedno przeliczenie układu
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });

    el.addEventListener("dblclick", () => {
      def.reset();
      save({ [key]: null });
    });

    el.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 60 : 20;
      const dir = ({ ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key] ?? 0) * (invert ? -1 : 1);
      if (!dir || (axis === "y") !== (e.key === "ArrowUp" || e.key === "ArrowDown")) return;
      e.preventDefault();
      def.apply(def.current() + dir * step);
      save({ [key]: def.current() });
    });
  }

  Object.values(defs).forEach(attach);
  for (const def of Object.values(defs)) if (saved[def.key]) def.apply(saved[def.key]);

  // Po zmianie rozmiaru okna zapisane wartości nie mogą wypchnąć mapy lub osi poza ekran.
  window.addEventListener("resize", () => {
    for (const def of Object.values(defs)) if (saved[def.key]) def.apply(saved[def.key]);
  });
}
