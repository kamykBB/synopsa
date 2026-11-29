// Schemat edytora: kolekcje ("typ wpisu" z listy rozwijanej) i pola formularza. Zgodny z data/SCHEMA.md.
// Rodzaje pól (kind): text, textarea, year, select, datalist, ids, refs, list (lista tekstów), bool, geometry,
// stages, typology, fulfillment, articles, number.

const E = (key, label, extra = {}) => ({ key, label, kind: "text", ...extra });

// --- Pola wspólne ---------------------------------------------------------------------------------
const ID = E("id", "Identyfikator (id)", { kind: "id", required: true, hint: "Unikalny w całym projekcie, np. ev-moj-wpis. Po zapisaniu nie da się go zmienić (aby zmienić, sklonuj wpis i usuń stary)." });
const NAME = E("name", "Nazwa", { required: true, hint: "Wyświetlana w atlasie. Służy też do automatycznych odnośników w tekstach, więc używaj pełnej, jednoznacznej nazwy." });
const ALIASES = E("aliases", "Dodatkowe nazwy (aliasy)", { kind: "list", rows: 1, hint: "Krótkie nazwy, po których wzmianki w tekstach mają prowadzić do tego wpisu (np. Babilonia dla Babilonu)." });
const NOLINK = E("noLink", "Nie linkuj w tekstach", { kind: "bool", hint: "Zaznacz, jeśli nazwa jest zbyt pospolita i błędnie linkuje się w opisach." });
const TYPE = E("type", "Rodzaj (type)", { kind: "datalist", source: "types", required: true });
const CATEGORY_ROW = E("category", "Wiersz na osi czasu (category)", { kind: "select", source: "rows", required: true, hint: "Wiersz osi, w którym pojawi się pasek." });
const CATEGORY_PLACE = E("category", "Kategoria miejsca", { kind: "datalist", source: "placeCategories", required: true });
const START = E("startYear", "Początek", { kind: "year", hint: "Rok; p.n.e. to lata przed Chrystusem. Dla zdarzenia jednorazowego początek = koniec." });
const END = E("endYear", "Koniec", { kind: "year" });
const CONF = E("confidence", "Pewność datowania", { kind: "select", source: "confidence" });
const DESC = E("description", "Opis", { kind: "textarea", rows: 8, required: true });
const WIKI = E("wiki", "Wikipedia (adres artykułu)", { kind: "url" });
const HIST = E("historicalSignificance", "Znaczenie historyczne", { kind: "textarea", rows: 3 });
const BIBL = E("biblicalSignificance", "Znaczenie dla Biblii", { kind: "textarea", rows: 3 });
const REGION = E("region", "Region / naród (podpis w wierszu)");
const CULTURE = E("culture", "Kultura");
const LANGUAGE = E("language", "Język");
const LAYER = E("layer", "Warstwa", { kind: "select", source: "layers", hint: "Zwykle wynika z pliku; ustaw tylko, gdy ma być inna." });
const COLOR = E("color", "Kolor (opcjonalnie)", { hint: "np. #b07a3a" });
const AREA_COLOR = E("areaColor", "Kolor obszaru na mapie", { hint: "np. #b07a3a" });
const GEOMETRY = E("geometry", "Miejsce na mapie", { kind: "geometry" });
const ARTICLES = E("articles", "Artykuły", { kind: "articles" });
const REL_LOC = E("relatedLocations", "Powiązane miejsca", { kind: "ids", scope: "places", hint: "Wpisz nazwę lub id i wybierz z listy. Powiązanie działa w obie strony." });
const REL_EV = E("relatedEvents", "Powiązane wydarzenia i obiekty", { kind: "ids", scope: "records" });
const REFS = E("references", "Odniesienia i bibliografia", { kind: "refs", hint: "Pozycja z bibliografii (wybierz z listy) albo zwykły tekst, np. Rdz 11,28." });

const TAIL = [WIKI, ARTICLES, REL_LOC, REL_EV, REFS];
const RELATIONS_ONLY = [REL_LOC, REL_EV, REFS];

const timelineBase = [ID, NAME, ALIASES, NOLINK, TYPE, CATEGORY_ROW, START, END, CONF, DESC];

export const COLLECTIONS = [
  {
    id: "empires", label: "Państwa, okresy i osoby (historia polityczna)", files: ["empires"], idPrefix: "emp-", defaults: { type: "kingdom" },
    fields: [...timelineBase, REGION, CULTURE, LANGUAGE, HIST, BIBL, GEOMETRY, AREA_COLOR, ...TAIL],
  },
  {
    id: "archaeology", label: "Archeologia i źródła pozabiblijne", files: ["archaeology"], idPrefix: "arch-", defaults: { type: "inscription" },
    fields: [...timelineBase, REGION, LANGUAGE, HIST, BIBL, GEOMETRY, ...TAIL],
  },
  {
    id: "events", label: "Wydarzenia i postacie biblijne", files: ["biblical-events"], idPrefix: "bib-", defaults: { type: "event" },
    fields: [...timelineBase, LAYER, REGION, LANGUAGE, HIST, BIBL, GEOMETRY, AREA_COLOR, ...TAIL],
  },
  {
    id: "canon", label: "Księgi kanonu", files: ["canon-books"], idPrefix: "canon-", defaults: { type: "canon" },
    fields: [ID, NAME, TYPE, CATEGORY_ROW, E("abbr", "Skrót", { required: true }), E("section", "Dział kanonu", { required: true }),
      E("order", "Kolejność w kanonie", { kind: "number" }), START, END, CONF, DESC, BIBL, ...TAIL],
  },
  {
    id: "formation", label: "Powstawanie ksiąg, tradycje i przekłady", files: ["@formation", "biblical-books"], idPrefix: "comp-", defaults: { type: "composition" },
    fields: [ID, NAME, ALIASES, NOLINK, TYPE, CATEGORY_ROW, E("abbr", "Skrót księgi"), E("section", "Dział kanonu"), START, END, CONF, DESC,
      E("compositionPlace", "Miejsce powstania", { kind: "textarea", rows: 2 }),
      E("compositionAuthors", "Autorzy / tradycja autorstwa", { kind: "textarea", rows: 3 }),
      E("compositionSources", "Materiał i źródła (krótko)", { kind: "textarea", rows: 3 }),
      E("stages", "Etapy powstania", { kind: "stages" }),
      E("tradition", "Tradycja i autorstwo", { kind: "textarea", rows: 6 }),
      E("dating", "Datowanie i etapy", { kind: "textarea", rows: 6 }),
      E("languageGenre", "Język i gatunek", { kind: "textarea", rows: 4 }),
      E("structure", "Budowa i treść", { kind: "textarea", rows: 6 }),
      E("sourcesNote", "Źródła i redakcja", { kind: "textarea", rows: 6 }),
      E("witnesses", "Rękopisy i przekłady", { kind: "textarea", rows: 6 }),
      E("canonicity", "Kanoniczność i nauczanie Kościoła", { kind: "textarea", rows: 6 }),
      E("debates", "Sporne kwestie", { kind: "textarea", rows: 5 }),
      CULTURE, LANGUAGE, HIST, BIBL, ...TAIL],
  },
  {
    id: "narratives", label: "Narracje biblijne", files: ["@narratives"], idPrefix: "nar-", defaults: { type: "narrative" },
    fields: [ID, NAME, TYPE, CATEGORY_ROW, E("passage", "Fragment biblijny", { hint: "np. Rdz 1,1–2,4a" }), START, END, CONF,
      E("description", "Streszczenie", { kind: "textarea", rows: 8, required: true }),
      E("ancientContext", "Powiązania z historią starożytną", { kind: "textarea", rows: 8 }),
      E("compositionNote", "Powstawanie tekstu", { kind: "textarea", rows: 6 }),
      E("fulfillment", "Zapowiedź i wypełnienie w Nowym Testamencie", { kind: "fulfillment" }),
      E("typology", "Typ → wypełnienie", { kind: "typology" }),
      E("teaching", "Nauczanie Kościoła", { kind: "list", rows: 3, hint: "Jedna pozycja na pole; niepewne odwołania oznacz [do weryfikacji]." }),
      WIKI, ...RELATIONS_ONLY],
  },
  {
    id: "locations", label: "Miejsca na mapie (miasta, obszary, trasy)", files: ["locations"], idPrefix: "loc-", defaults: { type: "city" },
    fields: [ID, NAME, ALIASES, NOLINK, TYPE, CATEGORY_PLACE, START, END, DESC, GEOMETRY, COLOR, WIKI, ...RELATIONS_ONLY],
    placesList: true,
  },
  {
    id: "sources", label: "Bibliografia", files: ["sources"], idPrefix: "", defaults: { type: "bibliography", category: "bibliography", startYear: null, endYear: null },
    fields: [ID, NAME, E("author", "Autor / redaktor"), E("year", "Rok wydania", { kind: "number" }), E("publisher", "Wydawca"), DESC],
    simple: true,
  },
];

export const KNOWN_TYPES_FALLBACK = [];

/** Ostrzeżenia o długości opisu itp. (poziom "warn"). */
export const MIN_DESC = 40;
export const CONFIDENCE_VALUES = ["established", "probable", "approximate", "disputed"];
export const GEOMETRY_KINDS = { point: 1, area: 3, route: 2 };
