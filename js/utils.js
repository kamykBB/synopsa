// Drobne narzędzia współdzielone przez moduły.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** 586 → "586 n.e.", -586 → "586 p.n.e." */
export function formatYear(y) {
  if (y == null) return "—";
  return y < 0 ? `${-y} p.n.e.` : `${y} n.e.`;
}

/** Zakres lat w czytelnej formie: "1010–970 p.n.e.", "33–65 n.e.", "4 p.n.e. – 30 n.e." */
export function formatRange(a, b) {
  if (a == null) return "—";
  const end = b ?? a;
  if (a === end) return formatYear(a);
  if (a < 0 && end < 0) return `${-a}–${-end} p.n.e.`;
  if (a > 0 && end > 0) return `${a}–${end} n.e.`;
  return `${formatYear(a)} – ${formatYear(end)}`;
}

/** Tworzy element DOM: h("div", { class: "x", onclick: fn }, "tekst", child, ...) */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (key === "style" && typeof value === "object") {
      // zmienne CSS (--nazwa) wymagają setProperty; Object.assign by je zignorował
      for (const [prop, v] of Object.entries(value)) {
        if (prop.startsWith("--")) el.style.setProperty(prop, v);
        else el.style[prop] = v;
      }
    }
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key === "class") el.className = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

/** Wyszukiwanie bez rozróżniania wielkości liter i polskich znaków diakrytycznych. */
export function fold(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}
