# Biblical History Explorer

Statyczny, interaktywny atlas starożytnego Bliskiego Wschodu: **historia polityczna**, **wydarzenia biblijne**, **powstawanie Biblii**, **archeologia**, **kultury i języki** na jednych osiach czasu, zsynchronizowanych z mapą.

Bez backendu, bez bazy danych, bez kroku budowania. Całość treści to pliki JSON w `data/`.

> **Uwaga o treści.** Dane przykładowe (ok. 170 rekordów) są punktem wyjścia do rozbudowy. Daty są orientacyjne, a wiele z nich (patriarchowie, wyjście z Egiptu, warstwy J/E/D/P) jest sporne w badaniach, co oznaczono polem `confidence`. Zasięgi państw na mapie są schematyczne. Przed cytowaniem sprawdźcie dane w literaturze.

> **Zakres.** Na razie tylko Stary Testament i czas do początku naszej ery (suwak: 3500 p.n.e. – 0). Dane Nowego Testamentu usunięto.

> **Historia świecka w jednej grupie („Historia”).** Państwa, kultury, języki i archeologia (stele, odkrycia, manuskrypty, stanowiska) leżą w wierszach państw i regionów (Egipt, Asyria, Lewant…). O wierszu decyduje pole `category`, a rodzaj rekordu (kolor paska i rodzaj ukrywany/pokazywany przez `state.layers`) wynika z pliku: `empires`, `cultures`, `languages` albo `archaeology`.

> **Księgi kanonu.** `data/canon-books.json` zawiera 46 ksiąg Starego Testamentu wg kanonu katolickiego, każda jako osobny rekord (`abbr` – skrót, `section` – dział, `order` – kolejność). Księga leży w wierszu okresu, którego dotyczy jej akcja, a jej daty opisują czas opisywanych wydarzeń, nie datę spisania (ta jest w grupie „Powstawanie Biblii”). Okresy wierszy w „Historii biblijnej” wzorowane są na podziale Biblijnej Osi Czasu (The Great Adventure).

> **Historia a powstawanie.** „Historia biblijna” ma dla każdego okresu obrys całego okresu (`type: period`) oraz wydarzenia i księgi (zakres opisywanych wydarzeń). „Powstawanie Biblii” ma wiersze o tych samych nazwach okresów: dla każdej księgi jeden pasek z etapami (`stages`: tradycja ustna, spisanie, redakcja), miejscem, autorami i źródłami (`data/composition.json`). W „Historii” osobne wiersze opisują Kanaan i ludy z Biblii (Izraelici, Filistyni, Fenicjanie, Aramejczycy, Edom/Moab/Ammon) wraz ze śladami archeologicznymi.

> **Księgi.** W lewym górnym panelu zakładka „Księgi” pokazuje siatkę skrótów 46 ksiąg (dział kanonu → księga, z szukajką). Wybór księgi zaznacza ją na osi (podświetla jej powiązania) i ustawia w „Warstwach” tylko te warstwy, w których leżą jej elementy (tło historyczne, historia biblijna, powstawanie). Pozostałe filtry działają jak zwykle; „Włącz wszystko” przywraca wszystkie warstwy. Opis księgi ma też przycisk „Zaznacz warstwy tej księgi” i sekcje powiązań (powstawanie, tło, opisywana historia).

## Stack i dlaczego

| Element | Wybór | Powód |
|---|---|---|
| Język / UI | JavaScript (moduły ES), bez frameworka | brak builda → działa w Live Server i na GitHub Pages bez konfiguracji; mały, czytelny kod |
| Mapa | [Leaflet](https://leafletjs.com/) 1.9 (CDN) | lekka, dojrzała, obsługuje punkty, wielokąty i linie |
| Kafelki mapy | OpenStreetMap | bez klucza API |
| Oś czasu | własna (Gantt, DOM + CSS) | pełna kontrola nad synchronizacją z mapą i filtrami; brak ciężkiej zależności |
| Dane | JSON | edycja ręczna, diff w gitcie |

## Uruchomienie lokalnie

`fetch()` nie działa z `file://`, więc potrzebny jest serwer HTTP:

- **VS Code:** zainstaluj rozszerzenie *Live Server*, kliknij prawym na `index.html` → *Open with Live Server*.
- albo, jeśli masz Node: `npx serve .` w katalogu repozytorium i otwórz stronę główną.
- albo, jeśli masz Pythona: `python -m http.server 8000` i otwórz `http://localhost:8000/`.

## Publikacja na GitHub Pages

1. Wypchnij repozytorium na GitHub.
2. *Settings → Pages → Build and deployment → Source: Deploy from a branch*, gałąź `main`, folder `/ (root)`.
3. Aplikacja będzie pod `https://<użytkownik>.github.io/<repo>/`.

Wszystkie ścieżki w aplikacji są względne, więc działa z dowolnego podkatalogu.

## Struktura katalogów

```
./
├─ index.html                  aplikacja (atlas)
├─ editor.html                 generator wpisów JSON (w trakcie przebudowy, na razie może nie działać)
├─ editor/                     zasoby edytora (style.css, editor.js, utils.js)
├─ css/explorer.css
├─ data/                       ← TU DODAJECIE TREŚĆ
│  ├─ timeline.json            konfiguracja grup/wierszy osi + presety + rekordy tradycji tekstowych i kanonu
│  ├─ empires.json             historia polityczna
│  ├─ biblical-events.json     wydarzenia i postacie biblijne
│  ├─ biblical-books.json      historia deuteronomistyczna (pozostałe księgi: canon-books.json, composition.json)
│  ├─ archaeology.json         stanowiska, odkrycia, inskrypcje, manuskrypty
│  ├─ cultures.json            kultury
│  ├─ languages.json           języki (każdy ma własny wiersz)
│  ├─ locations.json           miejsca: punkty, obszary, trasy
│  └─ sources.json             bibliografia
├─ js/
│  ├─ main.js                  łączy moduły: zdarzenie → store → computeView → update()
│  ├─ store.js                 stan (zakres czasu, filtry, wyszukiwanie, zaznaczenie)
│  ├─ data-loader.js           ładowanie JSON, indeksy, relacje dwustronne
│  ├─ filters.js               CAŁA logika filtrowania (czyste funkcje)
│  ├─ controls.js              panel warstw + suwak czasu
│  ├─ timeline.js              oś czasu (Gantt)
│  ├─ map.js                   mapa i synchronizacja z zaznaczeniem
│  ├─ detail.js                panel szczegółów
│  ├─ labels.js                polskie etykiety typów i pewności datowania
│  └─ utils.js
└─ scripts/validate-data.mjs   walidacja danych (Node)
```

## Model danych

Każdy rekord (poza bibliografią i miejscami mogą mieć dodatkowe pola) ma:

| Pole | Znaczenie |
|---|---|
| `id` | unikalny w całym projekcie, np. `bib-exile` |
| `name` | nazwa wyświetlana |
| `type` | rodzaj obiektu (`empire`, `event`, `person`, `book`, `site`, `inscription`, `city`, `area`, `route`…); nowe wartości działają bez zmian w kodzie, etykiety w `js/labels.js` są opcjonalne |
| `category` | **id wiersza** osi czasu z `timeline.json` (dla miejsc: dowolny opis) |
| `startYear`, `endYear` | lata; **p.n.e. to liczby ujemne** (`-586`); wydarzenie punktowe ma `startYear == endYear` |
| `description` | opis |
| `relatedLocations` | lista `id` miejsc |
| `relatedEvents` | lista `id` innych rekordów |
| `references` | `id` z `sources.json` **albo** zwykły tekst (np. `"Rdz 12–25"`) |

Opcjonalne: `confidence` (`established` / `probable` / `approximate` / `disputed`), `historicalSignificance`, `biblicalSignificance` (związek z Biblią, z podaniem księgi i fragmentu, np. „Wj 21,23–25”), `culture`, `language`, `articles` (lista `{title, url, note}`: artykuły z synopsa.pl, pokazywane w panelu opisu w sekcji „Artykuły”), `wiki` (pełny adres artykułu w Wikipedii; w panelu opisu pojawia się jako link „Wikipedia ↗”, a dla wersji angielskiej „Wikipedia (ang.) ↗”). Miejsca w `locations.json` też mogą mieć `wiki`.

Typy wydarzeń historycznych: `event` (wydarzenie), `battle` (bitwa), `person` (postać), `site` / `discovery` / `inscription` (archeologia).

### Relacje wiele-do-wielu

Jeden rekord może wskazywać wiele miejsc, a jedno miejsce może należeć do wielu rekordów. **Relacje są dwustronne i wystarczy zapisać je w jednym miejscu.** Przykład: „Wygnanie babilońskie", „Źródło P" i „Babilon":

```json
// biblical-events.json
{ "id": "bib-exile", "relatedLocations": ["loc-babylon", "loc-jerusalem"], "relatedEvents": ["src-p"], ... }

// timeline.json (items)
{ "id": "src-p", "relatedLocations": ["loc-babylon"], ... }
```

Po kliknięciu „Babilon" (na mapie) podświetlą się na osi czasu wszystkie powiązane rekordy, a po kliknięciu „Wygnanie babilońskie" na mapie zaświecą się Babilon, Jerozolima, trasa deportacji i obszar imperium.

### Miejsca (`locations.json`)

```json
{ "id": "loc-babylon", "name": "Babilon", "type": "city", "category": "Mezopotamia",
  "geometry": { "kind": "point", "coords": [32.536, 44.421] },   // [szerokość, długość]
  "startYear": null, "endYear": null,
  "description": "...", "relatedLocations": [], "relatedEvents": [], "references": [] }
```

`geometry.kind`: `point` (1 punkt), `area` (wielokąt, min. 3 punkty), `route` (linia, min. 2 punkty). **Rekord osi czasu może mieć własne pole `geometry`** (oraz opcjonalnie `areaColor` dla obszaru): to ten sam obiekt widoczny na osi i na mapie (np. Edom jako królestwo i obszar, stanowisko archeologiczne i jego miejsce, Wyjście i jego trasa), z jednym opisem i jednym zestawem powiązań. Osobny wpis w `locations.json` zakładamy tylko dla miejsc, które nie są niczym innym (np. miasta bez własnego wpisu). Miejsca z `startYear`/`endYear` są filtrowane suwakiem czasu.

## Jak dodać…

- **Nowe wydarzenie:** dopisz rekord do odpowiedniego pliku (np. `biblical-events.json`). `category` musi być `id` istniejącego wiersza.
- **Nowy wiersz osi czasu** (np. „Fenicja"): dopisz `{ "id": "phoenicia", "name": "Fenicja" }` do `rows` wybranej grupy w `timeline.json`.
- **Nową grupę:** dopisz obiekt do `groups` w `timeline.json` (z `color`).
- **Nowe miejsce:** dopisz do `locations.json` i wskaż jego `id` w `relatedLocations` wydarzenia.
- **Nową pozycję bibliograficzną:** dopisz do `sources.json` i wpisz jej `id` w `references`.

Po zmianach uruchom walidację (wymaga Node): `node scripts/validate-data.mjs`. Bez Node: otwórz aplikację i zajrzyj do konsoli przeglądarki. Błędy w odwołaniach są tam raportowane jako `[dane] ...`.

## Interakcje

- **Klik w element osi czasu:** podświetla go, powiązane elementy dostają czerwoną obwódkę, mapa przybliża powiązane miejsca (obszary i trasy też), a po prawej wysuwa się panel szczegółów.
- **Klik w obiekt na mapie:** to samo, tylko od strony miejsca.
- **Suwak czasu** (3500 p.n.e. – 0): przycina oś czasu do wybranego okna i filtruje mapę. Obok gotowe zakresy (edytowalne w `timeline.json → presets`).
- **Panel warstw:** włączanie i wyłączanie całych grup lub pojedynczych wierszy; wyszukiwarka (ignoruje wielkość liter i polskie znaki).
- **Mapa:** zoom, przesuwanie, przycisk pełnego ekranu (⤢).
- **Klawisze:** `/` – wyszukiwarka, `Esc` – zamknij panel / pełny ekran.
- **Linki:** adres `…/#bib-exile` otwiera konkretny element. Parametry `?from=-700&to=-330&q=babilon` ustawiają zakres i wyszukiwanie.

## Rozwój

Przepływ jednokierunkowy: zdarzenie interfejsu → `store.set(...)` → `computeView()` (`filters.js`) → `update()` w każdym module. Żeby zmienić zasady filtrowania, edytuj tylko `filters.js`. Żeby dodać nowy widok (np. wykres), napisz moduł z funkcją `update(state, view)` i wywołaj go w `refresh()` w `main.js`.

## Znane ograniczenia i pomysły

- Obszary państw są schematyczne; do dokładniejszych granic warto użyć GeoJSON (np. [AWMC](https://awmc.unc.edu/)) i dodać `geometry.kind: "geojson"`.
- Dla bardzo wielu rekordów (tysiące) warto dodać wirtualizację wierszy osi czasu.
- Brak trybu ciemnego.
