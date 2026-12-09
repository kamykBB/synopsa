# Wykłady „Ekonomia zbawienia”: kontekst dla atlasu

Atlas służy przede wszystkim jako pomoc do serii wykładów „Ekonomia zbawienia”. Ten plik zbiera tezy i plan wykładów z rozmów, w których powstawały ich konspekty. Dzięki temu treść atlasu (opisy, `ancientContext`, `compositionNote`, `teaching`) jest spójna z tym, co mówi się na sali. Stan: grudzień 2026.

Tak jak w całym repozytorium: teksty pisane przez Claude pochodzą z jego wiedzy, nie z podręczników. Cytaty, numery KKK i daty przed użyciem w atlasie albo na slajdach trzeba sprawdzić w źródłach. W danych oznaczamy je `[do weryfikacji]`.

## Seria w skrócie

- **Teza całej serii:** „Zanim Bóg przemówił w Biblii słowami ludzi, ukształtował ludzki umysł i historię tak, aby człowiek był zdolny Go usłyszeć”.
- **Format:** spotkania po 45 minut. Konspekty są podstawą prezentacji.
- **Kolejność bloków:**
    1. Wprowadzenie metodologiczne: czym jest ekonomia zbawienia, nauka i wiara, Kościół wobec krytyki historycznej (Wykład 1).
    2. Ludzkość i wiara u początków cywilizacji: prehistoria, Sumer, Egipt, pierwsze religie i pisma.
    3. Literatura starożytnego Bliskiego Wschodu jako wstęp do Biblii: gatunki, konwencje, sposób myślenia.
    4. Biblia: powstanie i historia, księga po księdze. Od połowy listopada 2026 seria omawia Księgę Rodzaju (kilka spotkań).
- **Związek z atlasem:** blok 2 i 3 odpowiadają wierszom „Historia” i rekordom `archaeology.json`. Blok 4 odpowiada wierszom ksiąg (`bk-*`), narracjom (`nar-*`) i wierszom „Powstawanie Biblii” (`comp-*`).

## Wykład 1: zanim otworzymy Biblię

Wykład ustawia ramy myślenia. Tych pojęć używają opisy w atlasie, zwłaszcza pola `fulfillment.economy` i `teaching`.

| Część | Główna myśl | Kluczowe odwołania |
| --- | --- | --- |
| Oikonomia | Gr. *oikos* + *nomos*: Boże „zarządzanie domem”. Ekonomia to plan, historia zbawienia to jego realizacja. *Theologia* (Bóg w sobie) a *oikonomia* (Bóg w działaniu) | KKK 236, 260, 1076; Ef 1,9–10 |
| Geneza pojęcia | Paweł (Ef 1; 3; Kol 1,25; 1 Kor 4,1), Ignacy Antiocheński, Justyn, **Ireneusz** (jeden Bóg, jeden plan, rekapitulacja), Tertulian, Orygenes, Atanazy, Kapadocjanie. Odnowa w XX w. i na Soborze Watykańskim II | *Adv. haer.* IV,20,7; DV 2 |
| Jak i dlaczego | Nauka odpowiada na pytanie „jak”, wiara na pytanie „dlaczego”. Bóg luk to błąd: Bóg jest przyczyną pierwszą, a nie jedną z przyczyn w świecie | Augustyn, *De Gen. ad litt.* I,19,39; Galileusz/Baroniusz; DV 11; Tomasz |
| Kościół wobec nauki | Od *Providentissimus Deus* (1893) przez *Divino afflante Spiritu* (1943), DV 12–13, GS 36 i PKB 1993 do *Fides et ratio* (1998). Mit konfliktu nauki z wiarą to uproszczenie | Typologia Barboura; Draper/White; Russell |
| Czas | Czas mityczny (*in illo tempore*, *akitu*) a historia jako miejsce objawienia i obietnicy | Eliade; von Rad (Pwt 26,5–9); Cullmann |
| Homo religiosus | Człowiek pyta o śmierć, cierpienie, chaos i winę. Antropologia biologiczna a teologiczna | KKK 27; Otto; Jaspers (czas osiowy); GS 22 |
| Teksty starożytne | Te same pytania co w Biblii: wspólny materiał, inna teologia | Zob. niżej |
| Pedagogia Boża | Objawienie przez stworzenie, sumienie, Noego, Abrahama, Izrael i Chrystusa. ST zawiera rzeczy „niedoskonałe i przemijające” jako etap drogi | Hbr 1,1; DV 3, 15; KKK 54–64; NA 2; LG 16 |

### Ustalone sprostowania (stosować także w atlasie)

- Ostre przeciwstawienie „Mezopotamia = czas cykliczny, Izrael = czas linearny” to uproszczenie (Albrektson, *History and the Gods*, 1967). Mówimy o różnicy akcentu: w Izraelu decydujące objawienie dzieje się w jednorazowych wydarzeniach, a historia zmierza do obietnicy.
- Orygenes nie jest pierwszym, który używa słowa *oikonomia* w sensie zbawczym. Wcześniejsi są Ignacy, Justyn i przede wszystkim Ireneusz.
- „Przymierze kosmiczne” to nie termin Magisterium. KKK mówi o przymierzu z Noem i o objawieniu przez stworzenie.
- Związek hebr. *tehom* z imieniem Tiamat jest dyskutowany i nie należy go podawać jako pewnika.
- *Humani generis* (1950) dopuszcza badanie ewolucji ciała z zastrzeżeniami, a Jan Paweł II w 1996 r. mówi o ewolucji jako „czymś więcej niż hipoteza”.

### Wątek „wspólny materiał, inna teologia”

To główna oś porównań z literaturą starożytną. Na niej opierają się pola `ancientContext` narracji Rdz 1–11.

| Wątek | Starożytny Bliski Wschód | Biblia |
| --- | --- | --- |
| Chaos i ład | Marduk zabija Tiamat, świat powstaje z jej ciała (Enuma Elisz) | Bóg porządkuje słowem, bez walki (Rdz 1). Echa walki tylko poetyckie (Ps 74; 89; Hi 26; Iz 51) |
| Człowiek | Glina i krew zabitego boga; człowiek pracuje zamiast bogów (Atrahasis) | Proch ziemi i tchnienie Boga. Każdy człowiek jest „obrazem Boga”, a nie tylko król (Rdz 1,27) |
| Potop | Bogom przeszkadza „hałas” ludzi; po potopie zlatują się do ofiary „jak muchy” | Przyczyną są przemoc i zepsucie (Rdz 6,11). Na końcu Bóg zawiera przymierze z całym stworzeniem |
| Dobro i zło | Maat i ważenie serca (Egipt), kapryśni bogowie (Babilonia), dualizm (Persja) | Zło wchodzi przez nadużycie wolności stworzenia (Rdz 3). Bóg jest jeden i dobry |
| Ciała niebieskie | Bóstwa | W Rdz 1,16 bez imion, tylko „światła” (polemika) |

Trzy błędy do unikania: „to ściągnięte, więc to mit”, „podobieństwa to przypadek” i „wszystkie religie mówią to samo”.

## Wykład o literaturze starożytnego Bliskiego Wschodu

Cel: pokazać, co w ówczesnym przekazywaniu wiedzy jest dla współczesnego czytelnika trudne, nowe albo nieczytelne. Proponowana kolejność bloków: 1 → 3 → 4 → 5 → 6 → 7. Blok 2 można wpleść w blok 4.

1. **Sposób myślenia:** myślenie mitopoetyczne (Frankfort, *Before Philosophy*), czas cykliczny i czas początku, kosmologia trójpiętrowa, ontologia funkcjonalna (Walton: „stworzyć” = nadać funkcję i miejsce), moc imienia, przyczynowość „pionowa” (gniew boga = klęska, np. Stela Meszy).
2. **Antropologia i społeczeństwo:** język ciała jako psychologia (serce = wola, nerki = sumienie), osobowość korporatywna (Joz 7), honor i wstyd, elitarność piśmienności, tekst jako przedmiot (amulet, depozyt, przekleństwo).
3. **Autor i tekst:** autorstwo jako autorytet, pseudepigrafia bez oszustwa, tekst płynny i rosnący (Tigay o Gilgameszu jako model dla krytyki redakcyjnej), zestawianie wersji bez harmonizacji (Rdz 1 i 2), oralność, aktualizacja i anachronizmy (Ur chaldejskie, Filistyni u patriarchów).
4. **Historiografia:** teologia i ideologia zamiast reportażu, propaganda (Kadesz), hiperbola wojenna jako konwencja (Stela Merneptaha, Stela Meszy, Joz; Younger, *Ancient Conquest Accounts*), liczby symboliczne (Sumeryjska lista królów, wiek patriarchów, *elef* = oddział?), genealogie jako tożsamość, etiologie („aż do dnia dzisiejszego”), kolejność tematyczna.
5. **Gatunki:** pary gatunek starożytny → odpowiednik biblijny (tabela niżej) oraz *mashal* jako most do przypowieści.
6. **Poetyka:** paralelizm, chiazm i struktura koncentryczna, powtórzenie z wariacją, sceny typowe (Alter: zaręczyny przy studni), gry słów (*adam / adama*), akrostychy, oszczędna narracja (Auerbach, *Mimesis*), pismo spółgłoskowe bez interpunkcji.
7. **Prawda:** hebr. *emet* jako wierność, prawda funkcjonalna, antropomorfizmy jako świadomy język. To klamra teologiczna z DV 11–12.

## Mapowanie na dane atlasu

Rekordy, które już ilustrują teksty i gatunki z wykładów:

| Gatunek / temat | Rekord w atlasie | Odpowiednik biblijny |
| --- | --- | --- |
| Mit kosmogoniczny | `ev-enuma-elish` | Rdz 1–2 |
| Epos, potop | `ev-gilgamesh`, `arch-atrahasis` | Rdz 1–11, `nar-rdz-06` |
| Lista królów, liczby symboliczne | `ev-king-list` | Rdz 5; 11 (`nar-rdz-05`, `nar-rdz-09`) |
| Zbiór praw | `ev-hammurabi-code` | Wj 21–23 |
| Traktat wasalny | `arch-esarhaddon-treaties`, `ev-hittite-treaty` | Pwt |
| Pouczenie mądrościowe | `ev-amenemope`, `arch-ahiqar` | Prz 22,17–24,22 |
| Hymn | `ev-akhenaten` (hymn do Atona) | Ps 104 |
| Mit kananejski | `arch-ugarit-texts` (Cykl Baala) | Ps 29; 74; motyw walki z morzem |
| Hiperbola wojenna | `arch-merneptah-stele`, `arch-mesha-stele` | Joz, 2 Krl 3 |
| Legenda o narodzinach bohatera | `ev-sargon` (wzmianka o koszyku) | Wj 2 |
| Archiwum, proroctwa z Mari | `loc-mari` (tylko miejsce) | Prorocy |

Tematy wykładów, których atlas jeszcze nie ma. To propozycje nowych rekordów do decyzji autora, w `archaeology.json`, wiersz `egypt` albo `mesopotamia`:

- Ludlul bel nemeqi i Teodycea babilońska (niewinny cierpiący, Hi, Koh);
- Księga Umarłych, rozdz. 125 (ważenie serca, maat, „wyznanie negatywne”);
- Teologia memficka (stwarzanie słowem);
- Pouczenie Ptahhotepa i Opowieść o Sinuhem (opowiadanie dworskie, historia Józefa: `nar-rdz-20`);
- Lament nad Ur (Lamentacje);
- święto *akitu* (czas mityczny);
- teksty prorockie z Mari jako osobny rekord archeologiczny;
- Gathy Zaratusztry (dualizm; datowanie bardzo sporne, więc `confidence: disputed`).

Przed dopisaniem rekordu trzeba sprawdzić, czy nie wystarczy dopisać wzmianki w istniejącym (np. maat w `emp-egypt-new`).
