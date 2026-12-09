# Podsumowanie projektu: Synopsa i „Ekonomia zbawienia”

## Cel

Wykłady o Piśmie Świętym (kanon katolicki, Stary i Nowy Testament) wraz ze stroną internetową, która porządkuje wiedzę i służy do nauczania. Spotkania trwają po 45 minut; obecnie omawiana jest Księga Rodzaju w kilku odcinkach.

## Dwa produkty

### 1. Prezentacja PPTX (`Ekonomia_zbawienia_Prezentacja_v4.pptx`, 82 slajdy)

- Slajdy 1–47 bez zmian. Usunięto dawny slajd 48 („Autor w czasie”).
- **Sekcja 8 „Klucze do lektury” (slajdy 48–78)**: dlaczego łatwo błędnie czytać starożytne teksty.
  - Świat tekstów: okulary nowoczesnego czytelnika, kosmos zamiast natury, walka z chaosem, czas jako cykl, król–bóg–kosmos, rytuał.
  - Słowo i obraz: słowo i imię, język obrazowy, paralelizm.
  - Gatunki: mapa gatunków, roczniki królewskie, mądrość i prawo, epos.
  - Prawda opowieści: prawda intencji i faktu, opowieść w służbie prawdy, etiologia, hiperbola.
  - Liczby: znaczenia liczb, gematria i struktura, wieki patriarchów, genealogie.
  - Autor i historia: autor zbiorowy, pseudepigrafia, kompilacja i dublety, wspólnota, historia jako teologia.
  - Dwa slajdy cytatowe (Mit i fakt; Zasada lektury) i zamknięcie „Pięć pytań do każdego tekstu”.
  - Każdy slajd ma obszerne notatki prelegenta.
- **Sekcja 9 (slajdy 79–82)**: podsumowanie zaktualizowane do treści prezentacji.
- Znany drobiazg: notatki slajdów 1–47 wciąż wspominają „część 8” i „pedagogię Bożą” (celowo nie zmieniano wcześniejszych slajdów).

### 2. Atlas Synopsa (kamykbb.github.io/synopsa, repozytorium `kamykbb/synopsa`)

- Statyczna aplikacja; dane w `data/`, narracje w `data/narratives/rdz.json`.
- Teksty edytowane ręcznie w `editor.html`; propozycje zmian podawane jako gotowe bloki pole po polu.
- Walidacja danych lokalnie: `powershell -File scripts\audit.ps1`; `scripts/validate-data.mjs` działa w CI (GitHub Actions).

| Wpis | Zakres | Zmiany |
|---|---|---|
| `nar-rdz-04` Kain i Abel | Rdz 4,1–16 | Nowy opis i pole „ekonomia zbawienia” (pycha Rdz 3,5, zazdrość); propozycje dla wątku ofiary, rozłożone na pola historii starożytnej, powstania tekstu, ekonomii zbawienia i Jezusa |
| `nar-rdz-05` Od Adama do Noego | Rdz 4,17–5,32 | 9 zmian: Lamek (77× a Mt 18,21–22), symbolika długowieczności, obraz Boży (Rdz 1,27; 5,1), rodowód a biologia, nowe odwołania |
| `nar-rdz-06` Potop i przymierze z Noem | Rdz 6,1–9,17 (rozszerzony zakres) | 7 zmian: upadek moralny, pycha jako przyczyna zagłady, motyw mitologiczny „synów Bożych”, Atrahasis, żal Boga |

## Do sprawdzenia przed usunięciem oznaczeń „do weryfikacji”

- KKK 360 i 404–405 oraz Humani generis 37 (wpis 05).
- Brzmienie Mt 18,22: „siedemdziesiąt siedem razy” czy „siedemdziesiąt razy siedem” (zależnie od tłumaczenia).
- Interpretacja „synów Bożych” (Rdz 6,1–4) w wpisie 06: egzegeci są podzieleni.
- Prawa autorskie, jeśli wklejane teksty pochodzą z drukowanego komentarza lub słownika.

## Dalsze kroki

- Wpisy `nar-rdz-07` (Tablica ludów) i `nar-rdz-08` (Wieża Babel).
- Po wprowadzeniu zmian: `powershell -File scripts\audit.ps1`.
- Ewentualne ujednolicenie notatek slajdów 1–47 z nową sekcją 8.
