# CLAUDE.md: Synopsa, atlas historii biblijnej

Zbiera decyzje, preferencje autora i pułapki z dotychczasowej pracy (od 15.11.2026). Dokumentacja dla ludzi to [README.md](README.md) (także instrukcja dla współpracowników) i [data/SCHEMA.md](data/SCHEMA.md). Tutaj jest to, czego z nich nie widać. Plik jest w publicznym repozytorium, więc nie wpisywać do niego danych osobistych ani lokalnych ścieżek.

## Projekt w skrócie

- **Co to jest:** statyczny atlas, czyli oś czasu (Gantt) + mapa Leaflet + panel opisu. Bez backendu, bez builda, cała treść w JSON w `data/`. Publikacja: GitHub Pages z github.com/kamykBB/synopsa (gałąź `main`, katalog główny). Wszystkie ścieżki względne.
- **Po co:** narzędzie do wykładów i analizy Biblii „kawałek po kawałku”: narracja po narracji, z tłem historii starożytnej i historią powstawania tekstu, z perspektywy nauczania katolickiego. Użytkownik prowadzi wykłady, przechodząc po narracjach (np. Rdz 1–11, „cykl protohistoryczny”).
- **Zakres:** tylko Stary Testament (46 ksiąg kanonu katolickiego), oś −3500…0. Nowy Testament usunięty celowo. To, co po roku 0 (np. dalsze dzieje kanonu), opisujemy tylko w tekście (rekord `canon-later`).
- **Język:** wszystko po polsku: interfejs, dane, odpowiedzi, opisy commitów.
- **Wykłady:** tezy serii „Ekonomia zbawienia”, plan wykładu o literaturze starożytnego Bliskiego Wschodu i ich powiązania z rekordami atlasu są w [docs/wyklady.md](docs/wyklady.md). Przy pisaniu `ancientContext`, `teaching` i opisów archeologii trzymać się ustaleń z tego pliku.

## Środowisko i weryfikacja

- U autora: Windows, PowerShell 5.1, **bez Node i Pythona**. `scripts/validate-data.mjs` działa tylko w CI (GitHub Actions, Node 20).
- Kontrola danych lokalnie: `powershell -File scripts\audit.ps1`. Stan na 9.12.2026: 501 rekordów, 13 plików, 56 wierszy, 0 błędów.
- Serwer: `powershell -File scripts\serve.ps1`, potem http://localhost:8123/ (atlas) i `/editor.html` (edytor). `fetch()` nie działa z `file://`.
- Sprawdzanie wyglądu: zrzuty z headless Edge. Kliknięć, przeciągania, dotyku i okna wyboru folderu nie da się tam wiarygodnie sprawdzić. W raporcie mówić wprost, co zostało sprawdzone, a czego nie.
- Testy edytora w przeglądarce: `editor/selftest.html` (serializer, 43 kontrole) i `editor/uitest.html` (interfejs, 40 kontroli).
- Biblioteki z CDN (unpkg, z SRI): Leaflet 1.9.4, MapLibre GL 4.7.1, maplibre-gl-leaflet 0.0.22.

### Pułapki, które już się zdarzyły

- **Aliasy PowerShella:** nie nazywać funkcji pomocniczych krótkimi nazwami. Funkcja `Rd` wywołała alias `rd` = `Remove-Item` i wyzerowała 4 pliki. Używać nazw w stylu `Verb-Noun`.
- **Kodowanie w PS 5.1:** czytać z `-Encoding UTF8`, zapisywać UTF-8 bez BOM (`[IO.File]::WriteAllText(path, text, (New-Object Text.UTF8Encoding $false))`). Podwójne kodowanie dało w danych „JÄ™zyk” i „StaroĹĽytny”. Skrypty `.ps1` pisać w ASCII (bez polskich znaków), tak jak `audit.ps1`.
- **Cudzysłowy typograficzne** („ ” ’) w poleceniach PowerShella psują składnię. Teksty z nimi zmieniać narzędziami Edit/Write.
- **Kopia przed masowymi zmianami danych:** zawsze zrobić ją najpierw, do scratchpada.
- **Wikipedia API ogranicza tempo (429):** linki sprawdzać partiami i powoli.
- **Techniczne id w tekście:** nie wpisywać identyfikatorów (`ev-king-list`, `emp-akkad`) do opisów, tylko do pól relacji. Raz trafiło ich do tekstów 18.

## Architektura

- **Przepływ:** zdarzenie UI → `store.set()` → `computeView()` (`js/filters.js`, czyste funkcje) → `update(state, view)` w każdym module. Zasady filtrowania zmienia się tylko w `filters.js`.
- **Model danych:** `js/data-loader.js` łączy wszystkie pliki w jeden model i buduje relacje dwustronne, więc powiązanie wystarczy zapisać w jednym rekordzie. Warstwa rekordu (`politics`, `archaeology`, `canon`…) wynika z pliku, a wiersz osi z pola `category`.
- **Wiersze osi są obiektami:** mają `id`, `description` i `relatedLocations` w `timeline.json`. Klikalna etykieta otwiera opis, działa też `#id`.
- **Rekord z geometrią:** rekord osi z polem `geometry` jest jednocześnie obiektem mapy (jeden opis, jedne powiązania). `locations.json` służy tylko miejscom, które nie są niczym innym. Trasy są wyjątkiem: to osobne obiekty (patrz „Mapa”).
- **Układ osi** liczony jest dla całego zakresu przy bieżącej skali, więc przesuwanie w bok nie zmienia wysokości wierszy.
- **Pozostałe moduły:** `js/mentions.js` (automatyczne linki w tekście opisu: rdzenie wyrazów, `aliases`, `noLink`), `js/splitters.js` (granice paneli).
- **Edytor (`editor/`):** `schema.js` (pola), `validate.js`, `serialize.js` (format plików), `fsstore.js` (zapis przez File System Access API), `geomap.js`. `validate-data.mjs` importuje `editor/serialize.js`.

## Model treści: ustalenia

### Historia (grupa `political`): 5 wierszy

Egipt · Lewant i Anatolia · Mezopotamia i Persja · Grecja i hellenizm · Rzym.

- Tylko kraje i narody. Kultury i języki nie mają osobnych wierszy ani rekordów, ich treść jest w polach `culture` i `language` rekordów państw.
- **Ciągłość dziejów bez luk** (np. Egipt od −3100 do 0): okresy, dynastie, władcy.
- Podbój poza własnymi granicami to dodatkowy rekord w wierszu zdobywanego kraju (np. Kambyzes w Egipcie).
- Pole `region` rozróżnia narody w wierszu (Filistyni, Asyria, Persja…) jako kolorowy pasek. Kolory są w `REGION_COLORS` w `js/labels.js`.
- Archeologia (`archaeology.json`) leży w tych samych wierszach.
- Królestwa Izraela i Judy są w wierszu księgi 1 Krl, nie w „Historii”.
- **Priorytet:** wydarzenia i postacie, które wpłynęły na historię biblijną lub powstawanie Biblii. To, co nie ma związku z Biblią, usuwamy (usunięto np. Narmera, Cheopsa, Cezara, Akcjum).
- Każdy opis historyczny ma kilka zdań oraz `biblicalSignificance` z księgą i fragmentem (np. „Wj 21,23–25”).

### Historia biblijna: każda księga to osobny wiersz

- 46 wierszy `bk-<skrót>` w 4 grupach (Pięcioksiąg, historyczne, mądrościowe, prorockie). Wcześniejsze podejście według okresów („The Great Adventure”) zostało porzucone.
- W wierszu leży pasek księgi (`canon-books.json`) i jej narracje (`data/narratives/<skrót>.json`, zarejestrowane w `timeline.json → narrativeFiles`).
- **Opracowana jest tylko Księga Rodzaju** (22 narracje). Rdz 1–11 ma typologię z notatek wykładowych użytkownika. Pozostałe księgi uzupełniamy po kolei, wzorem Rdz.
- Pola narracji: `passage`, `description` (streszczenie), `ancientContext`, `compositionNote`, `fulfillment {economy, christ, church, eschaton, nt}`, `teaching[]`, `typology[{type, antitype, nt}]`.
- **Usunięte na życzenie i nieprzywracane bez prośby:** `block`, `keyQuote`, `takeaway` („Do zapamiętania”), tryb sceniczny „Aa”, przycisk wydruku.

### Panel opisu narracji: ustalona kolejność

1. Tytuł, fragment, data
2. „Pokaż na mapie” (nad strzałkami)
3. „‹ Poprzednia / Następna ›” z licznikiem (także PageUp/PageDown, np. z pilota do prezentacji)
4. Streszczenie
5. Powiązania z historią starożytną
6. Powstawanie tekstu (dla użytkownika ważne, nie ukrywać)
7. Zapowiedź i wypełnienie w Nowym Testamencie
8. Typ → wypełnienie
9. Nauczanie Kościoła
10. Linki, powiązania, odniesienia

Pod strzałkami nie powtarzamy nazwy narracji ani cytatu.

### Powstawanie Biblii: 5 wierszy

Pięcioksiąg, Księgi historyczne, Księgi mądrościowe i Księgi prorockie (`data/formation/<wiersz>.json`) oraz „Kanon, kodeksy i przekłady” (`canon.json`). Księgi mają paski `comp-<skrót>` z etapami `stages` (oral / written / redaction) i polami `tradition`, `dating`, `languageGenre`, `structure`, `sourcesNote`, `witnesses`, `canonicity`, `debates`. W pełni opisane są Pięcioksiąg (razem z J, E, D, P i redakcją) oraz wiersz kanonu, a pozostałe trzy wiersze czekają na uzupełnienie.

### Mapa

- **Podkład:** wektorowy OpenFreeMap „Liberty”, z podpisami podmienionymi na `name:pl` → `name:latin` → `name_en` → `name`. Zapasowy jest rastrowy OSM. Użytkownik chce pełnej mapy współczesnej. Odrzucił relief Esri bez napisów, a CARTO wymaga klucza.
- **Obszary:** schematyczne, w delikatnych kolorach zbliżonych do osi (`color` / `areaColor`), mniejsze rysowane na wierzchu. Kliknięcie w miejsce, gdzie nakłada się kilka obiektów, pokazuje listę „Obiekty w tym miejscu”.
- **Trasy** (wędrówki, deportacje, wyprawy) to osobne, klikalne obiekty ze strzałką kierunku, na wspólnej warstwie z tolerancją trafienia 10 px. Dymek pokazuje tylko nazwę, opis otwiera się po kliknięciu.
- **Deportacje mają osobne rekordy:**
  - asyryjskie: 734–732, 722/720 i 701;
  - babilońskie: 597, 587/586 i 582;
  - ucieczka do Egiptu;
  - powroty w 538 i 458.
- **Wieża Babel** to Etemenanki w Babilonie, a nie zigurat w Ur.

## Ustalenia UX (nie zmieniać bez prośby)

- **Układ:** bez górnej belki, strona zaczyna się od menu i mapy. Góra: panel sterowania | mapa. Dół: oś czasu | **stały** panel opisu po prawej. Panel nie jest nakładką, więc oś nie zmienia szerokości po kliknięciu.
- **Granice paneli:** podczas przeciągania rusza się tylko linia-podgląd, a układ zmienia się raz, po puszczeniu przycisku. Zmiana na żywo dawała „pełzanie”. Oś ma `flex: 1 1 0; width: 0; scrollbar-gutter: stable`. Dwuklik przywraca ustawienie domyślne.
- **× / Esc** zdejmuje zaznaczenie (przywraca wygaszone elementy). **„←” Wstecz** cofa do 50 kroków i przywraca też warstwy i okno czasu. Strzałki narracji nie zapisują się w historii Wstecz.
- **Zaznaczenie na osi:** tylko cienkie (1 px) pionowe kreski początku i końca zaznaczonego elementu w wierszu dat. Bez dodatkowego paska „Zaznaczone” i bez półprzezroczystych pasów (użytkownik je odrzucił).
- **Wybór księgi** w zakładce „Księgi” tylko zaznacza księgę i ustawia warstwy, bez osobnego „trybu księgi”. Zakres to jeden krok:
  - księga i jej `comp-*`,
  - ich bezpośrednie powiązania,
  - narracje z wiersza księgi, razem z ich miejscami.

  Brakujące tło dopisujemy jako `relatedEvents` księgi zamiast poszerzać regułę (wcześniej wchodzili np. Filistyni do Rdz).
- **Pasek czasu w jednym wierszu:** suwak −3500…0 i jedna lista rozwijana gotowych zakresów. Historia: Brąz, Żelazo, Egipt, Asyria, Babilon, Persja, Hellenizm, Rzym. Biblia: Świat, Patriarchowie, Wyjście, Podbój, Królowie, Niewola, Machabeusze. Krótkie nazwy, zakresy mogą się nakładać (`timeline.json → presets`).
- **Przesuwanie osi w bok:** pasek przewijania pod osią, Shift + kółko albo gest palcem. Nie zmienia wysokości zawartości.
- **Rozmiar tekstu:** A− / A+ w zakresie 85–160% (zapisany w `localStorage`, do testów `?fs=1.4`).
- **Klikalne:** etykiety wierszy, nazwy obok wąskich pasków (otwierają ten sam opis co pasek) i wzmianki w tekście.
- **Menu „Warstwy”:** grupy domyślnie zwinięte. Stan zwinięcia menu jest niezależny od osi.
- **Telefon (≤ 900 px):**
  - mapa ma 170–240 px wysokości;
  - kolumna etykiet ma ok. 84 px (`--label-w`);
  - nagłówek opisu nie jest przyklejony;
  - panel opisu wysuwa się nad osią;
  - nie ma uchwytów podziału.
- **Linki:** `#id`, `?from=-700&to=-330&q=babilon`, `?tab=books`, `?fs=`.

## Zasady merytoryczne

- **Perspektywa** nauczania katolickiego: KKK, Ojcowie Kościoła, liturgia, Dei Verbum. Kanon katolicki, 46 ksiąg ST.
- **Źródło treści:** teksty pisane przez Claude pochodzą z jego wiedzy, nie z podręczników, i zawsze trzeba to powiedzieć. Niepewne odwołania (numery KKK, daty synodów, cytaty Ojców) oznaczać `[do weryfikacji]`, co w atlasie daje żółty znaczek.
- **Datowania sporne:** oznaczać polem `confidence` (`established` / `probable` / `approximate` / `disputed`).
- **Artykuły z synopsa.pl** (pole `articles`): odróżniać tezy autora od ustaleń, np. „autor proponuje”, „hipoteza autora”.
- **Linki `wiki`:** pełne adresy, sprawdzone (strona istnieje i nie jest ujednoznacznieniem).
- **Auto-linki:** służą do nich nazwy rekordów. Pospolita nazwa, która linkuje się błędnie, dostaje `noLink: true`, a krótkie formy nazwy idą do `aliases`.

## Format plików danych

- Wszystkie pliki `data/` mają jednolity format serializera (`editor/serialize.js`): jedno pole w linii, stała kolejność pól, LF, UTF-8 bez BOM. Dzięki temu zmiana jednego pola to jedna linia w diffie i merge'e są czyste.
- Nie formatować JSON-ów innym narzędziem. Przy zmianach tekstowych zachować układ albo zapisać plik przez edytor. CI ostrzega o odstępstwach.
- Puste tablice relacji pomijamy. Wyjątek: `nar-rdz-03` i `nar-rdz-04` mają puste `relatedLocations` jako sygnał, że trzeba dopisać miejsca.
- `id` są unikalne w całym projekcie. Prefiksy: `emp-`, `arch-`, `ev-`, `bib-`, `loc-`, `area-`, `route-`, `canon-`, `comp-`, `nar-`, `src-`. Lata p.n.e. zapisujemy jako liczby ujemne.

## Współpraca i git

- **Praca znajomych:** edytują dane w `editor.html` na własnych gałęziach, potem PR i merge. Instrukcja jest w README („Jak uzupełniać dane”; dawny `CONTRIBUTING.md` został do niego scalony), a walidację w CI robi `.github/workflows/validate-explorer.yml`.
- **Commity:** commit i push tylko na prośbę, bez force-pusha (rozbieżną historię zdalną scalano merge'em). Opisy commitów po polsku, z dopiskiem `Co-Authored-By`.
- **`.gitignore`** wyklucza notatki i pliki robocze agentów (`.claude/`, `CLAUDE.local.md`, `AGENTS.md`, `plans/`, `scratchpad/`…) oraz kopie robocze. Wyjątkiem jest ten plik: `CLAUDE.md` jest w repozytorium. Prywatne notatki należą do `CLAUDE.local.md`.
- **Repo jest publiczne:** do plików projektu nie dodawać danych osobistych ani lokalnych ścieżek. `LICENSE` zawiera imię i nazwisko autora, co użytkownik ma jeszcze potwierdzić.

## Otwarte sprawy (stan 9.12.2026)

- **Treść:**
  - narracje pozostałych 45 ksiąg;
  - pełne opisy powstawania ksiąg historycznych, mądrościowych i prorockich;
  - sprawdzenie w źródłach odwołań oznaczonych `[do weryfikacji]`.
- **Audyt (`audit.ps1`):**
  - 56 grup rekordów ze wspólnym linkiem `wiki` do przejrzenia, np. `emp-persia`/`emp-levant-persian`, `emp-ptolemaic`/`emp-egypt-ptolemaic`, `emp-seleucid`/`emp-persia-seleucid`, `emp-ebla`/`loc-ebla` (te dwa mają też tę samą nazwę);
  - 82 rekordy bez `wiki`;
  - 5 opisów krótszych niż 40 znaków;
  - izolowany rekord `loc-st-catherine`.
- **Do decyzji użytkownika:**
  - przeniesienie `book-dtr` z `biblical-books.json` do `formation/historical.json` (propozycja niezatwierdzona);
  - powiązanie narracji Rdz 20–21 z `emp-philistines`, które jest anachronizmem.
- **Niesprawdzone:**
  - pełna kontrola linków Wikipedii po ostatnich zmianach (przerwana przez 429);
  - zapis edytora do folderu (Edge/Chrome);
  - merge dwóch kopii w gicie;
  - gesty dotykowe na telefonie;
  - pierwszy przebieg CI i GitHub Pages.
- **Pomysły odłożone:** dokładne granice z GeoJSON (AWMC), wirtualizacja wierszy osi, tryb ciemny.
