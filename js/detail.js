// Wysuwany panel szczegółów (po prawej stronie osi czasu).
// Pokazuje tylko te sekcje, dla których rekord ma dane.

import { h, formatRange } from "./utils.js";
import { typeLabel, confidenceLabel, PLACE_CATEGORY_LABELS } from "./labels.js";
import { bookScope } from "./filters.js";

const STAGE_LABELS = { oral: "Tradycja ustna", written: "Spisanie", redaction: "Redakcja" };

export function createDetail({ mount, model, onSelect, onClose, onBack, onShowOnMap, onSelectBook }) {
  let renderedId = undefined;

  function section(title, content) {
    if (content == null || (Array.isArray(content) && content.length === 0) || content === "") return null;
    return h("section", { class: "detail-section" }, h("h3", {}, title), content);
  }

  const paragraph = (text) => (text ? h("p", {}, text) : null);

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
    const { events, places } = model.neighbors(rec.id);

    // Karta księgi (canon-* / comp-*): powiązania pogrupowane na trzy części + wejście w tryb księgi.
    const scope = rec.id.startsWith("canon-") || rec.id.startsWith("comp-") ? bookScope(model, rec.id) : null;
    const inGroup = (groupId) => scope
      ? [...scope.ids].map((i) => model.byId.get(i)).filter((r) => r?.row?.groupId === groupId && r.id !== scope.book.id && r.id !== scope.comp?.id)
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
    const refs = rec.references ?? [];
    const bibliography = refs.map((r) => model.byId.get(r)).filter((r) => r?.kind === "source");
    const plain = refs.filter((r) => !model.byId.has(r));

    const category = rec.kind === "location" ? (PLACE_CATEGORY_LABELS[rec.category] ?? rec.category) : rec.row ? `${rec.row.groupName} › ${rec.row.name}` : rec.category;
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
          h("p", { class: "detail-date" },
            rec.startYear != null ? formatRange(rec.startYear, rec.endYear) : "bez ścisłych dat",
            rec.confidence ? h("span", { class: `conf-tag conf-${rec.confidence}` }, confidenceLabel(rec.confidence)) : null)),
        h("div", { class: "detail-actions" },
          canBack ? h("button", { type: "button", class: "icon-btn", title: "Wstecz – poprzedni opis (Alt+←)", "aria-label": "Wstecz: pokaż poprzedni opis", onclick: onBack }, "←") : null,
          h("button", { type: "button", class: "icon-btn", title: "Zamknij (Esc)", "aria-label": "Zamknij panel szczegółów", onclick: onClose }, "×"))),
      h("div", { class: "detail-body" },
        focusButton,
        h("button", { type: "button", class: "btn-primary", onclick: () => onShowOnMap(rec.id) }, "Pokaż na mapie"),
        paragraph(rec.description),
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
          section(`Opisywana historia (${inGroup("biblical").length})`, chipsOf(inGroup("biblical"))),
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
