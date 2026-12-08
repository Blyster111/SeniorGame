# Osnova projektu a úlohy

**Pamäť – tréning na každý deň.** Webová aplikácia s krátkymi hrami na
precvičenie pamäti pre seniorov. Funguje v prehliadači na mobile, tablete aj
počítači. Nevyžaduje inštaláciu ani prihlásenie.

**Ľudia:** Robin (GitHub `Blyster111`) · isnopko-hub (GitHub `isnopko-hub`)

---

## Ako tento zoznam používame

1. **Pred začatím úlohy** stiahni najnovšiu verziu (`git pull`), do riadku
   úlohy napíš svoje meno za `Kto:` a hneď to nahraj na git (`git push`).
   Druhý tak hneď vidí, že na úlohe už niekto robí.
2. **Naraz rob na jednej, najviac dvoch úlohách.** Na úlohe, pri ktorej je
   meno druhého človeka, nerob.
3. **Po dokončení** zaškrtni políčko (`- [x]`) a zmenu nahraj spolu s kódom.
4. **Novú úlohu** pripíš do správnej časti s ďalším voľným číslom. Úlohy
   nemaž, iba ich zaškrtni. Pri zrušenej úlohe pripíš „zrušené“ a dôvod.
5. Úlohy sa delia podľa súborov, aby sme neupravovali ten istý súbor naraz:
   - každá hra je samostatný súbor v `js/games/` (ideálne vlastník = jeden človek),
   - `js/app.js` (spoločné jadro) a `css/style.css` (vzhľad) upravujeme len
     po dohode – sú spoločné pre všetko.

Značky: `[ ]` voľné / rozrobené · `[x]` hotové · ⚠️ treba sa dohodnúť

---

## Zásady pre seniorov (platia pre každú úlohu)

- Veľké písmo (základ 22 px), vysoký kontrast, tlačidlá aspoň 60–70 px vysoké.
- Jedna vec na obrazovke, krátke vety, žiadne cudzie slová ani skratky.
- Bez časového tlaku a trestov: chyba sa vždy dá opraviť, pomoc je vždy po ruke.
- Povzbudzujúci tón („Podarilo sa!“), nikdy „Zlé“ alebo „Prehrali ste“.
- Ovládanie ťuknutím, žiadne ťahanie ani dvojklik.
- Všetko po slovensky so správnou diakritikou a skloňovaním.

---

## 1. Hotové (stav k 8. 12. 2026)

- [x] **1.1** Kostra aplikácie: register hier, ukladanie postupu v prehliadači — Kto: Robin
- [x] **1.2** Hra *Cesta písmen* (8 úrovní, automatické prispôsobenie obťažnosti) — Kto: Robin
- [x] **1.3** Hra *Spoj, čo k sebe patrí* (slovné spojenia a príslovia, 8 úrovní) — Kto: Robin
- [x] **1.4** Nový vzhľad, domovská obrazovka, denný cieľ 3 kolá, týždenný prehľad s kvietkami — Kto: Robin
- [x] **1.5** Pravidlá spolupráce cez git (`CLAUDE.md`) a táto osnova — Kto: isnopko-hub

## 2. Spoločné rozhodnutia (dohodnúť skôr, než sa pustíme do ďalšieho)

- [ ] **2.1** ⚠️ Pre koho presne hru robíme (vek, mobil či tablet, samostatne alebo s pomocou rodiny) — Kto:
- [ ] **2.2** ⚠️ Zoznam ďalších hier – vybrať 2–3, ktoré urobíme najprv (návrhy v časti 4) — Kto:
- [ ] **2.3** ⚠️ Kde bude hra zverejnená (napr. GitHub Pages – zadarmo, adresa sa dá poslať SMS-kou) — Kto:
- [ ] **2.4** ⚠️ Názov a logo aplikácie (teraz „Pamäť“) — Kto:

## 3. Existujúce hry – vylepšenia a kontrola

- [ ] **3.1** Prejsť zoznam slov v *Cesta písmen* (pravopis, vhodnosť, doplniť ďalšie) — Kto:
- [ ] **3.2** Prejsť spojenia a príslovia v *Spoj, čo k sebe patrí*, doplniť ďalšie — Kto:
- [ ] **3.3** Skontrolovať, či je začiatočná úroveň v oboch hrách primeraná (Cesta písmen začína na 3) — Kto:
- [ ] **3.4** Krátky návod „Ako sa hrá“ pred prvým kolom každej hry — Kto:

## 4. Nové hry (každá hra = jeden súbor v `js/games/`)

- [ ] **4.1** Návrh: *Pexeso* – otáčanie kartičiek a hľadanie dvojíc — Kto:
- [x] **4.2** Hra *Nákupný zoznam* – zapamätať si 5 vecí a vybrať ich v obchode (súbor `js/games/nakupny-zoznam.js`, obrázky `img/nakup/`) — Kto: Robin
  - 20 predmetov s obrázkami vo flat štýle (vytvorené v ChatGPT), v každom kole sa náhodne vyberie 5,
  - 6 úrovní: viac vecí v obchode, počtový príklad cestou do obchodu, zoznam len slovami bez obrázkov,
  - nový farebný motív `sun` (žltý) v `css/style.css`.
- [x] **4.3** Hra *Čo sa zmenilo?* – nájsť predmet, ktorý na obrázku pribudol alebo zmizol (súbor `js/games/co-sa-zmenilo.js`, obrázky `img/zmena/`) — Kto: Robin
  - zatiaľ 1 scéna (obývačka u babky, na výšku z ChatGPT) s 20 variantmi zmeny: zmizne, vymení sa za inú vec, zmení farbu, vymenia si miesto,
  - variant je malý výrez `img/zmena/obyvacka-NN.webp`, ktorý sa položí na pôvodný obrázok (súradnice sú v `co-sa-zmenilo.js`),
  - nápoveda príde sama: po 10 s vyznačí oblasť, po 20 s krúžok okolo presného miesta,
  - pozor: ChatGPT pri „úprave“ prekreslí celú scénu, preto zmenu robíme sami priamo na obrázku.
- [x] **4.4** Hra *Poradie farieb* – zapamätať si náhrdelník z korálok a navliecť ho v rovnakom poradí (súbor `js/games/poradie-farieb.js`; názov ešte možno zmeniť) — Kto: isnopko-hub
- [ ] **4.5** Návrh: *Doplň slovo* – dokončiť známu pieseň, básničku alebo pranostiku — Kto:
- [x] **4.6** Hra *Tváre a mená* – zapamätať si 3 až 6 ľudí (tvár, meno, záľuba) a potom priradiť mená k tváram (súbor `js/games/tvare-mena.js`) — Kto: isnopko-hub
  - tváre sú kreslené v kóde (SVG), v každom kole iné: účes, farba vlasov, okuliare, fúzy, oblečenie,
  - mená ľudí v jednom kole sa nezačínajú rovnakým písmenom, záľuby sa neopakujú,
  - 8 úrovní: 3 → 6 ľudí, od 3. úrovne aj otázka na záľubu, na najvyšších úrovniach mená navyše,
  - bez časového limitu, pri chybe sa dá skúsiť znova, na konci sa všetci ukážu ešte raz,
  - nový farebný motív `violet` (fialový) v `css/style.css`.
- [ ] **4.7** *Čo sa zmenilo?* – pridať ďalšie scény (kuchyňa, záhrada, dielňa, povala…) a úrovne podľa náročnosti — Kto:

## 5. Celá aplikácia (spoločné súbory – po dohode)

- [ ] **5.1** Nastavenia: väčšie / menšie písmo, zvuk zap./vyp. — Kto:
- [x] **5.2** Zvuky pri správnej odpovedi a na konci kola (jemné, vypínateľné) — Kto: isnopko-hub
  - spoločný zvukový modul `js/sound.js`, tlačidlo zvuku v hlavičke každej hry,
  - zvuky vo všetkých troch hrách, pri animácii kytice a pri ťuknutí na kvietok v záhrade,
  - záverečná melódia kola sa prehrá v spoločnom výsledkovom paneli (`App.resultPanel`),
  - novú hru ozvučíte volaním `App.sound.play('bead' | 'right' | 'wrong' | 'tap' | 'show' | 'cover' ...)`.
- [ ] **5.3** Možnosť vymazať postup a začať odznova (s potvrdením) — Kto:
- [ ] **5.4** Fungovanie bez internetu: písma sú teraz z internetu, offline sa použije náhradné písmo — Kto:
- [ ] **5.5** Pridanie na plochu mobilu ako aplikácia (ikona, PWA) — Kto:
- [ ] **5.6** Prehľad postupu (koľko kôl a hviezdičiek za týždeň či mesiac) — Kto:
- [x] **5.7** Grafická záhrada, v ktorej za každý deň tréningu pribudne kvietok — Kto: isnopko-hub
- [ ] **5.8** Motivačné ocenenia (napr. za 7 dní po sebe, 50 kôl, prvý rozkvitnutý kvietok) — Kto:
- [x] **5.9** Záhrada po mesiacoch, aby nenarástla priveľmi (súbor `js/garden.js`) — Kto: isnopko-hub
  - záhrada ukazuje len kvietky aktuálneho mesiaca (najviac 31, teda 5–6 záhonov),
  - staršie mesiace sa dajú pozrieť tlačidlami „‹ November“ / „December ›“,
  - na konci mesiaca sa kvietky zviažu do kytice, ktorá sa postaví na poličku
    (napr. „Kytica za november – 24 kvietkov“),
  - polička s kyticami sa dá spojiť s ocenením v úlohe 5.8,
  - na začiatku nového mesiaca sa kytica ukáže s animáciou na celú obrazovku,
  - neskôr možný doplnok: vzhľad záhrady podľa ročného obdobia.
- [x] **5.10** Testovacia konzola pre vývojárov (súbor `js/test-console.js`) — Kto: isnopko-hub
  - zapne sa adresou s `?test` na konci, napr. `index.html?test`, seniori ju nevidia,
  - tlačidlá: animácia kytice, simulácia nového mesiaca, ukážkové dáta, ±1 kolo dnes, vymazanie dát.

## 6. Testovanie

- [ ] **6.1** Vyskúšať na mobile s Androidom (Chrome) — Kto:
- [ ] **6.2** Vyskúšať na iPhone alebo iPade (Safari) — Kto:
- [ ] **6.3** Vyskúšať na počítači a pri zväčšenom písme v systéme — Kto:
- [ ] **6.4** Kontrola prístupnosti (kontrast, čítačka obrazovky, veľkosť tlačidiel) — Kto:
- [ ] **6.5** Vyskúšať so 2–3 skutočnými seniormi a zapísať, čo im robilo problém — Kto:

## 7. Zverejnenie

- [ ] **7.1** Zverejniť hru na internete (podľa rozhodnutia 2.3) — Kto:
- [ ] **7.2** Krátky `README.md`: čo to je, ako to spustiť, odkaz na hru — Kto:
- [ ] **7.3** Jednoduchý návod pre seniorov či rodinu, ako hru otvoriť — Kto:

---

## Poznámky a nápady

_Sem píšte čokoľvek, čo zatiaľ nie je úloha: nápady, postrehy od seniorov,
chyby, ktoré si niekto všimol._
- Vytvoriť graficky záhradu, kde budú pribúdať kvietky. → úloha 5.7
- Zvuky → úloha 5.2, motivačné ocenenia → úloha 5.8

-
