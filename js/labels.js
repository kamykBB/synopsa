// Polskie etykiety dla wartości technicznych z plików JSON.
// Nieznana wartość 'type' jest po prostu wyświetlana bez zmian — nowe typy nie wymagają zmian w kodzie.

export const TYPE_LABELS = {
  "row-state": "Państwo / region", "row-book": "Księga (wiersz)", "row-period": "Okres historii biblijnej", "row-formation": "Okres powstawania tekstów",
  empire: "Imperium", kingdom: "Królestwo / państwo", dynasty: "Dynastia", civilization: "Cywilizacja", period: "Okres",
  event: "Wydarzenie", battle: "Bitwa", narrative: "Narracja biblijna", person: "Postać", institution: "Instytucja",
  tradition: "Tradycja", source: "Źródło tekstowe (hipotetyczne)", redaction: "Redakcja", translation: "Przekład",
  canon: "Kanon", book: "Księga", composition: "Powstanie księgi", peoples: "Ludy", site: "Stanowisko archeologiczne", discovery: "Odkrycie",
  inscription: "Inskrypcja", manuscript: "Manuskrypt", culture: "Kultura", language: "Język",
  city: "Miasto", place: "Miejsce", area: "Obszar", route: "Trasa", bibliography: "Pozycja bibliograficzna",
};

export const CONFIDENCE_LABELS = {
  established: "datowanie ugruntowane",
  probable: "datowanie prawdopodobne",
  approximate: "datowanie przybliżone",
  disputed: "datowanie sporne",
};

export const typeLabel = (type) => TYPE_LABELS[type] ?? type ?? "—";
export const confidenceLabel = (c) => CONFIDENCE_LABELS[c] ?? c ?? "";

/** Warstwy treści w wierszach historii świeckiej (wiersz = państwo/region, warstwa = rodzaj rekordu). */
export const LAYERS = [
  { id: "politics",    name: "Państwa i okresy", color: "#3a4554" },
  { id: "archaeology", name: "Archeologia",      color: "#9a5f34" },
  { id: "canon",       name: "Księgi kanonu",    color: "#4f7f73" },
];

/** Kolor znacznika regionu (naród/państwo) na pasku w wierszach z podziałem: Lewant, Mezopotamia. */
export const REGION_COLORS = {
  "Sumer i Akad": "#c9a13b", "Asyria": "#a33b3b", "Babilonia": "#3b6fb0", "Mitanni": "#7a68b0", "Persja": "#3f9f86",
  "Kanaan": "#c0792f", "Izrael i Juda": "#2f7fb5", "Filistyni": "#a8508f", "Fenicja": "#2a9aa3", "Aramejczycy": "#9a9a2f",
  "Zajordanie": "#8a5f45", "Syria": "#6a9a3a", "Hetyci": "#9a4a4a",
};

/** Kategorie tras i miejsc z locations.json (pole "category"); nieznane są wyświetlane bez zmian. */
export const PLACE_CATEGORY_LABELS = {
  migration: "Wędrówka / przesiedlenie", deportation: "Deportacje, powroty i przesiedlenia", campaign: "Wyprawa wojenna",
  patriarchs: "Wędrówki patriarchów", exodus: "Wyjście i wejście do Kanaanu", trade: "Szlak handlowy", region: "Obszar",
};
