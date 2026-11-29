# Schemat danych

Wszystkie rekordy mają ten sam rdzeń; pola dodatkowe zależą od rodzaju rekordu. Loader (`js/data-loader.js`) łączy pliki w jeden model, więc o miejscu zapisu decyduje temat, nie typ pola. Audyt: `powershell -File scripts\audit.ps1`.

## Pliki
| Plik | Rola | Warstwa |
|---|---|---|
| `timeline.json` | konfiguracja: `range`, `presets`, `groups` → `rows`, `narrativeFiles`, `formationFiles` | – |
| `empires.json` | historia polityczna: państwa, dynastie, okresy, osoby, bitwy | `politics` |
| `archaeology.json` | stanowiska, inskrypcje, odkrycia, rękopisy | `archaeology` |
| `biblical-events.json` | wydarzenia i postacie biblijne (wiersze `bk-*`) | – |
| `biblical-books.json` | tylko `book-dtr` | – |
| `canon-books.json` | księgi kanonu (`canon-*`) | `canon` |
| `narratives/<abbr>.json` | narracje księgi (`nar-<abbr>-NN`), rozszerzone pola opisu | – |
| `formation/<wiersz>.json` | powstawanie ksiąg (`comp-*`) i tradycje, źródła, przekłady | – |
| `locations.json` | miejsca bez własnego wpisu na osi: punkty, obszary, trasy | – |
| `sources.json` | bibliografia (`src-*` i inne) | – |

## Rdzeń rekordu (wszystkie rekordy poza bibliografią)
| Pole | Wymagane | Uwagi |
|---|---|---|
| `id` | tak | unikalne w całym projekcie; prefiks sugeruje rodzaj: `emp-`, `arch-`, `ev-`, `bib-`, `loc-`, `area-`, `route-`, `canon-`, `comp-`, `nar-`, `src-` |
| `name` | tak | nazwa wyświetlana; **służy też do automatycznych linków w tekście** (patrz „Wzmianki”) |
| `type` | tak | rodzaj (etykieta w `js/labels.js`); nowe wartości działają bez zmian w kodzie |
| `category` | tak | id wiersza osi z `timeline.json`; dla miejsc dowolny opis tekstowy |
| `startYear`, `endYear` | tak (miejsca: `null`) | p.n.e. = liczby ujemne; zakres osi −3500…0 |
| `description` | tak | zalecane ≥ 40 znaków |
| `relatedLocations`, `relatedEvents` | nie | id rekordów; wystarczy zapis z jednej strony, loader robi relację dwustronną; **puste tablice pomijaj** |
| `references` | nie | id z `sources.json` albo zwykły tekst („Rdz 11,28”) |
| `confidence` | zalecane | `established` / `probable` / `approximate` / `disputed` |
| `wiki` | zalecane | pełny adres artykułu Wikipedii |

## Pola opcjonalne wspólne
`region` (podpis w wierszu z podziałem), `historicalSignificance`, `biblicalSignificance`, `culture`, `language`, `articles` (`[{title,url,note}]`), `layer` (zwykle z pliku), `color`, `areaColor`, `aliases` (dodatkowe nazwy do auto-linków), `noLink: true` (nie linkuj w tekstach).

## Geometria (miejsca i rekordy osi z miejscem na mapie)
`geometry: { kind: "point" | "area" | "route", coords }`, współrzędne `[szerokość, długość]`; `area` ≥ 3 punkty, `route` ≥ 2. Rekord osi z `geometry` jest jednocześnie obiektem mapy (jeden opis, jedne powiązania).

## Pola specyficzne
| Rodzaj | Pola |
|---|---|
| Księga kanonu (`canon-*`) | `abbr`, `section`, `order` |
| Powstawanie księgi (`comp-*`) | `abbr`, `section`, `compositionPlace`, `compositionAuthors`, `compositionSources`, `stages: [{kind: oral|written|redaction, from, to}]`; rozbudowane opisy: `tradition`, `dating`, `languageGenre`, `structure`, `sourcesNote`, `witnesses`, `canonicity`, `debates` |
| Narracja (`nar-*`) | `passage`, `ancientContext`, `compositionNote`, `fulfillment {economy, christ, church, eschaton, nt}`, `teaching[]`, `typology [{type, antitype, nt}]` |
| Bibliografia | `author`, `name` (tytuł), `publisher`, `year` |

Tekst z oznaczeniem `[do weryfikacji]` pokazuje znaczek „do weryfikacji”.

## Format plików
Pliki zapisuje edytor (`editor.html`) w jednolitym formacie: jedno pole rekordu w linii, stała kolejność pól (`editor/serialize.js`), tablice skalarów w jednej linii, LF i UTF-8. Dzięki temu zmiana jednego pola to zmiana jednej linii w gitcie. Poprawne pliki odtwarza ten sam serializer, więc ręczne zmiany układu CI zgłosi jako ostrzeżenie.

## Wzmianki w tekście
Panel opisu linkuje w tekście nazwy rekordów (miejsca, państwa, wydarzenia, narracje): dopasowanie po rdzeniach wyrazów, bez polskich znaków i wielkości liter. Nazwy z nawiasem lub myślnikiem (`Egipt — Nowe Państwo`) dają też krótką nazwę (`Egipt`); jeśli jest wspólna dla kilku rekordów, wygrywa miejsce na mapie, inaczej nie linkuje się wcale. Pomijane są nazwy krótsze niż 4 znaki oraz rekordy `canon-*`/`comp-*`. Do trudnych przypadków służy `aliases`.
