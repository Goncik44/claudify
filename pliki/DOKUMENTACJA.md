# Claudify: dokumentacja

[← Strona główna](../README.md)

Własny mod do Spotify na Windows, działający podobnie jak Spicetify. Zmienia wygląd i animacje oryginalnej aplikacji oraz dokłada wizualizator i własny ekran tekstu. Nie zawiera samego Spotify, tylko pliki, które się do niego dokłada.

## Instalacja

1. Zainstaluj Spotify ze strony [spotify.com/download](https://www.spotify.com/download/windows/) i zaloguj się. Wersja z Microsoft Store nie zadziała.
2. Pobierz [Claudify.zip](https://github.com/Goncik44/claudify/releases/latest/download/Claudify.zip).
3. Rozpakuj pobrany plik (prawy przycisk, „Wyodrębnij wszystkie”).
4. Kliknij dwa razy **INSTALUJ.bat**. Jeśli Windows pokaże niebieskie ostrzeżenie, wybierz „Więcej informacji” i „Uruchom mimo to”.

Spotify się zamknie, a po chwili uruchomi już jako Claudify. Potem otwieraj je skrótem **Claudify** z pulpitu lub z wyszukiwarki Windows. Spotify uruchomiony inaczej (np. sam przy starcie Windows) ma zielone ikony, a wizualizator nie dostaje dźwięku z pomocnika.

Uprawnienia administratora nie są potrzebne.

## Usuwanie

Kliknij dwa razy **ODINSTALUJ.bat**. Wraca zwykły Spotify.

## Wymagania

- Windows 10 lub 11.
- Spotify ze strony spotify.com. Mod powstał na wersji 1.3.14 i z inną może działać tylko częściowo.
- Robiony i sprawdzany głównie pod ekran 1920x1080.

### Co instalator zmienia na komputerze

| Miejsce | Zmiana |
|---|---|
| `%APPDATA%\Spotify\Apps\xpui.spa` | zmienia nazwę na `xpui.spa.orig` (to kopia oryginału) |
| `%APPDATA%\Spotify\Apps\xpui` | rozpakowana aplikacja z modem; przy każdej instalacji tworzona od nowa |
| `%APPDATA%\Spotify\spotmod` | kopia pomocnika audio, ikony i oryginalnego skrótu |
| Pulpit i menu Start | skrót „Spotify” zamieniony na „Claudify” |
| `%LOCALAPPDATA%\Spotify\Update` | zablokowany zapis, żeby Spotify się nie aktualizował |

ODINSTALUJ.bat cofa wszystkie te zmiany.

## Aktualizacje Spotify są zablokowane

Komendy z tej części uruchamiaj w folderze `pliki`.

Aktualizacja usunęłaby mod, więc instalator ją blokuje: Spotify nie może zapisać ani podmienić pobranej wersji. Zmieniają się tylko uprawnienia folderu, pliki programu zostają nietknięte.

```powershell
powershell -ExecutionPolicy Bypass -File .\updates.ps1 status
```

Żeby zaktualizować Spotify, odblokuj, poczekaj na aktualizację i zainstaluj mod ponownie:

```powershell
powershell -ExecutionPolicy Bypass -File .\updates.ps1 allow
```

Spotify może czasem przypominać o nowej wersji. Sama blokada nie została jeszcze sprawdzona na prawdziwej aktualizacji, bo żadna nie wyszła od jej włączenia.

## Zmiany względem oryginału

### Nazwa i ikona

- Ikona Claudify na pasku zadań, przy zegarze, na pulpicie i w wyszukiwarce Windows.

### Motywy z żywym tłem

Tło jest rysowane na żywo za interfejsem, a panele Spotify są przezroczyste.

| Motyw | Tło | Plik |
|---|---|---|
| Granat | ciemny granat i falująca powierzchnia z punktów | `ocean` |
| Zachód | słońce, góry i ptaki | `sunset` |
| Miami Noc | nocne miasto, księżyc, woda i helikopter z reflektorem | `neon` |
| Gwiazdy | czarne niebo i spadające gwiazdy | `stars` |
| Świetliki | czerń i mrugające światełka | `amoled` |
| Domyślny | zwykłe kolory Spotify | brak |

- Przyciski, paski, okienka, dymki, komunikaty i zaznaczenia mają kolor motywu.
- Zielenie i białe okienka Spotify są przemalowane.
- „Polubione utwory” mają własną okładkę z sercem.
- Grający utwór ma na liście animowane słupki.

### Ekran startowy

- Logo Claudify z animacją zamiast szarego okna, w kolorach wybranego motywu.
- Na koniec słupki unoszą się jak korektor i odsłaniają aplikację.

### Animacje

- **Aktualizacje:** co godzinę mod sprawdza najnowsze wydanie na GitHubie; „Zaktualizuj” pobiera je, instaluje i uruchamia apkę ponownie. Przed wydaniem podnieś `VERSION` w `mod/update.js`.
- **Zmiana strony:** strona gotowa od razu tylko wskakuje sprężyście; ładowanie w stylu ekranu startowego pojawia się dopiero, gdy wczytywanie trwa dłużej niż 0,25 s.
- **Zmiana utworu:** stara okładka i tytuł odlatują, nowe wskakują, a od okładki rozchodzi się światło.
- **Dodanie do polubionych lub playlisty:** pierścień, kropki i serce lub fajka, w miejsce zielonej animacji Spotify.
- **Najechanie i kliknięcie:** przyciski i kafelki sprężynują, światło idzie za kursorem, okładki się przechylają.
- **Przewijanie:** elastyczne odbicie na końcu listy.

### Dolny pasek

- Smukły pasek postępu i głośności w kolorze motywu.
- Postęp płynie, a po kliknięciu dojeżdża do miejsca bez cofania.
- Przycisk pełnego ekranu zastąpiony przyciskiem otwierającym wizualizator.

### Biblioteka i układ

- Biblioteka jest schowana. Wysuwa się po najechaniu na lewą krawędź i chowa po odjechaniu myszką.
- Rozwinięta biblioteka odsuwa stronę, zamiast na nią nachodzić.
- Panel „Teraz odtwarzane” sam się zwija, chyba że otworzysz go celowo.
- **Jedno kliknięcie w wiersz puszcza piosenkę.** Ctrl i Shift nadal zaznaczają.
- Cienkie paski przewijania w kolorze motywu.

### Usunięte ze Spotify

- dzwonek z nowościami i aktywność znajomych
- przycisk miniodtwarzacza
- kolumna „Data dodania”
- przycisk sortowania nad listą i rząd z gatunkami nad „Polubionymi”

### Ekran tekstu piosenki

- Duży tekst na tle motywu, przewijany razem z piosenką.
- Aktualna linijka wypełnia się płynnie, reszta jest rozmyta.
- Spotify podaje czas tylko dla całych linijek, więc wypełnianie w środku linijki jest przybliżone.

### Wizualizator

- Cztery tryby: **Okrąg**, **Galaktyka**, **Cząsteczki**, **Matrix**.
- Kolory są brane z okładki, a przy zmianie utworu płynnie przechodzą.
- Bit pochodzi z mapy uderzeń Spotify. Gdy utwór jej nie ma, mod korzysta z dźwięku z komputera, a w ostateczności udaje puls 120 BPM.
- W panelu ustawisz tryb, FPS (30-240), jasność, siłę reakcji i przesunięcie bitu.

### Tryb Lekki

Wyłącza animacje, rozmycia, cienie i filmiki Canvas, a tło motywu stoi w miejscu. Przydaje się na słabszym komputerze.

## Skróty

| Skrót | Działanie |
|---|---|
| `Alt` + `,` | ustawienia Claudify (też zębatka na górnym pasku) |
| `Esc` | zamyka wizualizator, tekst lub ustawienia |
| `←` `→` | zmiana trybu wizualizatora |
| `F` | pełny ekran wizualizatora |
| rolka myszy | głośność w wizualizatorze |

## Pliki

Wszystko poniżej leży w folderze `pliki`.

| Plik | Za co odpowiada |
|---|---|
| `../INSTALUJ.bat`, `install.ps1` | instalator na dwuklik |
| `../ODINSTALUJ.bat` | usuwanie |
| `spotmod.ps1` | nakładanie i zdejmowanie moda |
| `shortcut.ps1` | skróty na pulpicie i w menu Start (uruchamia go `spotmod.ps1`) |
| `updates.ps1` | blokada aktualizacji: `block`, `allow`, `status` |
| `beat.ps1` | pomocnik: liczy bas i pasma z dźwięku komputera, podmienia ikony |
| `claudify.ico` | ikona skrótu |
| `mod/loader.js` | start moda, wczytuje pozostałe pliki |
| `mod/boot.js` | ekran startowy |
| `mod/scenes.js` | żywe tła i przemalowanie interfejsu |
| `mod/anim.js` | animacje |
| `mod/autohide.js` | biblioteka, prawy panel, paski przewijania, puszczanie jednym kliknięciem |
| `mod/playbar.js` | dolny pasek |
| `mod/lyrics.js` | ekran tekstu |
| `mod/settings.js` | panel ustawień |
| `mod/lite.css` | Tryb Lekki |
| `plugins/visualizer.js` | wizualizator: okno, pasek, bit |
| `plugins/visualizer-modes.js` | rysowanie czterech trybów |
| `themes/*.css` | kolory motywów |
| `plugins-off/` | wyłączone dodatki: skróty odtwarzania, wyłącznik czasowy, plakietka z tytułem |
| `dev/cdp.mjs` | narzędzie do testów |

Wyłączony dodatek włączysz, przenosząc jego plik do `plugins` i instalując mod ponownie.

## Zmienianie moda

1. Zmieniaj pliki w tym folderze, nie w `%APPDATA%`, bo tamte są nadpisywane przy instalacji.
2. Uruchom `spotmod.ps1 apply`.

**Nowy motyw:** dodaj plik `themes/nazwa.css`. Jego pierwsza linia musi mieć postać `/* Nazwa; #tło; #akcent */`. Bez dopisania sceny w `mod/scenes.js` motyw zmieni tylko kolory, bez żywego tła.

## Dobrze wiedzieć

- **Po aktualizacji Spotify** (po odblokowaniu) mod zniknie. Zainstaluj go wtedy ponownie. Część zmian opiera się na wewnętrznych nazwach Spotify, więc po większej aktualizacji coś może wymagać poprawki.
- **Prywatność:** mod nie odczytuje hasła ani tokenu logowania. O tekst i mapę uderzeń pyta serwery Spotify przez samą aplikację. Pomocnik nie nagrywa dźwięku i działa tylko na tym komputerze.
- **Ustawienia** są zapisane w danych Spotify, nie w tym folderze.
- Claudify to nieoficjalny projekt, niezwiązany ze Spotify. Modyfikowanie aplikacji jest niezgodne z regulaminem Spotify, więc używasz na własną odpowiedzialność.
