// Polskie etykiety dla wartości technicznych z plików JSON.
// Nieznana wartość 'type' jest po prostu wyświetlana bez zmian — nowe typy nie wymagają zmian w kodzie.

export const TYPE_LABELS = {
  "row-state": "Państwo / region", "row-period": "Okres historii biblijnej", "row-formation": "Okres powstawania tekstów",
  empire: "Imperium", kingdom: "Królestwo / państwo", civilization: "Cywilizacja", period: "Okres",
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
  { id: "cultures",    name: "Kultury",          color: "#4f6a45" },
  { id: "languages",   name: "Języki",           color: "#7b5a86" },
  { id: "archaeology", name: "Archeologia",      color: "#9a5f34" },
  { id: "canon",       name: "Księgi kanonu",    color: "#4f7f73" },
  { id: "period",      name: "Okresy",           color: "#1f3d38" },
];

/** Kategorie tras i miejsc z locations.json (pole "category"); nieznane są wyświetlane bez zmian. */
export const PLACE_CATEGORY_LABELS = {
  migration: "Wędrówka / przesiedlenie", deportation: "Deportacje, powroty i przesiedlenia", campaign: "Wyprawa wojenna",
  patriarchs: "Wędrówki patriarchów", exodus: "Wyjście i wejście do Kanaanu", trade: "Szlak handlowy", region: "Obszar",
};
