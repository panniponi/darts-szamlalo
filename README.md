# Darts számláló

Magyar nyelvű darts pontszámláló webapp hangos bemondással. Telefonon vagy tableten fut a böngészőben, telepíteni nem kell.

## Játékmódok

- **501 / 301**: sima vagy dupla kiszálló. Túldobásnál (bust) bemondja, hogy „Sok!”, és figyelmeztető hangot ad. A kiszálló-javaslat csak a képernyőn látszik.
- **Cricket X gomb:** a 0 mellett. Ha a kör hátralévő nyilai mind mellé mentek, egy nyomással lezárja a kört, és jön a következő játékos (nem kell háromszor 0-t nyomni). A Vissza egyben visszavonja.
- **Cricket**: 15–20 és Bull. Ha egy számot háromszor eltaláltál, onnantól minden újabb találat pontot ér, amíg minden játékos le nem zárta. Az nyer, aki mindent lezárt, és nincs kevesebb pontja senkinél (egyenlő pontnál is nyer). A külső 25 egy, a Bull két találat.
- **Körbe**: 1-től 20-ig, a végén választhatóan **csak 25** (a Bull is jó, de a 25-öt el kell találni) vagy **25 és 50** (a 25 kihagyható, a Bull rögtön jó; az 50-et el kell találni). Csak a célszám találata számít. A dupla 1, a tripla 2 számot ugrik. Beíráshoz csak a célszám gombjai vannak (pl. 1, D1, T1), és az X, amely a kör maradékát mellének veszi, és jön a következő játékos.
- **Leg / szett**: választható, alapból egy játék.

**Társasági játékok:**
- **Killer:** sorsolt saját szám, 3 élet. A saját duplád eltalálásával leszel killer, utána a többiek duplája életet vesz el. Az utolsó játékban maradó nyer.
- **Teljes tábla** (gyakorló): minden számból (1–20) meg kell dobni a szimplát, a duplát és a triplát, tetszőleges sorrendben, plusz a 25 és a Bull (62 cél). Csak az új mező számít. A kártyán a hátralévő darabszám, alatta a soron lévő játékos rácsa (számonként S / D / T, a meglévők zölden), a billentyűzeten a már kész számok halványak. Bemondás: „2 új, Bence jön!”. Statisztika (Többi): nyert meccsek és a legkevesebb nyíl, amivel végigért. Győzelem után folytatható a helyezésekért.
- **Dupla / tripla körbe** (gyakorló): az elején választod, hogy duplák vagy triplák. 1-től 20-ig sorban kell eltalálni a soron következő szám dupláját (vagy tripláját), csak az számít, egy találat egy számot lép. A 20 után a végén mindig a Bull (50) jön, duplánál és triplánál is. A billentyűzeten csak a célgomb (pl. D5) és az X van. A statisztikában (Többi fül) a nyert meccsek és a dupla/tripla találati arány látszik.
- **Shanghai:** 7 kör, 1–7 a célszám, csak a célszám ér pontot. Szimpla + dupla + tripla egy körben azonnali győzelem.
- **Felezős:** 40-ről indul. A célok: 15, 16, bármely dupla, 17, 18, bármely tripla, 19, 20, Bull. Ha egy körben nem találod a célt, a pontod feleződik.
- **Pontgyűjtő:** 7 kör, minden pont számít.
- **Golf:** 9 lyuk (1–9). A kör legjobb nyila adja az ütést: tripla 1, dupla 2, szimpla 3, mellé 5. A kevesebb nyer.

**Gyakorló játékok:**
- **Bob's 27:** 27-ről indul, D1–D20. A találat hozzáad, ha nincs találat, levonod a dupla értékét. 0 alatt kiesés.
- **121 kiszálló:** 5 próbálkozás, mindegyikre 9 nyíl, duplával kiszállni. Siker után a cél eggyel nő.

**Cricket-változatok** (a Cricket beállításainál): **Cut-throat** (a pont a még nyitott ellenfeleknek megy, a kevesebb nyer) és **Véletlen számok** (6 sorsolt szám + Bull; nincs köztük két, a táblán egymás melletti szám, pl. 20 és 1; számsorban szomszédos, pl. 14 és 15 lehet). Az **X** gomb (a kör maradéka mellé) minden módban kék kitöltésű, hogy jól látszódjon.

Körös játékokban egyenlő pontnál döntetlen. Minden játék rövid szabálya elérhető a főmenüben a „Szabályok” gombbal, és játék közben a játék nevére koppintva.

## Játékosok

- **Névjavaslat:** gépeléskor a korábban beírt nevek megjelennek a mező alatt, koppintással felveheted őket.
- **Véletlen sorrend:** a „Véletlen sorrend” gomb összekeveri a dobási sorrendet (2+ játékosnál).
- **Kiszállás játék közben:** koppints a játékos kártyájára (Cricketben a nevére a táblázat tetején), és erősítsd meg. A sorban ezután átugorja. Ha épp ő dobott, a köre félbemarad, és a következő jön. Ha csak egy játékos marad, ő nyeri a meccset. A Vissza gomb a kiszállást is visszavonja.

## Botok

A főmenüben botot is hozzáadhatsz játékosnak, három szinten. A szinteket egy másik darts-app gépeinek statisztikái alapján állítottam be:

| Szint | 501/301 átlag | Cricket MPR |
|---|---|---|
| Könnyű | ~20 | ~1,0 |
| Közepes | ~32 | ~1,9 |
| Nehéz | ~42 | ~2,75 (becslés) |

A bot egy valódi táblamodellre céloz, és szintenként eltérő szórással talál. 501/301-ben nagyobb a szórása, mint Cricketben, mert a mintául vett gépek is így viselkednek.

**Stratégia:**
- **501/301:** T20-at dob, a végén a kiszálló-javaslatot követi.
- **Cricket:** a nyitott számok közül véletlenszerűen választ, nem sorban. Pontot gyűjt, ha le van maradva.
- **Körbe:** a célszámra céloz.

A bot magától dob, kb. 1 mp-enként egy nyilat. A Vissza gomb a bot dobásait is visszaveszi, egészen az utolsó emberi nyílig. A botok nem kerülnek a mentett játékosok és a statisztika közé.

## Folytatás a helyezésekért

- 501/301, Cricket, Körbe és Dupla / tripla körbe játékban, ha legalább 3 játékos van és egy leges a meccs, a győzelem után a győztes ablakban megjelenik a **„Folytatás a 2. helyért”** gomb. Ha nem nyomod meg, ugyanúgy vége a játéknak, mint eddig.
- Folytatáskor a győztes kiáll („1. hely”), a többiek ott folytatják, ahol tartottak. Aki következőnek végez, az a 2. („Panni a második!”), és így tovább; amikor már csak egy játékos maradt, ő az utolsó, és vége („Jocóka a harmadik, Petxa a negyedik. Vége a játéknak!”). A végén a győztes ablak a teljes sorrendet mutatja.
- Cricketben a következő helyezett az, aki mindent lezárt, és a még játszók közül neki van a legtöbb pontja (cut-throatban a legkevesebb); a már helyezettek pontja ekkor nem számít.
- A folytatás a dobáslistába kerül, így a „Vissza” azt is visszavonja; online meccsben is működik. A statisztikában a meccs győztese az első helyezett marad, a sorrend a meccs mentésében (`places`) is megvan.

## Online játék (két telefon, két helyszín)

- **Indítás:** főmenü › Online › „Ki vagy te?” (a saját mentett játékosod) › Meccs indítása. A játékmódot a főmenüben kell beállítani előtte. Az app ad egy 5 betűs kódot és egy linket („Link küldése”).
- **Csatlakozás:** a másik játékos megnyitja a linket (vagy Online › Csatlakozás kóddal), kiválasztja magát, és csatlakozik. Ekkor indul a meccs, az indító kezd.
- **Játék közben** mindenki a saját telefonján írja be a saját dobását. Amíg a másik dob, a billentyűzet zárva van („Jóska dob…”). Mindkét telefon bemond. A Vissza csak a saját utolsó dobást vonja vissza.
- **Visszavágó:** bármelyik telefonról, a kezdés egyet forog, a szabályok maradnak.
- **Kilépés:** az X gombbal; a másik telefon kiírja és bemondja, hogy „… kilépett”.
- **Statisztika:** mindkét telefon elmenti a meccset, mindenki a saját játékosához látja.
- **Kapcsolat:** ha megszakad, az app újrapróbálja, és a fejlécben „nincs kapcsolat” látszik. Újratöltés után a főmenüben a „Folytatás” visszacsatlakoztat.
- **Technika:** Firebase Realtime Database (projekt: `darts-szamlalo`), névtelen belépéssel, külső könyvtár nélkül (REST + élő figyelés, `js/online.js`). Adat: `games/KÓD` = `{ host, guest, play: { gameId, config, throws, by }, left }`. Teszt ál-szerverrel: `node test/mock-firebase.cjs 8790`, majd `node test/ui-online.cjs` és `node test/ui-online-end.cjs`.

## Meccs folytatása másik telefonon

- A félbehagyott meccsnél (főmenü, a meccsből az X-szel kilépve) a **„Másik telefonra”** gomb feltölti a meccset, és ad egy 5 jelű kódot és egy linket („Link küldése”).
- A másik telefonon a link megnyitása után (vagy Online › Meccs átvétele, a kód beírása után) az **Átvétel** gombbal ott folytatódik a meccs, ugyanott, ahol abbahagytátok. A játékosok, akik ott még nincsenek, felkerülnek a listára (ugyanazzal az azonosítóval, így a statisztika egyben marad).
- Az eredeti telefonon kiírja, hogy átvették; ott a meccs megmarad, amíg el nem veted. Online meccset nem kell átvinni.
- Teszt: `node test/ui-handoff.cjs` (ál-szerverrel).

## Közös statisztika (csapatkód)

- **Beállítás:** Statisztika › Közös statisztika › „Új csapatkód” (egyszer, egy telefonon), majd a többiek ugyanitt beírják a kódot › Csatlakozás. A „Kód küldése” gombbal továbbküldhető.
- **Mi kerül fel:** csatlakozáskor a telefonon lévő összes játékos és befejezett meccs. Ami másnál fent van, lejön. Ugyanaz a meccs (azonos azonosító, pl. online meccs két telefonról) csak egyszer szerepel.
- **Utána automatikus:** új játékos, befejezett (vagy visszavont) meccs, átnevezés, kiejtés, törlés. Szinkron indításkor, a Statisztika megnyitásakor, visszatéréskor és a „Frissítés” gombbal. Net nélkül a változások sorba állnak, és később töltődnek fel.
- **Összevonás:** a játékos kártyáján az összevonás ikon („Kivel ugyanaz az ember?”). A meccsei a kiválasztott játékoshoz kerülnek, ő pedig eltűnik – a csapatban mindenkinél.
- **Törlés** a csapatban mindenkinél töröl. Kilépéskor a helyi adatok megmaradnak, csak nem frissülnek tovább.
- **Technika:** `js/team.js`, Firebase `teams/KÓD` = `{ created, players: { id: { name, pron?, updated } | { deleted, mergedInto? } }, history: { meccsId: bejegyzés | { deleted } } }`. A helyi változásokat a `store.onChange` figyelő teszi feltöltési sorba (`darts.team.queue`). Firebase-szabály: a `teams/$team` ágon olvasás/írás bejelentkezve (névtelenül is). Teszt: `node test/ui-team.cjs` (ál-szerverrel).

## Bemondás

- **501/301**: a kör összege és a következő játékos (pl. „140. Bence jön!”).
- **Cricket**: a kör pontja, ha nem 0, és a következő játékos. Ha egy számot mindenki lezárt, bemondja, hogy pl. „20 kiment!”.
- **Kapcsolók:** a pontok és a nevek bemondása külön kikapcsolható, a főmenüben és a játék fejlécében is („123” és az emberke ikon). A „Sok!” és a győzelem bemondása (a győztes nevével) mindig szól.
- **Nevetés:** túldobásnál, kiesésnél (Killer, Felezős, Bob's 27) és ha Cricketben egy szám kiment, előbb a bemondás szól („Sok!”, „Panni kiesett!”, „20 kiment!”), utána Panni felvétele (`sounds/nevetes.mp3`, felhangosítva, a hangüzenet eleji pittyenés nélkül), majd a többi (pl. „Bence jön!”). Győzelemkor helyette a fanfár szól. Ha a nevetés alatt újabb bemondás jön, nem szakítja félbe, hanem utána szól.
- **Hang:** ha a telefonon van „továbbfejlesztett” magyar hang, az app azt használja. iPhone-on letölthető: Beállítások › Kisegítő lehetőségek › Felolvasott tartalom › Hangok › Magyar.
- **Kiejtés:** ha a hang egy nevet rosszul mond, a Statisztika oldalon a játékos hangszóró gombjával megadható, hogyan mondja (pl. „Pan-ni”). A képernyőn a név nem változik, a gomb után rögtön bemondja mintának. A „Killer” szót a hang „kil-ler” alakban kapja.
- **Körbe**: a következő játékos és a célszáma. A célszám bemondása kikapcsolható (főmenü, Körbe módnál; játék közben a céltábla ikon).

## Statisztika

Játékosonként, meccsről meccsre megmarad:

- **501/301**: 3 nyilas átlag, legmagasabb kör, 100+/140+/180-as körök, kiszállási arány, legnagyobb kiszálló.
- **Cricket**: MPR, legtöbb pont egy játék végén.
- **Minden módban**: nyert meccsek és legek.

Játékost a Statisztika oldalon a ceruza ikonnal lehet átnevezni. A statisztika a játékos azonosítójához tartozik, nem a nevéhez, ezért átnevezéskor megmarad.

Az adatok a böngészőben tárolódnak (localStorage). A Statisztika oldalon fájlba menthetők és visszatölthetők.

## Futtatás

Statikus oldal, nincs build. Helyben így indítható:

```
python3 -m http.server 8765
```

Utána nyisd meg ezt a címet: http://localhost:8765

A telefonon a legegyszerűbb a GitHub Pages: Settings → Pages → Branch: `main`, mappa: `/ (root)`.

## Tesztek

```
npm test                       # szabálymotor (Node 18+)
node test/ui-smoke.cjs <mappa> # böngészős füstteszt, Playwright kell, előtte indítsd el a szervert
node test/ui-bot.cjs <mappa>   # böngészős teszt a botokhoz
node test/ui-modes.cjs <mappa> # böngészős teszt az új játékmódokhoz
```

## Dizájn

A `panniponi/panniponi-design` tároló `kombinacio/DESIGN.md` rendszerét követi, mini-app változatban. Az alap az Űrfekete háttér fényekkel és az üvegpanelek. A gradiens gomb az indítás. Egy krém elem van, az aktuális kör: balra nagyban a 3 nyíl, jobbra a terminálpanelen a kör összege és a kiszálló (Körbe módban a célszám). A fejlécben a panniponi jel van (`icons/jel.svg`, a design tárolóból). Az app saját ikonja (`icons/icon.svg`) a napszemüveges matrica-unikornis darttáblával és nyíllal, Ufólila alapon. A PNG-k telepített ikonnak készültek, szögletes sarokkal, mert a kerekítést a telefon végzi.

### Kinézetek

A főmenü alján, a „Kinézet” kártyán lehet választani, az app megjegyzi:

- **Panniponi** (alap): a fenti design rendszer.
- **Sarki fény:** a háttér saját rajzolású illusztráció (`icons/aurora-bg.svg`) a kép hangulatában: sarki fény, csillagok, fenyők sziluettje, befagyott tó és hó. Rajta párás üvegpanelek és jeges-havas kártya. A paletta: `#01EFAC`, `#01CBAE`, `#2082A6`, `#524094`, `#562A83`. A két Sarki fény változat színeit és a képes háttér beállításait a `css/theme-aurora.css` tartalmazza.
- **Sarki fény (sima):** ugyanaz a paletta kép nélkül: éjkék háttér zöld, lila és kék fényfoltokkal, áttetszőbb üveggel.
