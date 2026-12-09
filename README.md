# Synopsa - atlas historii biblijnej

Statyczny, interaktywny atlas starożytnego Bliskiego Wschodu. Na jednej osi czasu, zsynchronizowanej z mapą, zestawia **historię polityczną i archeologię**, **historię biblijną** (księga po księdze, narracja po narracji) i **powstawanie Biblii**. Służy do omawiania Biblii fragment po fragmencie, z tłem historycznym i z perspektywy nauczania katolickiego.

Nie ma backendu, bazy danych ani kroku budowania. Cała treść to pliki JSON w `data/`.

> **Uwaga o treści.** Dane (ok. 500 rekordów) są w trakcie opracowania. Daty są orientacyjne, a wiele z nich jest spornych w badaniach (patriarchowie, wyjście z Egiptu, warstwy J/E/D/P). Takie daty oznacza pole `confidence`. Odwołania niesprawdzone jeszcze w źródle (np. numery KKK) mają oznaczenie `[do weryfikacji]`. Zasięgi państw na mapie są schematyczne. Przed cytowaniem sprawdźcie dane w literaturze.

## Zakres i układ treści

- **Zakres:** Stary Testament (46 ksiąg kanonu katolickiego) i czas do początku naszej ery (oś 3500 p.n.e. – 0). Późniejsze dzieje, np. kanonu, są opisane tylko w tekście.
- **Historia: pięć wierszy.** Egipt · Lewant i Anatolia · Mezopotamia i Persja · Grecja i hellenizm · Rzym.
  - **Zawartość wiersza:** państwa, okresy, dynastie, władcy, podboje oraz archeologia (stele, inskrypcje, manuskrypty, stanowiska). Ciągłość dziejów w obrębie wiersza (bez luk) zapewniają rekordy okresów i dynastii.
  - **Podboje:** podbój poza granicami państwa ma dodatkowy rekord w wierszu zdobywanego kraju (np. Kambyzes w Egipcie).
  - **Narody w wierszu:** pole `region` (np. „Filistyni”, „Asyria”, „Persja”) rozróżnia państwa i narody w jednym wierszu. Pokazuje się w opisie i jako kolorowy pasek z lewej strony elementu (`REGION_COLORS` w `js/labels.js`).
  - **Kultury i języki** nie mają osobnych rekordów. Ich opisy są w rekordach państw (pola `culture`, `language`).
  - **Dobór treści:** liczą się przede wszystkim wydarzenia i postacie, które wpłynęły na historię biblijną albo na powstawanie tekstu. Pole `biblicalSignificance` podaje księgę i fragment.
- **Historia biblijna: wiersz na każdą księgę.** Każda z 46 ksiąg (`data/canon-books.json`) ma wiersz `bk-<skrót>` w jednej z grup: Pięcioksiąg, Księgi historyczne, Księgi mądrościowe, Księgi prorockie.
  - **Zawartość wiersza:** pasek całej księgi i jej **narracje** (`type: narrative`) z plików `data/narratives/<skrót>.json`, zarejestrowanych w `timeline.json → narrativeFiles`.
  - **Opis narracji** składa się z sekcji: streszczenie, powiązania z historią starożytną, powstawanie tekstu, zapowiedź i wypełnienie w Nowym Testamencie (ekonomia zbawienia, Chrystus, Kościół, czasy ostateczne, teksty NT), typ → wypełnienie oraz nauczanie Kościoła (KKK, Ojcowie, liturgia).
  - **Stan prac:** w pełni opracowana jest Księga Rodzaju. Pozostałe księgi mają na razie pasek księgi i pojedyncze wydarzenia.
  - Królestwa Izraela i Judy leżą w wierszu 1 Krl.
- **Powstawanie Biblii: pięć wierszy** (`data/formation/<wiersz>.json`, rejestr w `timeline.json → formationFiles`): Pięcioksiąg, Księgi historyczne, Księgi mądrościowe, Księgi prorockie oraz „Kanon, kodeksy i przekłady”.
  - **Pasek księgi:** każda księga ma pasek `comp-<skrót>` z etapami (`stages`: tradycja ustna, spisanie, redakcja) i opisem: tradycja i autorstwo, datowanie, język i gatunek, budowa, źródła, rękopisy, kanoniczność, sporne kwestie.
  - **Wiersz Pięcioksięgu** zawiera też tradycje i źródła J, E, D, P oraz redakcję.
  - **Wiersz kanonu:** Septuaginta, targumy, Pięcioksiąg samarytański, Qumran, księgi deuterokanoniczne, a w rekordzie `canon-later` dzieje kanonu po roku 0.
  - **Stan prac:** w pełni opisane są Pięcioksiąg i kanon.

## Interakcje

- **Klik w element osi czasu** (pasek, jego nazwę albo nazwę wiersza w pierwszej kolumnie) otwiera opis w panelu po prawej. Powiązane elementy pozostają wyraźne, reszta jest wygaszona, a mapa przybliża powiązane miejsca, obszary i trasy. Klik w obiekt na mapie działa tak samo od strony miejsca. Gdy w jednym punkcie nakłada się kilka obiektów, pojawia się lista do wyboru.
- **Panel opisu:**
  - `×` lub `Esc` zdejmuje zaznaczenie.
  - `←` (także `Alt+←`) wraca do poprzedniego opisu razem z ówczesnymi warstwami i oknem czasu.
  - Narracje mają przyciski „‹ Poprzednia / Następna ›” (także `PageUp` / `PageDown`, np. z pilota do prezentacji). Ustawiają oś i mapę na narrację wraz z jej tłem.
  - Nazwy miejsc, państw i wydarzeń, które mają własne wpisy, są w tekście opisu klikalne.
- **Pionowe kreski** w wierszu dat pokazują zakres zaznaczonego elementu także po przewinięciu osi do innych wierszy.
- **Księgi:** zakładka „Księgi” w lewym górnym panelu pokazuje siatkę skrótów 46 ksiąg (z szukajką). Wybór księgi zaznacza ją i włącza w „Warstwach” tylko te wiersze, w których leżą jej elementy: tło historyczne, narracje i powstawanie. Przycisk „Włącz wszystko” przywraca wszystkie warstwy.
- **Panel warstw:** włączanie i wyłączanie grup oraz pojedynczych wierszy. Grupy są domyślnie zwinięte. Wyszukiwarka ignoruje wielkość liter i polskie znaki.
- **Pasek czasu:**
  - Suwak 3500 p.n.e. – 0 przycina oś i filtruje mapę.
  - Obok jest lista gotowych zakresów: historycznych (Brąz, Żelazo, Egipt, Asyria…) i biblijnych (Świat, Patriarchowie, Wyjście…). Zakresy edytuje się w `timeline.json → presets`.
  - Oś przesuwa się w bok paskiem przewijania pod osią, Shiftem z kółkiem myszy albo gestem palcem.
- **Rozmiar tekstu:** przyciski A− / A+ (85–160%, klik w wartość ustawia 100%). Ustawienie zapamiętuje się w przeglądarce.
- **Układ:** granice między menu, mapą, osią i panelem opisu można przeciągać, a dwuklik przywraca ustawienie domyślne. Na telefonie (do 900 px) układ jest pionowy.
- **Mapa:** zoom, przesuwanie, pełny ekran (⤢), polskie nazwy (OpenFreeMap; zapasowo OpenStreetMap).
- **Klawisze:** `/` przechodzi do wyszukiwarki, `Esc` zamyka panel lub pełny ekran.
- **Linki:**
  - `…/#bib-exile` otwiera konkretny element;
  - `?from=-700&to=-330&q=babilon` ustawia zakres i wyszukiwanie;
  - `?tab=books` otwiera zakładkę „Księgi”;
  - `?fs=1.4` ustawia rozmiar tekstu.

## Uruchomienie lokalnie

`fetch()` nie działa z `file://`, więc potrzebny jest serwer HTTP:

- **Windows bez instalowania czegokolwiek:** `powershell -File scripts\serve.ps1`, potem http://localhost:8123/ (atlas) i http://localhost:8123/editor.html (edytor).
- **VS Code:** rozszerzenie *Live Server*, prawy klik na `index.html` → *Open with Live Server*.
- **Node:** `npx serve .`. **Python:** `python -m http.server 8000`.

## Publikacja na GitHub Pages

*Settings → Pages → Build and deployment → Source: Deploy from a branch*, gałąź `main`, folder `/ (root)`. Aplikacja będzie pod `https://<użytkownik>.github.io/<repo>/`. Wszystkie ścieżki są względne, więc działa z dowolnego podkatalogu.

## Jak uzupełniać dane (dla współpracowników)

Treści nie trzeba edytować ręcznie w JSON-ach. Służy do tego **edytor danych** (`editor.html`).

### 1. Przygotowanie (raz)

1. Sklonuj repozytorium (`git clone …`) i utwórz własną gałąź, np. `git checkout -b moje-zmiany`. Dobrze, żeby każdy pracował nad innym zakresem, np. innymi księgami.
2. Uruchom lokalny serwer (patrz „Uruchomienie lokalnie”). Strona musi być otwarta przez `http://localhost…`, nie przez dwuklik na plik.
3. Otwórz w **Edge lub Chrome** adres `http://localhost:8123/editor.html` i kliknij „Otwórz folder projektu”, wskazując folder ze sklonowanym repozytorium. Firefox i Safari nie pozwalają zapisywać do folderu. Edytor działa tam w trybie, w którym „Zapisz” pobiera plik JSON do wgrania do `data/`.

### 2. Edycja

1. Z listy **Typ wpisu** wybierz rodzaj treści (np. „Narracje biblijne”, „Powstawanie ksiąg”, „Miejsca na mapie”).
2. Wybierz wpis z listy po lewej i popraw pola. Pola z gwiazdką są wymagane. Błędy i uwagi pokazują się u góry formularza. Tekst z niepewnym odwołaniem oznacz `[do weryfikacji]`.
3. **Zapisz** (Ctrl+S) zapisuje wpis w pliku w `data/`. Zmiana jednego pola zmienia w pliku jedną linię.
4. **Nowy** dodaje wpis, **Klonuj** robi kopię otwartego wpisu do zmodyfikowania, **Usuń** kasuje wpis razem z odwołaniami do niego.
5. Miejsca, obszary i trasy rysuje się na mapie po prawej. Klik dodaje punkt, przeciągnięcie go przesuwa, a prawy klik usuwa wierzchołek. Podgląd widać od razu.
6. „Narzędzia → Sprawdź wszystkie dane” pokazuje błędy w całym projekcie.

Nazwy miejsc, państw i wydarzeń, które mają własne wpisy, stają się w atlasie klikalne automatycznie. Jeśli pospolita nazwa linkuje się błędnie, zaznacz w jej wpisie „Nie linkuj w tekstach”. Dodatkowe formy nazwy dopisz w „Aliasach”.

**Zasady treści:**
- Opis historyczny ma mieć kilka zdań, a związek z Biblią podaje księgę i fragment (np. „Wj 21,23–25”).
- Sporne daty oznaczaj polem „Pewność datowania”.
- Odróżniaj ustalenia badaczy od hipotez.
- W tekstach opisów nie wpisuj technicznych identyfikatorów (`emp-…`, `ev-…`). Powiązania ustawia się w polach relacji.

### 3. Wysłanie zmian

```
git status                  # powinny być zmienione tylko pliki w data/
git add data
git commit -m "Uzupełnione opisy narracji Wj 1–10"
git push -u origin moje-zmiany
```

Potem otwórz Pull Request na GitHubie. Skrypt walidacji (uruchamiany automatycznie na GitHubie) sprawdza spójność danych.

### 4. Merge i konflikty

Pliki są zapisywane jednolicie (jedno pole w linii, stała kolejność pól). Dzięki temu poprawki różnych pól, a nawet różnych rekordów w tym samym pliku, scalają się bez konfliktu. Konflikt pojawi się tylko w dwóch przypadkach:
- dwie osoby zmieniły to samo pole;
- dwie osoby dopisały nowe rekordy w tym samym miejscu pliku (na końcu).

Wtedy zostaw obie wersje, usuń znaczniki `<<<<<<<` / `=======` / `>>>>>>>` i uruchom „Sprawdź wszystkie dane” w edytorze.

Nie zmieniaj układu plików JSON, np. w edytorze tekstu z automatycznym formatowaniem. Edytor zapisuje je w jednolitym formacie, a CI ostrzega o różnicach.

## Model danych

Pełny opis plików i pól: [data/SCHEMA.md](data/SCHEMA.md). Każdy rekord (poza bibliografią) ma rdzeń:

| Pole | Znaczenie |
|---|---|
| `id` | unikalny w całym projekcie, z prefiksem rodzaju: `emp-`, `arch-`, `ev-`, `bib-`, `loc-`, `area-`, `route-`, `canon-`, `comp-`, `nar-`, `src-` |
| `name` | nazwa wyświetlana; służy też do automatycznych linków w tekście |
| `type` | rodzaj obiektu (`kingdom`, `dynasty`, `event`, `person`, `battle`, `site`, `inscription`, `narrative`, `city`, `route`…); nowe wartości działają bez zmian w kodzie, etykiety są w `js/labels.js` |
| `category` | **id wiersza** osi czasu z `timeline.json` (dla miejsc: dowolny opis) |
| `startYear`, `endYear` | lata; **p.n.e. to liczby ujemne** (`-586`); wydarzenie punktowe ma `startYear == endYear` |
| `description` | opis |
| `relatedLocations`, `relatedEvents` | listy `id`; puste listy się pomija |
| `references` | `id` z `sources.json` **albo** zwykły tekst (np. `"Rdz 12–25"`) |

**Pola opcjonalne:**
- `region`, `confidence` (`established` / `probable` / `approximate` / `disputed`);
- `historicalSignificance`, `biblicalSignificance`, `culture`, `language`;
- `articles` (lista `{title, url, note}`: artykuły z synopsa.pl w sekcji „Artykuły”);
- `wiki` (pełny adres artykułu Wikipedii);
- `aliases` (dodatkowe formy nazwy do linków w tekście), `noLink: true` (nie linkuj w tekstach).

### Relacje wiele-do-wielu

Jeden rekord może wskazywać wiele miejsc, a jedno miejsce może należeć do wielu rekordów. **Relacje są dwustronne i wystarczy zapisać je w jednym miejscu.** Na przykład `"relatedLocations": ["loc-babylon", "loc-jerusalem"]` w rekordzie „Wygnanie babilońskie” wystarczy, żeby po kliknięciu Babilonu na mapie podświetliło się to wygnanie.

### Miejsca i geometria

```json
{ "id": "loc-babylon", "name": "Babilon", "type": "city", "category": "Mezopotamia",
  "geometry": { "kind": "point", "coords": [32.536, 44.421] },
  "startYear": null, "endYear": null, "description": "..." }
```

- **Rodzaje geometrii:** `geometry.kind` to `point` (punkt), `area` (wielokąt, min. 3 punkty) albo `route` (linia, min. 2 punkty). Współrzędne zapisuje się jako `[szerokość, długość]`.
- **Rekord osi z geometrią:** rekord osi czasu może mieć własne `geometry` (i `areaColor`). Jest wtedy jednocześnie obiektem na mapie, np. Edom jako królestwo i obszar albo stanowisko archeologiczne i jego miejsce.
- **Kiedy osobny wpis w `locations.json`:** tylko dla miejsc, które nie są niczym innym, oraz dla tras (wędrówki, deportacje, wyprawy).
- **Filtrowanie:** miejsca z `startYear` / `endYear` są filtrowane suwakiem czasu.

### Jak dodać…

- **Wydarzenie, narrację, miejsce:** w edytorze albo jako rekord w odpowiednim pliku. `category` musi być `id` istniejącego wiersza.
- **Narracje nowej księgi:** plik `data/narratives/<skrót>.json` i wpis skrótu w `timeline.json → narrativeFiles`.
- **Wiersz osi:** `{ "id": "…", "name": "…" }` w `rows` wybranej grupy w `timeline.json`. Nowa grupa to obiekt w `groups` (z `color`).
- **Pozycję bibliograficzną:** wpis w `sources.json`, a jej `id` w `references`.

**Kontrola danych:**
- `node scripts/validate-data.mjs` (Node, uruchamiany też w CI);
- `powershell -File scripts\audit.ps1` (bez Node, z dodatkowymi uwagami);
- „Narzędzia → Sprawdź wszystkie dane” w edytorze;
- błędy odwołań pokazuje też konsola przeglądarki jako `[dane] ...`.

## Stack

| Element | Wybór | Powód |
|---|---|---|
| Język / UI | JavaScript (moduły ES), bez frameworka | brak builda → działa w Live Server i na GitHub Pages bez konfiguracji |
| Mapa | [Leaflet](https://leafletjs.com/) 1.9 + MapLibre GL (CDN) | punkty, wielokąty, linie; wektorowy podkład z polskimi nazwami |
| Podkład mapy | OpenFreeMap (zapasowo OpenStreetMap) | bez klucza API |
| Oś czasu | własna (Gantt, DOM + CSS) | pełna kontrola nad synchronizacją z mapą i filtrami |
| Dane | JSON, jedno pole w linii | edycja w edytorze, czytelny diff i merge w gicie |

## Struktura katalogów

```
./
├─ index.html                  atlas
├─ editor.html                 edytor danych
├─ editor/                     edytor: editor.js (interfejs), schema.js (pola), validate.js (reguły),
│                              serialize.js (format plików), fsstore.js (zapis w folderze), geomap.js (mapa),
│                              selftest.html i uitest.html (testy w przeglądarce)
├─ css/explorer.css
├─ data/                       ← TREŚĆ (opis: data/SCHEMA.md)
│  ├─ timeline.json            grupy i wiersze osi, gotowe zakresy, rejestr plików narracji i powstawania
│  ├─ empires.json             historia polityczna: państwa, okresy, dynastie, władcy, bitwy
│  ├─ archaeology.json         stanowiska, odkrycia, inskrypcje, manuskrypty
│  ├─ canon-books.json         46 ksiąg kanonu
│  ├─ narratives/<skrót>.json  narracje księgi
│  ├─ formation/<wiersz>.json  powstawanie ksiąg, tradycje, źródła, kanon i przekłady
│  ├─ biblical-events.json     wydarzenia i postacie biblijne spoza narracji
│  ├─ biblical-books.json      historia deuteronomistyczna
│  ├─ locations.json           miejsca, obszary, trasy
│  └─ sources.json             bibliografia
├─ js/
│  ├─ main.js                  łączy moduły: zdarzenie → store → computeView → update(); historia „Wstecz”
│  ├─ store.js                 stan (zakres czasu, warstwy, wyszukiwanie, zaznaczenie)
│  ├─ data-loader.js           ładowanie JSON, indeksy, relacje dwustronne
│  ├─ filters.js               CAŁA logika filtrowania (czyste funkcje), zakres księgi
│  ├─ controls.js              panel warstw, zakładka „Księgi”, pasek czasu
│  ├─ timeline.js              oś czasu (Gantt)
│  ├─ map.js                   mapa i synchronizacja z zaznaczeniem
│  ├─ detail.js                panel opisu
│  ├─ mentions.js              klikalne wzmianki w tekście opisu
│  ├─ splitters.js             przeciągane granice paneli
│  ├─ labels.js                polskie etykiety typów, warstw i regionów
│  └─ utils.js
├─ scripts/
│  ├─ validate-data.mjs        walidacja danych (Node, także w CI)
│  ├─ audit.ps1                audyt danych bez Node (PowerShell)
│  └─ serve.ps1                lokalny serwer statyczny
└─ CLAUDE.md                   ustalenia projektowe i kontekst dla asystenta AI (Claude Code)
```

## Rozwój

Przepływ jest jednokierunkowy: zdarzenie interfejsu → `store.set(...)` → `computeView()` (`filters.js`) → `update()` w każdym module. Zasady filtrowania zmienia się tylko w `filters.js`. Nowy widok (np. wykres) to moduł z funkcją `update(state, view)` wywołany w `refresh()` w `main.js`. Ustalenia projektowe (układ, zasady merytoryczne, rzeczy celowo usunięte) są w [CLAUDE.md](CLAUDE.md).

## Znane ograniczenia i pomysły

- Obszary państw są schematyczne. Do dokładniejszych granic warto użyć GeoJSON (np. [AWMC](https://awmc.unc.edu/)).
- Przy tysiącach rekordów przydałaby się wirtualizacja wierszy osi czasu.
- Brak trybu ciemnego.
