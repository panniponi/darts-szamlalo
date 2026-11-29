# Darts számláló

Magyar nyelvű darts pontszámláló webapp hangos bemondással. Telefonon vagy tableten fut a böngészőben, telepíteni nem kell.

## Játékmódok

- **501 / 301**: sima vagy dupla kiszálló. Túldobásnál (bust) bemondja, hogy „Sok!”, és figyelmeztető hangot ad. A kiszálló-javaslat csak a képernyőn látszik.
- **Cricket**: 15–20 és Bull. Ha egy számot háromszor eltaláltál, onnantól minden újabb találat pontot ér, amíg minden játékos le nem zárta. Az nyer, aki mindent lezárt, és nincs kevesebb pontja senkinél (egyenlő pontnál is nyer). A külső 25 egy, a Bull két találat.
- **Körbe**: 1-től 20-ig, a végén 25 (a Bull is jó). Csak a célszám találata számít. A dupla 1, a tripla 2 számot ugrik, de a 25-öt mindenképp el kell találni.
- **Leg / szett**: választható, alapból egy játék.

## Bemondás

- **501/301**: a kör összege és a következő játékos (pl. „140. Bence jön!”).
- **Cricket**: a kör pontja, ha nem 0, és a következő játékos.
- **Körbe**: a következő játékos és a célszáma.

## Statisztika

Játékosonként, meccsről meccsre megmarad:

- **501/301**: 3 nyilas átlag, legmagasabb kör, 100+/140+/180-as körök, kiszállási arány, legnagyobb kiszálló.
- **Cricket**: MPR, legtöbb pont egy játék végén.
- **Minden módban**: nyert meccsek és legek.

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
```

## Dizájn

A `panniponi/panniponi-design` tároló `kombinacio/DESIGN.md` rendszerét követi, mini-app változatban. Az alap az Űrfekete háttér fényekkel és az üvegpanelek. A gradiens gomb az indítás. Egy krém elem van, az aktuális dobás terminálpanellel. A jel és a favicon az `icons/` mappában van, a design tárolóból másolva.
