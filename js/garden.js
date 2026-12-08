/*
 * Záhrada: za každý deň tréningu v nej rastie jeden kvietok.
 * Deň so splneným denným cieľom = rozkvitnutý kvietok, inak púčik.
 * Záhrada ukazuje vždy jeden mesiac. Po skončení mesiaca sa jeho kvietky zviažu
 * do kytice, ktorá sa postaví na poličku.
 * Druh a farba kvietka sa odvodí z dátumu, takže daný deň má vždy ten istý kvietok.
 */
(function () {
  'use strict';

  var el = App.el;
  var plural = App.plural;
  var STATE_ID = 'zahrada';

  var W = 360;          // šírka scény v jednotkách SVG
  var TOP = 112;        // kde začína tráva pod plotom
  var ROW_H = 74;       // výška jedného záhonu
  var PER_ROW = 6;      // kvietkov v jednom záhone
  var SLOT_W = 56;

  var MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
  var MONTHS_IN = ['januári', 'februári', 'marci', 'apríli', 'máji', 'júni', 'júli', 'auguste', 'septembri', 'októbri', 'novembri', 'decembri'];
  // Tlmené keramické farby váz – každý mesiac iná.
  var VASES = ['#9FB4C7', '#D7B4B4', '#D9C58F', '#A9BBA0', '#B8AECB', '#D6B39A', '#9CB9B3', '#D8D0BC', '#A7B8CF', '#CDAA8A', '#C4A9B9', '#B3C2C9'];

  // Štýl botanickej ilustrácie: tlmené prírodné farby, obrys v tmavšom odtieni tej istej farby.
  var COLORS = [
    { petal: '#D9A0AC', edge: '#A86F7C', deep: '#C1838F' },   // staroružová
    { petal: '#E2BE6A', edge: '#AE8B3C', deep: '#CFA650' },   // okrová
    { petal: '#B6A8D0', edge: '#8676A6', deep: '#9E8FBE' },   // levanduľová
    { petal: '#E3B293', edge: '#B4826A', deep: '#D29C7C' },   // marhuľová
    { petal: '#A9BFD8', edge: '#7690AE', deep: '#8FA8C6' },   // holubia modrá
    { petal: '#BF6E68', edge: '#8F4A46', deep: '#A85A55' }    // vínová
  ];
  var STEM = '#6F8E62', LEAF = '#9DB58C', LEAF_EDGE = '#6F8E62';
  var KINDS = ['margarétka', 'kvietok', 'tulipán', 'slnečnica', 'levanduľa'];

  // Miesta pre kvety v kytici: najprv stred, potom okraje, aby aj malá kytica vyzerala pekne.
  var BOUQUET_SLOTS = [
    [0, -96], [-20, -86], [20, -86], [0, -118], [-32, -106], [32, -106], [-11, -74], [11, -74],
    [-44, -88], [44, -88], [-17, -124], [17, -124], [-34, -72], [34, -72], [0, -136], [-46, -112], [46, -112]
  ];

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }

  function cap(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function parseKey(key) {
    var p = key.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function dateLabel(key) {
    try {
      return cap(parseKey(key).toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' }));
    } catch (e) {
      return key;
    }
  }

  function currentMonth() { return App.dayKey(new Date()).slice(0, 7); }
  function monthIndex(month) { return +month.slice(5, 7) - 1; }
  function monthYear(month) { return +month.slice(0, 4); }

  // „november“, pri inom roku „november 2025“
  function monthName(month) {
    var name = MONTHS[monthIndex(month)];
    return monthYear(month) === new Date().getFullYear() ? name : name + ' ' + monthYear(month);
  }
  function monthIn(month) {
    var name = 'v ' + MONTHS_IN[monthIndex(month)];
    return monthYear(month) === new Date().getFullYear() ? name : name + ' ' + monthYear(month);
  }

  function countText(n) { return n + ' ' + plural(n, 'kvietok', 'kvietky', 'kvietkov'); }

  // Všetky dni s tréningom od najstaršieho, každý s vlastnosťami svojho kvietka.
  function collectPlants() {
    var activity = App.loadActivity();
    var today = App.dayKey(new Date());
    return Object.keys(activity).sort().filter(function (key) {
      return (activity[key] || {}).rounds > 0;
    }).map(function (key) {
      var h = hash(key);
      var rounds = activity[key].rounds;
      return {
        key: key,
        month: key.slice(0, 7),
        rounds: rounds,
        bloom: rounds >= App.dailyGoal,
        isToday: key === today,
        kind: h % KINDS.length,
        color: COLORS[(h >>> 4) % COLORS.length],
        flip: (h >>> 8) & 1,
        dx: ((h >>> 10) % 11) - 5,
        dy: ((h >>> 14) % 7) - 3,
        scale: 0.94 + ((h >>> 18) % 12) / 100,
        // každý kvietok sa kýve vo vetre trochu inak
        swayMs: 3200 + ((h >>> 21) % 18) * 100,
        swayDelay: -((h >>> 3) % 40) * 100
      };
    });
  }

  function inMonth(plants, month) {
    return plants.filter(function (p) { return p.month === month; });
  }

  // Skončené mesiace, v ktorých niečo vyrástlo – každý má svoju kyticu.
  function finishedMonths(plants) {
    var now = currentMonth(), seen = {}, list = [];
    plants.forEach(function (p) {
      if (p.month < now && !seen[p.month]) { seen[p.month] = true; list.push(p.month); }
    });
    return list;
  }

  /* ---------- Kreslenie kvietkov (pätka stonky je v bode 0,0) ---------- */

  // Tenká, mierne zakrivená stonka s dvoma úzkymi listami.
  function stem(height, flip) {
    var s = flip ? -1 : 1;
    return '<path d="M0 0Q' + (2 * s) + ' -' + (height / 2) + ' 0 -' + height + '" fill="none" stroke="' + STEM + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M0 -9C' + (-6 * s) + ' -10 ' + (-14 * s) + ' -15 ' + (-17 * s) + ' -22C' + (-9 * s) + ' -20 ' + (-3 * s) + ' -15 0 -9Z"' +
      ' fill="' + LEAF + '" stroke="' + LEAF_EDGE + '" stroke-width="0.7"/>' +
      '<path d="M0 -15C' + (5 * s) + ' -17 ' + (10 * s) + ' -22 ' + (12 * s) + ' -28C' + (6 * s) + ' -26 ' + (2 * s) + ' -21 0 -15Z"' +
      ' fill="' + LEAF + '" stroke="' + LEAF_EDGE + '" stroke-width="0.7" opacity="0.85"/>';
  }

  function ring(count, shape) {
    var out = '';
    for (var k = 0; k < count; k++) out += shape.replace('{r}', (360 / count) * k);
    return out;
  }

  // Hlavička kvetu; jej stred je približne v bode 0,-40.
  function flowerHead(p) {
    var c = p.color;
    switch (KINDS[p.kind]) {
      case 'margarétka':
        return '<g transform="translate(0 -40)">' +
          ring(14, '<path d="M0 -2C-1.8 -5 -1.8 -11 0 -13C1.8 -11 1.8 -5 0 -2Z" transform="rotate({r})" fill="#F7F3EA" stroke="#C9C1B1" stroke-width="0.6"/>') +
          '<circle r="3.6" fill="#D6A945" stroke="#A9822F" stroke-width="0.6"/></g>';
      case 'tulipán':
        // tri lupene: zadný tmavší, dva predné sa prekrývajú
        return '<path d="M0 -50C5 -46 7 -36 2 -29L-2 -29C-7 -36 -5 -46 0 -50Z" fill="' + c.deep + '" stroke="' + c.edge + '" stroke-width="0.7"/>' +
          '<path d="M-1 -28C-9 -30 -10 -40 -7 -47C-3 -44 0 -38 1 -28Z" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="0.7"/>' +
          '<path d="M1 -28C9 -30 10 -40 7 -47C3 -44 0 -38 -1 -28Z" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="0.7" opacity="0.92"/>';
      case 'slnečnica':
        return '<g transform="translate(0 -42)">' +
          ring(16, '<path d="M0 -5C-2.2 -8 -2 -13 0 -15C2 -13 2.2 -8 0 -5Z" transform="rotate({r})" fill="#DDB55A" stroke="#AE8B3C" stroke-width="0.6"/>') +
          '<circle r="6" fill="#6E5233" stroke="#4F3A24" stroke-width="0.6"/>' +
          '<circle r="3.5" fill="none" stroke="#8A6A45" stroke-width="0.6" stroke-dasharray="1 1.2"/></g>';
      case 'levanduľa':
        // drobné kvietky hustnúce k vrcholu klasu
        var bells = '';
        for (var i = 0; i < 9; i++) {
          var y = -22 - i * 3.2;
          var r = 2.6 - i * 0.12;
          bells += '<ellipse cx="' + (i % 2 ? 1.6 : -1.6) + '" cy="' + y + '" rx="' + r + '" ry="' + (r + 0.8) + '" fill="' +
            (i % 3 ? c.petal : c.deep) + '" stroke="' + c.edge + '" stroke-width="0.5"/>';
        }
        return bells;
      default:
        // divá ruža: päť zaoblených lupeňov, tyčinky v strede
        return '<g transform="translate(0 -40)">' +
          ring(5, '<path d="M0 -2C-6 -4 -8 -11 -4 -13C-2 -14 0 -12.5 0 -12.5C0 -12.5 2 -14 4 -13C8 -11 6 -4 0 -2Z" transform="rotate({r})" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="0.7"/>') +
          '<circle r="3.2" fill="#E6CF8A" stroke="#B89A4A" stroke-width="0.5"/>' +
          ring(8, '<circle cx="0" cy="-4.2" r="0.7" transform="rotate({r})" fill="#A9822F"/>') + '</g>';
    }
  }

  function budHead(p) {
    var c = p.color;
    return '<path d="M0 -26C-5 -30 -5 -39 0 -45C5 -39 5 -30 0 -26Z" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="0.7"/>' +
      '<path d="M0 -25C-4 -26 -6 -30 -5 -34C-3 -31 -1 -30 0 -29C1 -30 3 -31 5 -34C6 -30 4 -26 0 -25Z" fill="' + LEAF + '" stroke="' + LEAF_EDGE + '" stroke-width="0.6"/>';
  }

  function flowerSvg(p) {
    if (!p.bloom) return stem(26, p.flip) + budHead(p);
    var height = KINDS[p.kind] === 'slnečnica' ? 36 : KINDS[p.kind] === 'levanduľa' ? 48 : 33;
    return stem(height, p.flip) + flowerHead(p);
  }

  function plantDescription(p) {
    var rounds = p.rounds + ' ' + plural(p.rounds, 'kolo', 'kolá', 'kôl');
    var label = p.isToday ? 'Dnes' : dateLabel(p.key);
    if (p.bloom) return label + ': ' + rounds + '. ' + (p.isToday ? 'Dnešný kvietok rozkvitol.' : 'Kvietok rozkvitol.');
    var left = App.dailyGoal - p.rounds;
    if (p.isToday) {
      return label + ': ' + rounds + '. Ešte ' + left + ' ' + plural(left, 'kolo', 'kolá', 'kôl') + ' a púčik rozkvitne.';
    }
    return label + ': ' + rounds + '. Vyrástol púčik.';
  }

  function plantGroup(p, x, y, index, interactive) {
    var attrs = interactive
      ? ' class="plant' + (p.isToday ? ' is-today' : '') + '" data-key="' + p.key + '" role="button" tabindex="0" aria-label="' + plantDescription(p) + '"'
      : ' aria-hidden="true"';
    var delay = p.isToday ? 500 + Math.min(index, 20) * 50 : Math.min(index, 20) * 50;
    return '<g' + attrs + ' transform="translate(' + x + ' ' + y + ')">' +
      (interactive ? '<ellipse class="plant-pick" cx="0" cy="-24" rx="25" ry="31"/>' : '') +
      // dnešný kvietok má jemnú svetlú žiaru za korunou
      (p.isToday && interactive ? '<circle class="today-halo" cx="0" cy="-40" r="20" fill="url(#today-glow)"/>' : '') +
      '<ellipse cx="0" cy="1.5" rx="11" ry="2.5" fill="#5E4A36" opacity="0.18"/>' +
      '<g transform="scale(' + p.scale + ')"><g class="plant-grow" style="--d:' + delay + 'ms">' +
      '<g class="plant-sway" style="--sw:' + p.swayMs + 'ms;--sd:' + p.swayDelay + 'ms">' + flowerSvg(p) + '</g>' +
      '</g></g>' +
      '</g>';
  }

  function mound(x, y) {
    return '<ellipse cx="' + x + '" cy="' + (y - 1) + '" rx="9" ry="3" fill="#7F6750" opacity="0.6"/>';
  }

  function slotX(row, col) {
    return 30 + col * SLOT_W + (row % 2 ? 22 : 8);
  }

  /* ---------- Kytica vo váze (dno vázy je v bode 0,0) ---------- */

  function vase(color, empty) {
    var attrs = empty
      ? 'fill="none" stroke="#A9ADA6" stroke-width="1.2" stroke-dasharray="4 4"'
      : 'fill="' + color + '" stroke="#6B6A66" stroke-width="0.9" stroke-opacity="0.6"';
    return '<path d="M-17 -50C-17 -40 -27 -30 -26 -16C-25 -4 -14 0 0 0C14 0 25 -4 26 -16C27 -30 17 -40 17 -50Z" ' + attrs + '/>' +
      (empty ? '' :
        // tieň na pravej strane a jemný lesk – keramika
        '<path d="M8 -48C10 -38 20 -30 19 -16C18 -6 10 -1 2 0C14 0 25 -4 26 -16C27 -30 17 -40 17 -50Z" fill="#3E3A36" opacity="0.12"/>' +
        '<ellipse cx="0" cy="-50" rx="17" ry="3.5" fill="' + color + '" stroke="#6B6A66" stroke-width="0.9" stroke-opacity="0.6"/>' +
        '<ellipse cx="0" cy="-50" rx="13" ry="2.2" fill="#3E3A36" opacity="0.18"/>' +
        '<path d="M-14 -40Q-20 -30 -19 -18" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.35"/>');
  }

  var FLOWER_START_MS = 1000, FLOWER_STEP_MS = 120;

  // Ako dlho trvá animované skladanie kytice (kvôli načasovaniu textu v okne).
  function bouquetDuration(count) {
    return FLOWER_START_MS + Math.min(count, BOUQUET_SLOTS.length) * FLOWER_STEP_MS + 500;
  }

  // animated: vázy, listy a kvety sa postupne objavia (okno na konci mesiaca).
  function bouquetSvg(plants, month, animated) {
    var chosen = plants.filter(function (p) { return p.bloom; })
      .concat(plants.filter(function (p) { return !p.bloom; }))
      .slice(0, BOUQUET_SLOTS.length)
      .map(function (p, i) { return { p: p, order: i, x: BOUQUET_SLOTS[i][0], y: BOUQUET_SLOTS[i][1] }; })
      .sort(function (a, b) { return a.y - b.y; });

    var flowers = chosen.map(function (c) {
      var attrs = animated ? ' class="bq-flower" style="--d:' + (FLOWER_START_MS + c.order * FLOWER_STEP_MS) + 'ms"' : '';
      return '<g' + attrs + '>' +
        '<path d="M' + (c.x * 0.15) + ' -46Q' + (c.x * 0.5) + ' ' + ((c.y - 46) / 2) + ' ' + c.x + ' ' + (c.y + 6) +
        '" fill="none" stroke="' + STEM + '" stroke-width="1.4" stroke-linecap="round"/>' +
        '<g transform="translate(' + c.x + ' ' + (c.y + 38) + ')">' + (c.p.bloom ? flowerHead(c.p) : budHead(c.p)) + '</g></g>';
    }).join('');
    var leaves = chosen.length
      ? '<g' + (animated ? ' class="bq-leaves"' : '') + '>' +
        '<path d="M-4 -50C-16 -54 -30 -66 -38 -84C-24 -78 -12 -68 -4 -50Z" fill="' + LEAF + '" stroke="' + LEAF_EDGE + '" stroke-width="0.7"/>' +
        '<path d="M4 -50C16 -54 30 -66 38 -84C24 -78 12 -68 4 -50Z" fill="' + LEAF + '" stroke="' + LEAF_EDGE + '" stroke-width="0.7"/>' +
        '<path d="M-2 -50C-10 -60 -18 -78 -20 -100C-12 -86 -6 -70 -2 -50Z" fill="#8BA77B" stroke="' + LEAF_EDGE + '" stroke-width="0.6" opacity="0.9"/>' +
        '<path d="M2 -50C10 -60 18 -78 20 -100C12 -86 6 -70 2 -50Z" fill="#8BA77B" stroke="' + LEAF_EDGE + '" stroke-width="0.6" opacity="0.9"/></g>'
      : '';
    return '<svg viewBox="-62 -158 124 162" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      leaves + flowers +
      '<g' + (animated ? ' class="bq-vase"' : '') + '>' + vase(VASES[monthIndex(month)], !chosen.length) + '</g>' +
      '</svg>';
  }

  /* ---------- Okno na celú obrazovku: kytica za skončený mesiac ---------- */

  // opts.onShelf: po stlačení hlavného tlačidla (napr. otvoriť záhradu s poličkou)
  function showBouquetModal(plants, month, opts) {
    opts = opts || {};
    var old = document.querySelector('.bq-modal');
    if (old) old.remove();

    var bloomed = plants.filter(function (p) { return p.bloom; }).length;
    var end = bouquetDuration(plants.length);
    var art = el('div', { class: 'bq-art' });
    art.innerHTML = bouquetSvg(plants, month, true);

    var overlay;
    var lastFocus = document.activeElement;

    // Zvuky naladené na animáciu: váza, potom každý kvet o tón vyššie, nakoniec zvonkohra.
    var soundTimers = [];
    function soundAt(ms, name, o) {
      soundTimers.push(setTimeout(function () { sfx(name, o); }, ms));
    }
    soundAt(350, 'show');
    var shown = Math.min(plants.length, BOUQUET_SLOTS.length);
    for (var i = 0; i < shown; i++) {
      soundAt(FLOWER_START_MS + i * FLOWER_STEP_MS + 150, 'bead', { step: Math.floor(i * 8 / Math.max(shown, 1)) });
    }
    soundAt(end - 300, 'perfect');

    function close() {
      soundTimers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey);
      overlay.classList.add('is-closing');
      setTimeout(function () { overlay.remove(); }, 280);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(ev) { if (ev.key === 'Escape') close(); }

    var mainBtn = el('button', {
      class: 'btn btn-primary btn-big', type: 'button',
      text: opts.onShelf ? 'Postaviť kyticu na poličku' : 'Zavrieť',
      onclick: function () { close(); if (opts.onShelf) opts.onShelf(); }
    });
    var sheet = el('div', { class: 'bq-sheet', style: '--end:' + end + 'ms' }, [
      el('p', { class: 'bq-eyebrow', text: cap(monthName(month)) + ' sa skončil' }),
      el('h2', { id: 'bq-title', text: 'Uviazali sme vám kyticu!' }),
      art,
      el('p', {
        class: 'bq-text',
        text: 'Kytica za ' + monthName(month) + ': ' + countText(plants.length) +
          (bloomed ? ', z toho ' + bloomed + ' ' + plural(bloomed, 'rozkvitnutý', 'rozkvitnuté', 'rozkvitnutých') : '') +
          '. Každý kvietok je jeden deň, keď ste trénovali. Ďakujeme!'
      }),
      el('div', { class: 'bq-actions' }, [
        mainBtn,
        opts.onShelf ? el('button', { class: 'btn btn-secondary', type: 'button', text: 'Neskôr', onclick: close }) : null
      ])
    ]);
    overlay = el('div', { class: 'bq-modal', 'data-theme': 'green', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'bq-title' }, [sheet]);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    mainBtn.focus({ preventScroll: true });
  }

  // Na domovskej obrazovke: ak sa skončil mesiac a jeho kyticu ešte človek nevidel, ukáže ju.
  function checkNewBouquet(openShelf) {
    var all = collectPlants();
    var fresh = unseenBouquets(finishedMonths(all));
    if (!fresh.length) return false;
    var latest = fresh[fresh.length - 1];
    markSeen(fresh);
    showBouquetModal(inMonth(all, latest), latest, { onShelf: openShelf });
    return true;
  }

  /* ---------- Záhrada jedného mesiaca ---------- */

  function sceneSvg(plants) {
    var rows = Math.max(1, Math.ceil(plants.length / PER_ROW));
    var height = TOP + rows * ROW_H + 10;
    var out = '<svg viewBox="0 0 ' + W + ' ' + height + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#DCE7EA"/><stop offset="1" stop-color="#F3F0E6"/></linearGradient>' +
      '<linearGradient id="garden-lawn" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#B9C9A2"/><stop offset="1" stop-color="#A8BC92"/></linearGradient>' +
      '<radialGradient id="sun-soft"><stop offset="0" stop-color="#FBF1D3"/><stop offset="0.45" stop-color="#F6E7BC" stop-opacity="0.8"/>' +
      '<stop offset="1" stop-color="#F6E7BC" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="today-glow"><stop offset="0" stop-color="#FFF8E2" stop-opacity="0.95"/>' +
      '<stop offset="1" stop-color="#FFF8E2" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + height + '" fill="url(#garden-lawn)"/>' +
      '<rect width="' + W + '" height="' + (TOP - 6) + '" fill="url(#garden-sky)"/>' +
      // tlmené slnko bez lúčov a riedke oblaky
      '<circle class="sun-glow" cx="300" cy="36" r="34" fill="url(#sun-soft)"/>' +
      '<g class="cloud cloud-a" fill="#FFFFFF" opacity="0.7"><ellipse cx="70" cy="30" rx="34" ry="6"/><ellipse cx="92" cy="26" rx="18" ry="6"/></g>' +
      '<g class="cloud cloud-b" fill="#FFFFFF" opacity="0.55"><ellipse cx="196" cy="48" rx="26" ry="4.5"/></g>' +
      // vzdialené kopce a línia stromov
      '<path d="M0 78Q60 60 130 72T260 66T360 70V' + TOP + 'H0Z" fill="#C9D3BF"/>' +
      (function () {
        var trees = '';
        var xs = [14, 34, 58, 88, 112, 146, 176, 204, 236, 262, 292, 318, 344];
        xs.forEach(function (tx, k) {
          var h = 14 + ((k * 7) % 9);
          trees += '<ellipse cx="' + tx + '" cy="' + (86 - h / 2) + '" rx="' + (9 + (k % 3) * 2) + '" ry="' + h / 1.6 + '"/>';
        });
        return '<g fill="#9DAF8E" opacity="0.75">' + trees + '</g>';
      })() +
      '<path d="M0 90Q90 80 180 88T360 86V' + TOP + 'H0Z" fill="#AFC198"/>' +
      '<rect y="' + (TOP - 4) + '" width="' + W + '" height="6" fill="#A3B78C"/>';

    for (var r = 0; r < rows; r++) {
      var base = TOP + r * ROW_H + 60;
      out += '<rect x="8" y="' + (base - 8) + '" width="' + (W - 16) + '" height="17" rx="8.5" fill="#8C7158"/>' +
        '<rect x="14" y="' + (base - 6) + '" width="' + (W - 28) + '" height="4" rx="2" fill="#A0866B" opacity="0.8"/>';
    }

    var lastRow = rows - 1;
    for (var e = plants.length - lastRow * PER_ROW; e < PER_ROW; e++) {
      out += mound(slotX(lastRow, e), TOP + lastRow * ROW_H + 60);
    }

    plants.forEach(function (p, i) {
      var row = Math.floor(i / PER_ROW), col = i % PER_ROW;
      out += plantGroup(p, slotX(row, col) + p.dx, TOP + row * ROW_H + 60 + p.dy, i, true);
    });

    return out + '</svg>';
  }

  function miniSvg(plants) {
    var shown = plants.slice(-PER_ROW);
    var out = '<svg viewBox="0 0 ' + W + ' 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect y="58" width="' + W + '" height="22" fill="#B4C59E"/>' +
      '<rect x="8" y="58" width="' + (W - 16) + '" height="14" rx="7" fill="#8C7158"/>';
    for (var e = shown.length; e < PER_ROW; e++) out += mound(slotX(0, e), 66);
    shown.forEach(function (p, i) { out += plantGroup(p, slotX(0, i) + p.dx, 66, i, false); });
    return out + '</svg>';
  }

  function legendIcon(bloom) {
    var wrap = el('span', { class: 'legend-icon', 'aria-hidden': 'true' });
    wrap.innerHTML = '<svg viewBox="-22 -54 44 58">' + flowerSvg({ bloom: bloom, kind: 1, color: COLORS[0], flip: 0 }) + '</svg>';
    return wrap;
  }

  function summaryText(plants, month) {
    var n = plants.length;
    var when = month === currentMonth() ? 'Tento mesiac' : cap(monthIn(month));
    if (!n) return when + ' zatiaľ v záhrade nič nerastie.';
    var bloomed = plants.filter(function (p) { return p.bloom; }).length;
    return when + ' ' + plural(n, 'vyrástol', 'vyrástli', 'vyrástlo') + ' ' + countText(n) +
      (bloomed ? ', z toho ' + bloomed + ' ' + plural(bloomed, 'rozkvitnutý', 'rozkvitnuté', 'rozkvitnutých') + '.' : '.');
  }

  function todayText(plants) {
    var last = plants[plants.length - 1];
    if (!last || !last.isToday) return 'Dnes ste ešte nehrali. Jedno kolo zasadí nový kvietok.';
    if (last.bloom) return 'Dnešný kvietok už rozkvitol. Výborne!';
    var left = App.dailyGoal - last.rounds;
    return 'Dnešný púčik už rastie. Ešte ' + left + ' ' + plural(left, 'kolo', 'kolá', 'kôl') + ' a rozkvitne.';
  }

  // Kytice, ktoré človek ešte nevidel (mesiac sa medzitým skončil).
  function unseenBouquets(months) {
    var state = App.loadGameState(STATE_ID, { seen: [] });
    return months.filter(function (m) { return state.seen.indexOf(m) === -1; });
  }
  function markSeen(months) {
    var state = App.loadGameState(STATE_ID, { seen: [] });
    months.forEach(function (m) { if (state.seen.indexOf(m) === -1) state.seen.push(m); });
    App.saveGameState(STATE_ID, state);
  }

  function bouquetCard(plants, month, isNew) {
    var bloomed = plants.filter(function (p) { return p.bloom; }).length;
    return el('section', { class: 'bouquet-card' + (isNew ? ' is-new' : '') }, [
      isNew ? el('p', { class: 'bouquet-new', text: cap(monthName(month)) + ' sa skončil. Vaše kvietky sme zviazali do kytice!' }) : null,
      (function () {
        var wrap = el('div', { class: 'bouquet-big' });
        wrap.innerHTML = bouquetSvg(plants, month);
        return wrap;
      })(),
      el('h2', { text: 'Kytica za ' + monthName(month) }),
      el('p', {
        text: countText(plants.length) +
          (bloomed ? ', z toho ' + bloomed + ' ' + plural(bloomed, 'rozkvitnutý', 'rozkvitnuté', 'rozkvitnutých') : '') +
          '. Kytica stojí na poličke dole.'
      })
    ]);
  }

  function shelf(plants, months, onPick, activeMonth) {
    var list = el('ul', { class: 'shelf' });
    if (!months.length) {
      var item = el('li', { class: 'shelf-item shelf-empty' });
      var art = el('div', { class: 'shelf-art' });
      art.innerHTML = bouquetSvg([], currentMonth());
      item.appendChild(art);
      item.appendChild(el('div', { class: 'shelf-board', 'aria-hidden': 'true' }));
      list.appendChild(item);
    }
    months.slice().reverse().forEach(function (m) {
      var mp = inMonth(plants, m);
      var btn = el('button', {
        class: 'shelf-art' + (m === activeMonth ? ' is-active' : ''), type: 'button',
        'aria-label': 'Kytica za ' + monthName(m) + ', ' + countText(mp.length) + '. Ukázať záhradu z toho mesiaca.',
        onclick: function () { onPick(m); }
      });
      btn.innerHTML = bouquetSvg(mp, m);
      list.appendChild(el('li', { class: 'shelf-item' }, [
        btn,
        el('div', { class: 'shelf-board', 'aria-hidden': 'true' }),
        el('span', { class: 'shelf-label', text: cap(monthName(m)) }),
        el('span', { class: 'shelf-count', text: countText(mp.length) })
      ]));
    });
    // Doska poličky nech ide cez celú šírku, aj keď v poslednom rade nie sú tri kytice.
    while (list.children.length % 3) {
      var spacer = el('div', { class: 'shelf-art' });
      spacer.innerHTML = bouquetSvg([], currentMonth());
      list.appendChild(el('li', { class: 'shelf-item shelf-filler', 'aria-hidden': 'true' }, [
        spacer,
        el('div', { class: 'shelf-board' }),
        el('span', { class: 'shelf-label', text: ' ' }),
        el('span', { class: 'shelf-count', text: ' ' })
      ]));
    }
    return el('section', { class: 'shelf-wrap', 'aria-labelledby': 'shelf-title' }, [
      el('h2', { id: 'shelf-title', class: 'section-title', text: 'Polička s kyticami' }),
      el('p', {
        class: 'shelf-note',
        text: months.length
          ? 'Ťuknite na kyticu a uvidíte záhradu z toho mesiaca.'
          : 'Na konci mesiaca sa vaše kvietky zviažu do kytice a postavíme ju sem na poličku.'
      }),
      list
    ]);
  }

  function mount(container, api, opts) {
    var all = collectPlants();
    var now = currentMonth();
    var finished = finishedMonths(all);
    var months = finished.concat([now]);
    var shown = now;

    function render() {
      container.textContent = '';
      var plants = inMonth(all, shown);
      var isNow = shown === now;
      var pos = months.indexOf(shown);
      var prev = months[pos - 1], next = months[pos + 1];

      var prevBtn = el('button', {
        class: 'btn btn-secondary', type: 'button', text: '‹ ' + (prev ? cap(monthName(prev)) : 'Skôr nič'),
        onclick: function () { go(prev); }
      });
      var nextBtn = el('button', {
        class: 'btn btn-secondary', type: 'button', text: (next ? cap(monthName(next)) : 'Ďalej nič') + ' ›',
        onclick: function () { go(next); }
      });
      prevBtn.disabled = !prev;
      nextBtn.disabled = !next;
      var nav = el('nav', { class: 'month-nav', 'aria-label': 'Výber mesiaca' }, [
        el('h2', { class: 'month-title', text: cap(monthName(shown)) + (isNow ? ' – tento mesiac' : '') }),
        el('div', { class: 'month-buttons' }, [prevBtn, nextBtn])
      ]);

      var scene = el('div', { class: 'garden-scene' });
      scene.innerHTML = sceneSvg(plants);
      var info = el('p', {
        class: 'garden-info', 'aria-live': 'polite',
        text: plants.length ? 'Ťuknite na kvietok a uvidíte, kedy ste ho zasadili.' : todayText(plants)
      });
      var picked = null;
      Array.prototype.forEach.call(scene.querySelectorAll('.plant'), function (node) {
        function pick() {
          if (picked) picked.classList.remove('is-picked');
          picked = node;
          sfx('tap');
          node.classList.add('is-picked');
          info.textContent = node.getAttribute('aria-label');
        }
        node.addEventListener('click', pick);
        node.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); }
        });
      });

      var parts = [nav];
      parts.push(el('p', { class: 'garden-summary', text: summaryText(plants, shown) }));
      parts.push(el('p', {
        class: 'garden-today',
        text: isNow ? todayText(plants) : 'Tento mesiac je už za nami. Jeho kvietky sú v kytici na poličke.'
      }));
      parts.push(scene, info);
      if (!isNow) parts.push(bouquetCard(plants, shown, false));
      parts.push(shelf(all, finished, go, isNow ? null : shown));
      parts.push(el('ul', { class: 'garden-legend' }, [
        el('li', {}, [legendIcon(true), el('span', { text: 'Rozkvitnutý kvietok: v ten deň ste odohrali aspoň ' + App.dailyGoal + ' kolá.' })]),
        el('li', {}, [legendIcon(false), el('span', { text: 'Púčik: v ten deň ste odohrali 1 alebo 2 kolá.' })])
      ]));
      parts.push(el('div', { class: 'actions' }, [
        isNow ? null : el('button', { class: 'btn btn-secondary', type: 'button', text: 'Späť na tento mesiac', onclick: function () { go(now); } }),
        el('button', { class: 'btn btn-primary btn-big', type: 'button', text: 'Ísť hrať', onclick: api.goHome })
      ]));
      parts.forEach(function (n) { container.appendChild(n); });
    }

    function go(month) {
      if (!month) return;
      shown = month;
      render();
      window.scrollTo(0, 0);
    }

    render();
    if (opts && opts.focusShelf) {
      var shelfEl = container.querySelector('.shelf-wrap');
      if (shelfEl) setTimeout(function () { shelfEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 200);
    }
  }

  function homeCard(open) {
    var all = collectPlants();
    var now = currentMonth();
    var plants = inMonth(all, now);
    var fresh = unseenBouquets(finishedMonths(all));
    var mini = el('div', { class: 'garden-mini' });
    mini.innerHTML = miniSvg(plants);
    return el('section', { class: 'garden-card', 'data-theme': 'green', 'aria-labelledby': 'garden-title' }, [
      el('div', { class: 'garden-card-head' }, [
        el('h2', { id: 'garden-title', text: 'Moja záhrada' }),
        el('span', { class: 'garden-count', text: cap(monthIn(now)) + ': ' + countText(plants.length) })
      ]),
      mini,
      el('p', {
        text: fresh.length
          ? 'Na poličke pribudla kytica za ' + monthName(fresh[fresh.length - 1]) + '! Pozrite sa na ňu.'
          : todayText(plants)
      }),
      el('button', { class: 'btn btn-primary btn-big', type: 'button', text: 'Pozrieť záhradu', onclick: open })
    ]);
  }

  // Ukážková kytica pre testovaciu konzolu: posledný skončený mesiac, inak vymyslené kvietky.
  function demoBouquet() {
    var all = collectPlants();
    var done = finishedMonths(all);
    if (done.length) {
      var m = done[done.length - 1];
      showBouquetModal(inMonth(all, m), m);
      return;
    }
    var d = new Date();
    var prev = App.dayKey(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7);
    var fake = [];
    for (var i = 1; i <= 24; i++) {
      var key = prev + '-' + (i < 10 ? '0' : '') + i;
      var h = hash(key);
      fake.push({ key: key, month: prev, rounds: 3, bloom: i % 5 !== 0, kind: h % KINDS.length, color: COLORS[(h >>> 4) % COLORS.length] });
    }
    showBouquetModal(fake, prev);
  }

  function resetSeen() { App.saveGameState(STATE_ID, { seen: [] }); }

  App.garden = {
    mount: mount,
    homeCard: homeCard,
    checkNewBouquet: checkNewBouquet,
    demoBouquet: demoBouquet,
    resetSeen: resetSeen
  };
})();
