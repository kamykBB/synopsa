// Wysuwany panel szczegółów (po prawej stronie osi czasu).
// Pokazuje tylko te sekcje, dla których rekord ma dane.

import { h, formatRange } from "./utils.js";
import { typeLabel, confidenceLabel, PLACE_CATEGORY_LABELS } from "./labels.js";
import { bookScope, narrativeSiblings } from "./filters.js";
import { createMentionLinker } from "./mentions.js";

const STAGE_LABELS = { oral: "Tradycja ustna", written: "Spisanie", redaction: "Redakcja" };
// Pola opisu powstania księgi / tradycji / przekładu (data/formation/*.json), w kolejności wyświetlania.
const COMPOSITION_LABELS = [
  ["tradition", "Tradycja i autorstwo"], ["dating", "Datowanie i etapy"], ["languageGenre", "Język i gatunek"], ["structure", "Budowa i treść"],
  ["sourcesNote", "Źródła i redakcja"], ["witnesses", "Rękopisy i przekłady"], ["canonicity", "Kanoniczność i nauczanie Kościoła"], ["debates", "Sporne kwestie"],
];
const BOOK_GROUPS = new Set(["bk-pentateuch", "bk-historical", "bk-wisdom", "bk-prophets"]);
// Pola "fulfillment" narracji: zapowiedź i wypełnienie w Nowym Testamencie (w tej kolejności).
const FULFILLMENT_LABELS = [
  ["economy", "Ekonomia zbawienia"], ["christ", "Jezus Chrystus"], ["church", "Kościół i sakramenty"],
  ["eschaton", "Koniec czasów i odkupienie"], ["nt", "Teksty Nowego Testamentu"],
];

export function createDetail({ mount, model, onSelect, onClose, onBack, onShowOnMap, onSelectBook, onStep, onGoNarrative }) {
  let renderedId = undefined;
  let currentId = null; // rekord, którego opis budujemy (nie linkujemy go samego w jego tekście)
  const linker = createMentionLinker(model);

  /** Sekcja panelu. Z `fold` jest zwijana (details) i dostaje klasę `sec-<fold>`. */
  function section(title, content, fold) {
    if (content == null || (Array.isArray(content) && content.length === 0) || content === "") return null;
    if (fold) return h("details", { class: `detail-section sec-${fold}`, open: true }, h("summary", {}, h("h3", {}, title)), content);
    return h("section", { class: "detail-section" }, h("h3", {}, title), content);
  }

  /** Tekst z oznaczeniem "[do weryfikacji]" (źródło, którego jeszcze nie sprawdzono) pokazuje to oznaczenie jako znaczek. */
  function rich(text) {
    return String(text).split(/(\[do weryfikacji\])/).flatMap((part) =>
      part === "[do weryfikacji]" ? h("span", { class: "verify", title: "Odwołanie do sprawdzenia w źródle" }, "do weryfikacji") : mentions(part));
  }

  /** Fragment tekstu z klikalnymi wzmiankami rekordów, które mają własny opis na stronie. */
  function mentions(text) {
    const found = linker.find(text, currentId);
    if (!found.length) return [text];
    const out = [];
    let pos = 0;
    for (const m of found) {
      const rec = model.byId.get(m.id);
      out.push(text.slice(pos, m.start));
      out.push(h("button", {
        type: "button", class: "mention", style: { "--chip-color": rec.color },
        title: `${rec.name}${rec.startYear != null ? ` (${formatRange(rec.startYear, rec.endYear)})` : ""}`,
        onclick: () => (rec.type === "narrative" && onGoNarrative ? onGoNarrative(rec.id) : onSelect(rec.id)),
      }, text.slice(m.start, m.end)));
      pos = m.end;
    }
    out.push(text.slice(pos));
    return out;
  }
  const paragraph = (text) => (text ? h("p", {}, ...rich(text)) : null);

  function chip(rec) {
    return h("button", { type: "button", class: "chip", style: { "--chip-color": rec.color }, onclick: () => onSelect(rec.id), title: formatRange(rec.startYear, rec.endYear) },
      h("i", { class: "chip-dot" }), rec.name,
      rec.startYear != null ? h("small", {}, formatRange(rec.startYear, rec.endYear)) : null);
  }

  function citation(src) {
    const publication = [src.publisher, src.year].filter(Boolean).join(", ");
    return h("li", {}, src.author ? `${src.author}, ` : "", h("em", {}, src.name), publication ? `, ${publication}` : "", ".");
  }

  function build(rec, canBack) {
    currentId = rec.id;
    const { events, places } = model.neighbors(rec.id);

    // Karta księgi (canon-* / comp-*): powiązania pogrupowane na trzy części + wejście w tryb księgi.
    const scope = rec.id.startsWith("canon-") || rec.id.startsWith("comp-") ? bookScope(model, rec.id) : null;
    const inGroup = (groupId) => scope
      ? [...scope.ids].map((i) => model.byId.get(i)).filter((r) => (groupId === "books" ? BOOK_GROUPS.has(r?.row?.groupId) : r?.row?.groupId === groupId) && r.id !== scope.book.id && r.id !== scope.comp?.id)
          .sort((a, b) => a.startYear - b.startYear)
      : [];
    const comp = scope?.comp;
    const compCard = scope && rec.id === scope.book.id && comp ? h("div", { class: "book-comp" },
      h("dl", { class: "meta" },
        comp.compositionPlace ? [h("dt", {}, "Gdzie"), h("dd", {}, comp.compositionPlace)] : null,
        comp.compositionAuthors ? [h("dt", {}, "Kto"), h("dd", {}, comp.compositionAuthors)] : null),
      comp.stages?.length ? h("ul", { class: "stages-list" }, comp.stages.map((st) =>
        h("li", {}, h("span", { class: `stage-dot st-${st.kind}` }), h("strong", {}, STAGE_LABELS[st.kind] ?? st.kind), ` · ${formatRange(st.from, st.to)}`))) : null,
      comp.compositionSources ? paragraph(comp.compositionSources) : null,
      h("div", { class: "chips" }, chip(comp))) : null;
    const focusButton = scope
      ? h("button", { type: "button", class: "btn-primary btn-book", onclick: () => onSelectBook(scope.book.id) }, "Zaznacz warstwy tej księgi") : null;
    const chipsOf = (list) => (list.length ? h("div", { class: "chips" }, list.map(chip)) : null);
    // Narracja biblijna: streszczenie, tło starożytne, powstawanie tekstu, zapowiedź i wypełnienie, nauczanie Kościoła.
    const isNarrative = rec.type === "narrative" && (rec.ancientContext || rec.fulfillment || rec.teaching);
    const fulfilment = rec.fulfillment
      ? h("dl", { class: "fulfilment" }, FULFILLMENT_LABELS.filter(([k]) => rec.fulfillment[k]).flatMap(([k, label]) =>
          [h("dt", {}, label), h("dd", {}, ...rich(rec.fulfillment[k]))])) : null;
    // Wykład: nawigacja po narracjach księgi, blok, cytat kluczowy, typ → wypełnienie, zdanie do zapamiętania.
    const siblings = rec.type === "narrative" ? narrativeSiblings(model, rec) : [];
    const pos = siblings.indexOf(rec);
    const navBtn = (label, title, target, dir) => h("button", {
      type: "button", class: "nav-btn", title, disabled: !target || null, onclick: () => onStep(dir),
    }, label);
    const nav = pos >= 0 ? h("div", { class: "detail-nav" },
      navBtn("‹ Poprzednia", "Poprzednia narracja księgi (PageUp)", siblings[pos - 1], -1),
      h("span", { class: "nav-count", title: "Numer narracji w księdze" }, `${pos + 1} / ${siblings.length}`),
      navBtn("Następna ›", "Następna narracja księgi (PageDown)", siblings[pos + 1], 1)) : null;
    const typology = rec.typology?.length ? h("ul", { class: "typology" }, rec.typology.map((t) => h("li", {},
      h("span", { class: "ty-type" }, ...rich(t.type)), h("span", { class: "ty-arrow", "aria-hidden": "true" }, "→"),
      h("span", { class: "ty-anti" }, ...rich(t.antitype), t.nt ? h("small", {}, t.nt) : null)))) : null;
    const teaching = rec.teaching?.length ? h("ul", { class: "teaching" }, rec.teaching.map((t) => h("li", {}, ...rich(t)))) : null;
    const refs = rec.references ?? [];
    const bibliography = refs.map((r) => model.byId.get(r)).filter((r) => r?.kind === "source");
    const plain = refs.filter((r) => !model.byId.has(r));

    const category = rec.kind === "location" ? (PLACE_CATEGORY_LABELS[rec.category] ?? rec.category) : rec.row ? `${rec.row.groupName} › ${rec.row.name}${rec.region ? ` › ${rec.region}` : ""}` : rec.category;
    const meta = h("dl", { class: "meta" },
      h("dt", {}, "Typ"), h("dd", {}, typeLabel(rec.type)),
      h("dt", {}, "Kategoria"), h("dd", {}, category),
      rec.section ? [h("dt", {}, "Dział kanonu"), h("dd", {}, `${rec.section}${rec.abbr ? ` (${rec.abbr})` : ""}`)] : null,
    rec.compositionPlace ? [h("dt", {}, "Gdzie"), h("dd", {}, rec.compositionPlace)] : null,
    rec.compositionAuthors ? [h("dt", {}, "Kto"), h("dd", {}, rec.compositionAuthors)] : null,
    rec.culture ? [h("dt", {}, "Kultura"), h("dd", {}, rec.culture)] : null,
      rec.language ? [h("dt", {}, "Język"), h("dd", {}, rec.language)] : null,
    );

    return [
      h("div", { class: "detail-head", style: { "--chip-color": rec.color } },
        h("div", { class: "detail-head-text" },
          h("span", { class: "badge" }, typeLabel(rec.type)),
          h("h2", {}, rec.name),
          rec.passage ? h("p", { class: "detail-passage" }, rec.passage) : null,
          h("p", { class: "detail-date" },
            rec.startYear != null ? formatRange(rec.startYear, rec.endYear) : "bez ścisłych dat",
            rec.confidence ? h("span", { class: `conf-tag conf-${rec.confidence}` }, confidenceLabel(rec.confidence)) : null)),
        h("div", { class: "detail-actions" },
          canBack ? h("button", { type: "button", class: "icon-btn", title: "Wstecz – poprzedni opis (Alt+←)", "aria-label": "Wstecz: pokaż poprzedni opis", onclick: onBack }, "←") : null,
          h("button", { type: "button", class: "icon-btn", title: "Zamknij (Esc)", "aria-label": "Zamknij panel szczegółów", onclick: onClose }, "×")),
        h("div", { class: "detail-map-row" }, h("button", { type: "button", class: "btn-primary btn-map", onclick: () => onShowOnMap(rec.id) }, "Pokaż na mapie")),
        nav),
      h("div", { class: "detail-body" },
        focusButton,
        isNarrative ? section("Streszczenie", paragraph(rec.description), "summary") : paragraph(rec.description),
        isNarrative ? [
          section("Powiązania z historią starożytną", paragraph(rec.ancientContext), "ancient"),
          section("Powstawanie tekstu", paragraph(rec.compositionNote), "composition"),
          section("Zapowiedź i wypełnienie w Nowym Testamencie", fulfilment, "fulfilment"),
          section("Typ → wypełnienie", typology, "typology"),
          section("Nauczanie Kościoła", teaching, "teaching"),
        ] : null,
        COMPOSITION_LABELS.some(([k]) => rec[k]) ? COMPOSITION_LABELS.map(([k, label]) => section(label, paragraph(rec[k]))) : null,
        rec.wiki ? h("p", { class: "wiki-link" }, h("a", { href: rec.wiki, target: "_blank", rel: "noopener noreferrer" },
          rec.wiki.includes("//en.") ? "Wikipedia (ang.) ↗" : "Wikipedia ↗")) : null,
        meta,
        section("Etapy powstania", rec.stages?.length ? h("ul", { class: "stages-list" }, rec.stages.map((st) =>
          h("li", {}, h("span", { class: `stage-dot st-${st.kind}` }), h("strong", {}, STAGE_LABELS[st.kind] ?? st.kind), ` · ${formatRange(st.from, st.to)}`))) : null),
        section("Materiał i źródła", paragraph(rec.compositionSources)),
        section("Znaczenie historyczne", paragraph(rec.historicalSignificance)),
        section("Znaczenie dla Biblii", paragraph(rec.biblicalSignificance)),
        scope ? [
          section("Powstawanie księgi", compCard),
          section(`Tło historyczne (${inGroup("political").length})`, chipsOf(inGroup("political"))),
          section(`Narracje i wydarzenia księgi (${inGroup("books").length})`, chipsOf(inGroup("books"))),
          section(`Źródła i tradycje (${inGroup("formation").length})`, chipsOf(inGroup("formation"))),
        ] : section(`Powiązane wydarzenia i obiekty (${events.length})`, events.length ? h("div", { class: "chips" }, events.map(chip)) : null),
        section(`Powiązane miejsca (${places.length})`, places.length ? h("div", { class: "chips" }, places.map(chip)) : null),
        section(`Artykuły (${(rec.articles ?? []).length})`, rec.articles?.length ? h("ul", { class: "articles" }, rec.articles.map((a) =>
          h("li", {}, h("a", { href: a.url, target: "_blank", rel: "noopener noreferrer" }, a.title, " ↗"),
            a.note ? h("p", { class: "article-note" }, a.note) : null))) : null),
        section("Bibliografia i źródła", bibliography.length ? h("ul", { class: "refs" }, bibliography.map(citation)) : null),
        section("Odniesienia", plain.length ? h("p", { class: "plain-refs" }, plain.join(" · ")) : null),
      ),
    ];
  }

  /** Stan bez zaznaczenia: panel zostaje na miejscu (oś czasu się nie przesuwa). */
  function empty() {
    return h("div", { class: "detail-empty" },
      h("h2", {}, "Opis"),
      h("p", {}, "Wybierz element, aby zobaczyć jego opis i powiązania. Pozostałe elementy zostaną wygaszone."),
      h("ul", { class: "hint-list" },
        h("li", {}, "pasek lub punkt na osi czasu"),
        h("li", {}, "nazwa wiersza w pierwszej kolumnie"),
        h("li", {}, "miejsce, obszar lub trasa na mapie")),
      h("p", {}, "Przycisk × albo Esc zdejmuje zaznaczenie i przywraca pełne kolory."));
  }

  function update(state) {
    const key = `${state.selectedId}|${state.canBack}`;
    if (key === renderedId) return;
    renderedId = key;
    const rec = state.selectedId ? model.byId.get(state.selectedId) : null;
    mount.classList.toggle("is-empty", !rec);
    mount.replaceChildren(...(rec ? build(rec, state.canBack) : [empty()]));
    mount.scrollTop = 0;
  }

  return { update };
}
