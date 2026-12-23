// Rövid, könnyen érthető játékszabályok a "Szabályok" ablakhoz.
// Minden játékhoz: egy mondatos összefoglaló (short) és néhány pont (lines).

export const RULES = {
  501: {
    short: '501-ről lefelé számolsz, pontosan 0-ra kell kiszállni.',
    lines: [
      'Mindenki 501 ponttal indul, körönként 3 nyíl. A dobott pontot levonod.',
      'Pontosan 0-ra kell kiszállni. Dupla kiszállónál az utolsó nyíl dupla (vagy Bull) legyen.',
      'Ha többet dobsz, mint amennyi maradt (vagy dupla kiszállónál 1 maradna): „Sok!”, a kör nem számít.',
      'Aki először kiszáll, nyer.',
    ],
  },
  301: {
    short: 'Mint az 501, csak 301-ről indul, rövidebb játék.',
    lines: [
      'Mindenki 301 ponttal indul, körönként 3 nyíl. A dobott pontot levonod.',
      'Pontosan 0-ra kell kiszállni, dupla kiszállónál duplával vagy Bullal.',
      'Túldobásnál „Sok!”, a kör nem számít. Aki először kiszáll, nyer.',
    ],
  },
  cricket: {
    short: '15–20 és Bull lezárása háromszori találattal, utána pontgyűjtés.',
    lines: [
      'A számok: 15, 16, 17, 18, 19, 20 és Bull. Egy szám akkor zárt, ha háromszor eltaláltad (dupla = 2, tripla = 3 találat).',
      'Ha nálad zárt, de valakinél még nyitott, minden újabb találat pontot ér neked.',
      'Ha mindenki lezárta, a szám „kiment”, nem ér pontot.',
      'Az nyer, aki mindent lezárt, és nincs kevesebb pontja senkinél.',
      'Cut-throat változat: a pont a még nyitott ellenfeleidhez megy, és a kevesebb pont nyer.',
      'Véletlen számok: a 15–20 helyett minden meccsen 6 sorsolt szám + Bull. A táblán egymás melletti két szám nem kerülhet be.',
    ],
  },
  clock: {
    short: '1-től 20-ig sorban kell eltalálni a számokat, a végén a 25-öt.',
    lines: [
      'Mindig a soron következő célszámra dobsz, csak az számít.',
      'Dupla 1 számot, tripla 2 számot ugrik előre.',
      'A végén a 25 (és ha be van állítva, az 50 / Bull) jön.',
      'Aki először végigér, nyer.',
    ],
  },
  fullboard: {
    short: 'Minden számból meg kell dobni a szimplát, a duplát és a triplát, tetszőleges sorrendben.',
    lines: [
      '1-től 20-ig minden szám mindhárom mezője kell: szimpla, dupla, tripla (60 cél).',
      'A sorrend mindegy, minden új mező számít; amit már eltaláltál, az nem számít újra.',
      'Választható, hogy a 25 és a Bull is kell.',
      'Aki először mindent összegyűjt, nyer.',
    ],
  },
  dtclock: {
    short: 'Duplák vagy triplák gyakorlása: 1-től 20-ig sorban kell eltalálni a dupláját (vagy a tripláját).',
    lines: [
      'Az elején kiválasztod: dupla vagy tripla.',
      'Mindig a soron következő szám dupláját (triplájánál a tripláját) kell eltalálni, csak az számít; egy találat egy számot lép.',
      'Duplánál választható, hogy a végén az 50 (Bull) is kell.',
      'Aki először végigér, nyer.',
    ],
  },
  killer: {
    short: 'Mindenkinek saját száma van; légy killer, és dobd ki a többieket.',
    lines: [
      'Mindenki kap egy saját számot (a kártyáján látszik), és 3 életet.',
      'Először a saját számod duplájára kell dobni: ettől leszel KILLER.',
      'Killerként a többiek számának duplájára dobsz: minden találat egy életet vesz el tőlük.',
      'Akinek elfogy az élete, kiesik. Az utolsó játékban maradó nyer.',
    ],
  },
  shanghai: {
    short: '7 kör, minden körben más a célszám (1, 2, … 7).',
    lines: [
      'Az 1. körben az 1-re dobsz, a 2.-ban a 2-re, és így tovább a 7-ig.',
      'Csak a célszám ér pontot: szimpla = a szám, dupla = kétszerese, tripla = háromszorosa.',
      'Shanghai: ha egy körben a célszám szimpláját, duplaját és tripláját is eltalálod, azonnal nyersz.',
      'Különben 7 kör után a legtöbb pont nyer.',
    ],
  },
  halve: {
    short: 'Minden körnek van célja; ha nem találod el, feleződik a pontod.',
    lines: [
      '40 ponttal indulsz. A célok sorban: 15, 16, bármelyik dupla, 17, 18, bármelyik tripla, 19, 20, Bull.',
      'Ami a célra megy, hozzáadódik (pl. T15 = 45 pont).',
      'Ha egy körben egyszer sem találod el a célt, a pontod a felére csökken.',
      '9 kör után a legtöbb pont nyer.',
    ],
  },
  highscore: {
    short: '7 kör, mindent összeadsz, a legtöbb pont nyer.',
    lines: [
      'Nincs célszám és nincs kiszálló: minden dobott pont számít.',
      '7 kör után a legtöbb pont nyer. Jó bemelegítés.',
    ],
  },
  golf: {
    short: '9 „lyuk”: 1-től 9-ig a célszámra dobsz, a kevesebb ütés nyer.',
    lines: [
      'Az 1. lyuknál az 1-re, a 2.-nál a 2-re dobsz, és így tovább a 9-ig.',
      'A kör legjobb nyila számít: tripla = 1 ütés, dupla = 2, szimpla = 3, ha egyik sem talál = 5.',
      '9 lyuk után a legkevesebb ütés nyer.',
    ],
  },
  bob27: {
    short: 'Duplagyakorló: D1-től D20-ig, 27 pontról indulsz.',
    lines: [
      '27 ponttal indulsz. Körönként 3 nyíl a soron következő duplára (D1, D2 … D20).',
      'Minden találat hozzáadja a dupla értékét (D5 = 10 pont).',
      'Ha egyik nyíl sem talál, a dupla értékét levonod.',
      'Ha 0 alá mész, kiesel. A végén a legtöbb pont nyer.',
    ],
  },
  co121: {
    short: 'Kiszálló-gyakorló: 121-ről kell kiszállni 9 nyílból.',
    lines: [
      'Minden próbálkozásra 9 nyilad van (3 kör), hogy a célról duplával kiszállj.',
      'Ha sikerül, a következő cél eggyel több (122, 123 …). Ha nem, ugyanazzal próbálkozol újra.',
      'Túldobásnál a kör nem számít, de a nyilak elfogynak.',
      'Mindenkinek 5 próbálkozása van; a legtöbb sikeres kiszálló nyer.',
    ],
  },
};
