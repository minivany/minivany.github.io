# Dodge Grand Caravan i Chrysler Town & Country: porównywarka wyposażenia

Strona pokazuje wersje wyposażenia i pakiety obu modeli rok po roku (2008–2019, Town & Country do 2016). Polska wersja jest w `index.html`, angielska w `en/index.html`.

Dane pochodzą z amerykańskich broszur producenta, a Lancia Voyager 2012 z polskiego cennika. Broszur i zdjęć w repozytorium nie ma.

## Jak poprawić dane

1. Zmień plik w katalogu `src`:
   - `data.txt`: kody wyposażenia i skład pakietów dla każdego rocznika,
   - `features.txt`, `items.txt`, `packages.txt`: nazwy po angielsku i polsku,
   - `ui.mjs`, `page.html`: teksty i układ strony.
2. Uruchom `node src/build.mjs`. Skrypt sprawdzi dane i odświeży `assets/data.js` oraz oba pliki HTML.

Kody: `S` standard, `O` opcja, `P` w pakiecie, `X` opcja lub w pakiecie, `-` nie wymieniono, `.` broszura nie rozstrzyga. Skrypt wypisuje też niezgodności między tabelą a opisami pakietów. Te, które zostały, wynikają z samych broszur.

## English

Year-by-year trim and package comparison of the Dodge Grand Caravan and Chrysler Town & Country, based on US brochures. Edit the files in `src`, then run `node src/build.mjs`.

Not affiliated with the manufacturer.
