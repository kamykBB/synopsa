# Synopsis projektu: Oś czasu — starożytny Bliski Wschód i Pismo Święte

Stan na 2026-12-09. Plik jest też kontekstem dla Claude Code: opisuje, co projekt robi, jak jest zbudowany i czego jeszcze nie ma.

## Cel

Statyczna strona do prowadzenia wykładów o Piśmie Świętym (kanon katolicki) i porządkowania wiedzy wspólnie z innymi studentami. Zestawia na jednej osi czasu trzy rzeczy:

1. **Archeologia i źródła pozabiblijne** — co mówią inskrypcje, tabliczki, znaleziska.
2. **Biblia (opowieść)** — co i kiedy opisuje sam tekst, niezależnie od historyczności.
3. **Powstawanie Pisma** — kiedy (wg krytyki biblijnej) spisano dany fragment; księgi złożone z warstw mają osobne, nakładające się wpisy.

Dodatkowo: widok ludów i królestw (oś Y), mapa przy każdym wpisie, wątki łączące wpisy między ścieżkami, generator wpisów do wklejenia w JSON.

## Stack i decyzje

- HTML, CSS i JavaScript (moduły ES), **bez bazy danych, bez npm i bez kroku budowania**. Cała treść to pliki JSON w `data/`.
- Własny silnik osi czasu (`js/timeline-core.js`): gotowe biblioteki zakładają obiekty `Date` i źle radzą sobie z latami p.n.e. w skali tysiącleci. Tu lata to zwykłe liczby całkowite.
- Zewnętrznie tylko Leaflet z mapą OpenStreetMap i czcionki Google, z CDN. Bez internetu mapa nie działa.
- Publikacja: GitHub Pages z gałęzi `main`, folder `/ (root)`, repozytorium publiczne (prywatne wymaga płatnego planu). Workflow `.github/workflows/validate-data.yml` tylko waliduje dane.
- Konwencja dat: liczby całkowite **bez roku zerowego** (`-1208` = 1208 p.n.e., `70` = 70 n.e.).

## Strony

| Plik | Zawartość |
|---|---|
| `index.html` | Trzy ścieżki na jednej osi, mapa, panel szczegółów, podświetlanie wątków, przełączniki ścieżek, skoki do epok |
| `regions.html` | Wiersze = ludy, państwa i cywilizacje, każdy ze stolicami, wierzeniami i znaleziskami |
| `editor.html` | Formularz generujący JSON wpisu (nic nie zapisuje) |

Pewność datowania jest widoczna w obramowaniu wpisu: ciągłe = pewna, kreskowane = szacunkowa, kropkowane = sporna. Sporne wpisy mają `alternativeDatings`.

## Struktura

```
index.html, regions.html, editor.html
css/style.css                  wygląd, zmienne kolorów na górze pliku
js/
  utils.js                     konwencja dat, formatowanie, slugify
  data-loader.js               wczytuje data/*.json i łączy odwołania
  timeline-core.js             silnik osi czasu
  timeline-main.js             logika index.html
  timeline-regions.js          logika regions.html
  map.js                       panel mapy (Leaflet)
  modal.js                     panel szczegółów
  editor.js                    logika generatora
data/
  archaeological.json          ścieżka 1
  biblical.json                ścieżka 2
  scripture.json               ścieżka 3
  regions.json                 regiony (id używane jako regionId)
  threads.json                 wątki (memberIds = id wpisów)
  sources.json                 bibliografia (id używane jako sourceIds)
  schema/schema.json           schemat, podpowiedzi w VS Code
scripts/validate-data.mjs      walidacja danych (Node, bez zależności)
.vscode/                       schemat JSON i polecane rozszerzenie Live Server
```

## Model danych (skrót)

Wpis w `archaeological/biblical/scripture.json`: `id`, `track`, `title`, `dateFrom`, `dateTo`, `dateConfidence` (`pewna` / `szacunkowa` / `sporna`), `alternativeDatings`, `regionId`, `summary`, `description`, `keyFinds`, `capitals`, `beliefs`, `map`, `threadIds`, `sourceIds` oraz pola specyficzne dla ścieżki. Pełny opis w `data/schema/schema.json` i `CONTRIBUTING.md`.

## Dane

Zestaw **przykładowy**: 37 wpisów, 12 regionów, 5 wątków, 17 pozycji bibliograficznych. Daty i bibliografię trzeba zweryfikować przed zajęciami. Przykład: „sobór w Jamni” jest w danych przedstawiony jako hipoteza dziś w większości odrzucona.

## Stan weryfikacji

- Walidacja danych przechodzi (`node scripts/validate-data.mjs`).
- Logikę osi i panelu szczegółów sprawdzono w symulowanym DOM: renderują się wszystkie wpisy, nakładające się wpisy trafiają do osobnych podwierszy, podświetlanie wątków działa.
- **Nie sprawdzono w prawdziwej przeglądarce:** wyglądu, mapy, przycisku „Powiększ”.

## Uruchomienie

Przez serwer HTTP, np. rozszerzenie Live Server w VS Code, `python -m http.server 8000` albo `npx serve`. Otwarcie `index.html` z dysku (`file://`) blokuje wczytywanie `data/*.json`.

## Znane ograniczenia

- Generator edytuje tylko wydarzenia; regiony, wątki i źródła uzupełnia się ręcznie w JSON.
- `map.areaGeoJson` (obrysy terytoriów) jest w modelu, ale nieużyty.
- W `LICENSE` jest placeholder przy prawach autorskich („Autorzy projektu”).
- Brak wyszukiwarki i filtra po wątkach lub regionach.
- Czcionki i Leaflet z CDN (brak pracy offline).

## Licencje

Kod: MIT (`LICENSE`). Treść w `data/` można objąć osobną licencją (np. CC BY lub CC BY-SA); należy to ustalić w grupie i opisać w README. Opisy mają być parafrazami własnymi słowami, nie cytatami.

## Materiały poza repozytorium

Wykaz 82 narracji Księgi Rodzaju (cztery cykle, motywy, dublety i paralele bliskowschodnie, propozycja siedmiu spotkań po 45 minut) wraz z sekcją o ekonomii zbawienia jest osobnym dokumentem w Claude, nie częścią tego repozytorium. Zawarte w nim zakresy wersetów, odesłania biblijne, numery KKK i literatura pochodzą z pamięci modelu i wymagają sprawdzenia w druku.

## Pomysły na dalszy rozwój

1. Widok księgi: narracje Księgi Rodzaju jako dane aplikacji (numeracja 1–82, cykle, wątki zbawcze).
2. Edytory dla `regions.json`, `threads.json`, `sources.json`.
3. Obrysy terytoriów na mapie.
4. Wyszukiwarka i filtry.
5. Lokalna kopia Leaflet i czcionek (praca offline).
6. Weryfikacja przeglądarkowa i poprawki wyglądu.
