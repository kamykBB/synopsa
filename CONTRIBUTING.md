# Jak uzupełniać dane (dla współpracowników)

Treść atlasu to pliki JSON w katalogu `data/`. Nie musisz ich edytować ręcznie: służy do tego **edytor danych** (`editor.html`).

## 1. Przygotowanie (raz)
1. Sklonuj repozytorium (`git clone …`) i utwórz własną gałąź, np. `git checkout -b moje-zmiany` (dobrze, żeby każdy pracował nad innym zakresem, np. innymi księgami).
2. Uruchom lokalny serwer: `powershell -File scripts\serve.ps1` (albo rozszerzenie „Live Server” w VS Code). Strona musi być otwarta przez `http://localhost…`, nie przez dwuklik na plik.
3. Otwórz w **Edge lub Chrome** adres `http://localhost:8123/editor.html` i kliknij „Otwórz folder projektu”, wskazując folder ze sklonowanym repozytorium. (Firefox i Safari nie pozwalają zapisywać do folderu: edytor działa tam w trybie, w którym „Zapisz” pobiera plik JSON do wgrania do `data/`.)

## 2. Edycja
1. Z listy **Typ wpisu** wybierz rodzaj treści (np. „Narracje biblijne”, „Powstawanie ksiąg”, „Miejsca na mapie”).
2. Wybierz wpis z listy po lewej i popraw pola. Pola z gwiazdką są wymagane; błędy i uwagi pokazują się u góry formularza. Tekst z niepewnym odwołaniem oznacz `[do weryfikacji]`.
3. **Zapisz** (Ctrl+S) zapisuje wpis w pliku w `data/`. Zmiana jednego pola zmienia w pliku jedną linię.
4. **Nowy** dodaje wpis, **Klonuj** robi kopię otwartego wpisu do zmodyfikowania, **Usuń** kasuje wpis razem z odwołaniami do niego.
5. Miejsca, obszary i trasy rysuje się na mapie po prawej stronie (klik dodaje punkt, przeciągnięcie przesuwa, prawy klik usuwa wierzchołek).
6. „Narzędzia → Sprawdź wszystkie dane” pokazuje błędy w całym projekcie.

W opisach nazwy miejsc, państw i wydarzeń, które mają własne wpisy, stają się w atlasie klikalne automatycznie. Jeśli pospolita nazwa linkuje się błędnie, zaznacz w jej wpisie „Nie linkuj w tekstach”; dodatkowe nazwy dopisz w „Aliasach”.

## 3. Wysłanie zmian
```
git status                  # powinny być zmienione tylko pliki w data/
git add data
git commit -m "Uzupełnione opisy narracji Wj 1–10"
git push -u origin moje-zmiany
```
Potem otwórz Pull Request na GitHubie. Skrypt walidacji (`node scripts/validate-data.mjs`, uruchamiany też automatycznie na GitHubie) sprawdza spójność danych.

## 4. Merge i konflikty
Pliki są zapisywane jednolicie (jedno pole w linii, stała kolejność pól), więc dwie osoby poprawiające różne pola, a nawet różne rekordy w tym samym pliku, scalają się bez konfliktu. Konflikt pojawi się tylko przy edycji tego samego pola albo dopisywaniu nowych rekordów w tym samym miejscu pliku (na końcu); wtedy zostaw obie wersje i usuń znaczniki `<<<<<<<`. Po scaleniu uruchom „Sprawdź wszystkie dane” w edytorze.

Nie zmieniaj ręcznie układu plików JSON (np. w innym edytorze tekstu z automatycznym formatowaniem): edytor zapisuje je w jednolitym formacie, a CI ostrzeże o różnicach.

## Opis modelu danych
[data/SCHEMA.md](data/SCHEMA.md) opisuje pliki i pola. Kontrolę danych bez Node daje `powershell -File scripts\audit.ps1`.
