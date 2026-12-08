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
  var VASES = ['#8DB9E3', '#E9A3B8', '#F2CE5C', '#9CCB86', '#C7B2F0', '#F3A983', '#7FC4B8', '#E8E2C6', '#A6C8F0', '#F0B37E', '#D9A1C8', '#BFD8E8'];

  var COLORS = [
    { petal: '#F4A7BE', edge: '#A33C62' },
    { petal: '#F6CF4E', edge: '#8A5A00' },
    { petal: '#C7B2F0', edge: '#5B3FA0' },
    { petal: '#F7A982', edge: '#A3471F' },
    { petal: '#9CC7EE', edge: '#22598A' },
    { petal: '#E8625A', edge: '#8E1F1A' }
  ];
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

  function stem(height, flip) {
    var s = flip ? -1 : 1;
    return '<path d="M0 0V-' + height + '" stroke="#3F8A4E" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M0 -10c' + (-10 * s) + ' -1 ' + (-15 * s) + ' -8 ' + (-14 * s) + ' -15c' + (7 * s) + ' 0 ' + (13 * s) + ' 5 ' + (14 * s) + ' 15z"' +
      ' fill="#7DB56E" stroke="#2F6E40" stroke-width="1.2" stroke-linejoin="round"/>';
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
          ring(10, '<ellipse cx="0" cy="-8.5" rx="3.6" ry="8" transform="rotate({r})" fill="#FFFFFF" stroke="#8A95A0" stroke-width="1"/>') +
          '<circle r="5.5" fill="#F2C230" stroke="#8A5A00" stroke-width="1.2"/></g>';
      case 'tulipán':
        return '<path d="M-10 -47L-5 -40L0 -49L5 -40L10 -47Q12 -30 0 -27Q-12 -30 -10 -47Z" fill="' + c.petal +
          '" stroke="' + c.edge + '" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M0 -29V-41" stroke="' + c.edge + '" stroke-width="1" opacity="0.5"/>';
      case 'slnečnica':
        return '<g transform="translate(0 -42)">' +
          ring(14, '<ellipse cx="0" cy="-10.5" rx="3.4" ry="7" transform="rotate({r})" fill="#F6CF4E" stroke="#8A5A00" stroke-width="1"/>') +
          '<circle r="7" fill="#7A4B22" stroke="#4A2C12" stroke-width="1.2"/>' +
          '<circle cx="-2" cy="-2" r="1" fill="#A9733F"/><circle cx="2.5" cy="1" r="1" fill="#A9733F"/><circle cx="-1" cy="3" r="1" fill="#A9733F"/></g>';
      case 'levanduľa':
        var bells = '';
        for (var i = 0; i < 6; i++) {
          bells += '<ellipse cx="' + (i % 2 ? 3 : -3) + '" cy="' + (-24 - i * 4.6) + '" rx="3.4" ry="4.2" fill="' +
            c.petal + '" stroke="' + c.edge + '" stroke-width="1"/>';
        }
        return bells;
      default:
        return '<g transform="translate(0 -40)">' +
          ring(5, '<circle cx="0" cy="-8" r="7" transform="rotate({r})" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="1.5"/>') +
          '<circle r="5" fill="#E0A100" stroke="#8A5A00" stroke-width="1"/></g>';
    }
  }

  function budHead(p) {
    var c = p.color;
    return '<path d="M0 -26C-7 -30 -6 -40 0 -47C6 -40 7 -30 0 -26Z" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="1.5"/>' +
      '<path d="M0 -25C-6 -26 -8 -31 -6 -35L0 -30L6 -35C8 -31 6 -26 0 -25Z" fill="#7DB56E" stroke="#2F6E40" stroke-width="1.1" stroke-linejoin="round"/>';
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
      '<ellipse cx="0" cy="1.5" rx="12" ry="3" fill="#5C4128" opacity="0.25"/>' +
      '<g transform="scale(' + p.scale + ')"><g class="plant-grow" style="--d:' + delay + 'ms">' +
      '<g class="plant-sway" style="--sw:' + p.swayMs + 'ms;--sd:' + p.swayDelay + 'ms">' + flowerSvg(p) + '</g>' +
      '</g></g>' +
      (p.isToday && interactive ? todaySparks() : '') +
      '</g>';
  }

  // Hviezdičky, ktoré žiaria okolo dnešného kvietka.
  function todaySparks() {
    return [[-20, -46, 0], [19, -54, 700], [16, -18, 1400]].map(function (s) {
      return '<g transform="translate(' + s[0] + ' ' + s[1] + ')"><path class="garden-spark" style="--d:' + s[2] + 'ms"' +
        ' d="M0 -5L1.3 -1.3L5 0L1.3 1.3L0 5L-1.3 1.3L-5 0L-1.3 -1.3Z" fill="#F6C945" stroke="#C48A00" stroke-width="0.6"/></g>';
    }).join('');
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Motýľ letí po slučke nad záhradou (SVG animateMotion), krídla mávajú.
  function butterfly(path, durS, colors, delayS) {
    return '<g class="butterfly">' +
      '<animateMotion path="' + path + '" dur="' + durS + 's" begin="' + (delayS || 0) + 's" repeatCount="indefinite" rotate="auto"/>' +
      '<g transform="rotate(90) scale(1.8)">' +
      '<g class="wing wing-l"><ellipse cx="-5" cy="-3" rx="5" ry="4" fill="' + colors[0] + '" stroke="' + colors[1] + '" stroke-width="0.8"/>' +
      '<ellipse cx="-4" cy="3" rx="3.5" ry="3" fill="' + colors[0] + '" stroke="' + colors[1] + '" stroke-width="0.8"/></g>' +
      '<g class="wing wing-r"><ellipse cx="5" cy="-3" rx="5" ry="4" fill="' + colors[0] + '" stroke="' + colors[1] + '" stroke-width="0.8"/>' +
      '<ellipse cx="4" cy="3" rx="3.5" ry="3" fill="' + colors[0] + '" stroke="' + colors[1] + '" stroke-width="0.8"/></g>' +
      '<ellipse rx="1.3" ry="5.5" fill="#3A2A1E"/>' +
      '<path d="M-0.5 -5Q-2 -8 -3 -9M0.5 -5Q2 -8 3 -9" fill="none" stroke="#3A2A1E" stroke-width="0.6"/>' +
      '</g></g>';
  }

  function mound(x, y) {
    return '<ellipse cx="' + x + '" cy="' + (y - 1) + '" rx="10" ry="4" fill="#8E6A45"/>';
  }

  function slotX(row, col) {
    return 30 + col * SLOT_W + (row % 2 ? 22 : 8);
  }

  /* ---------- Kytica vo váze (dno vázy je v bode 0,0) ---------- */

  function vase(color, empty) {
    var attrs = empty
      ? 'fill="none" stroke="#9AA5A0" stroke-width="2" stroke-dasharray="5 4"'
      : 'fill="' + color + '" stroke="#1E2B3A" stroke-width="2"';
    return '<path d="M-17 -50C-17 -40 -27 -30 -26 -16C-25 -4 -14 0 0 0C14 0 25 -4 26 -16C27 -30 17 -40 17 -50Z" ' + attrs + '/>' +
      (empty ? '' :
        '<ellipse cx="0" cy="-50" rx="17" ry="4" fill="' + color + '" stroke="#1E2B3A" stroke-width="2"/>' +
        '<path d="M-24 -24Q0 -15 24 -24" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.65"/>' +
        '<path d="M-13 -42Q-19 -32 -18 -20" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.5"/>');
  }

  var SPARKS = [[-54, -132], [52, -140], [-58, -62], [56, -58], [-40, -146], [44, -30], [-48, -18], [0, -152]];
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
        '" fill="none" stroke="#3F8A4E" stroke-width="2.2" stroke-linecap="round"/>' +
        '<g transform="translate(' + c.x + ' ' + (c.y + 38) + ')">' + (c.p.bloom ? flowerHead(c.p) : budHead(c.p)) + '</g></g>';
    }).join('');
    var leaves = chosen.length
      ? '<g' + (animated ? ' class="bq-leaves"' : '') + '>' +
        '<path d="M-4 -52C-22 -54 -34 -66 -36 -78C-22 -74 -10 -66 -4 -52Z" fill="#7DB56E" stroke="#2F6E40" stroke-width="1.2"/>' +
        '<path d="M4 -52C22 -54 34 -66 36 -78C22 -74 10 -66 4 -52Z" fill="#7DB56E" stroke="#2F6E40" stroke-width="1.2"/></g>'
      : '';
    var sparks = '';
    if (animated && chosen.length) {
      var start = bouquetDuration(chosen.length) - 300;
      SPARKS.forEach(function (s, i) {
        sparks += '<g transform="translate(' + s[0] + ' ' + s[1] + ')"><path class="bq-spark" style="--d:' + (start + i * 180) + 'ms"' +
          ' d="M0 -7L1.8 -1.8L7 0L1.8 1.8L0 7L-1.8 1.8L-7 0L-1.8 -1.8Z" fill="#F6C945" stroke="#C48A00" stroke-width="0.8"/></g>';
      });
    }
    return '<svg viewBox="-62 -158 124 162" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      leaves + flowers +
      '<g' + (animated ? ' class="bq-vase"' : '') + '>' + vase(VASES[monthIndex(month)], !chosen.length) + '</g>' +
      sparks + '</svg>';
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
      '<stop offset="0" stop-color="#CDE6F6"/><stop offset="1" stop-color="#EEF6EA"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + height + '" fill="#A6D38D"/>' +
      '<rect width="' + W + '" height="' + (TOP - 6) + '" fill="url(#garden-sky)"/>' +
      // slnko s pomaly sa otáčajúcimi lúčmi
      '<g class="sun-rays" stroke="#F6C945" stroke-width="3" stroke-linecap="round">' +
      (function () {
        var rays = '';
        for (var k = 0; k < 12; k++) {
          var a = k * Math.PI / 6;
          rays += '<line x1="' + (306 + Math.cos(a) * 25).toFixed(1) + '" y1="' + (38 + Math.sin(a) * 25).toFixed(1) +
            '" x2="' + (306 + Math.cos(a) * 32).toFixed(1) + '" y2="' + (38 + Math.sin(a) * 32).toFixed(1) + '"/>';
        }
        return rays;
      })() + '</g>' +
      '<circle class="sun-glow" cx="306" cy="38" r="27" fill="#F8D66B" opacity="0.35"/><circle cx="306" cy="38" r="19" fill="#F6C945"/>' +
      // mraky sa pomaly posúvajú
      '<g class="cloud cloud-a" fill="#FFFFFF"><ellipse cx="70" cy="34" rx="26" ry="10"/><ellipse cx="88" cy="28" rx="16" ry="11"/></g>' +
      '<g class="cloud cloud-b" fill="#FFFFFF"><ellipse cx="190" cy="50" rx="20" ry="8"/><ellipse cx="203" cy="45" rx="12" ry="8"/></g>' +
      '<path d="M0 92Q70 58 150 84T300 76T360 80V' + TOP + 'H0Z" fill="#BEDFA6"/>';

    out += '<g fill="#FFFFFF" stroke="#B8C4BE" stroke-width="1.2">' +
      '<rect x="0" y="84" width="' + W + '" height="6" rx="2"/><rect x="0" y="100" width="' + W + '" height="6" rx="2"/>';
    for (var fx = 4; fx < W; fx += 22) {
      out += '<path d="M' + fx + ' ' + (TOP - 2) + 'V80L' + (fx + 6) + ' 73L' + (fx + 12) + ' 80V' + (TOP - 2) + 'Z"/>';
    }
    out += '</g><rect y="' + (TOP - 4) + '" width="' + W + '" height="6" fill="#8FC676"/>';

    for (var r = 0; r < rows; r++) {
      var base = TOP + r * ROW_H + 60;
      out += '<rect x="8" y="' + (base - 9) + '" width="' + (W - 16) + '" height="20" rx="10" fill="#A97C52"/>' +
        '<rect x="14" y="' + (base - 7) + '" width="' + (W - 28) + '" height="5" rx="2.5" fill="#BE936A"/>';
    }

    var lastRow = rows - 1;
    for (var e = plants.length - lastRow * PER_ROW; e < PER_ROW; e++) {
      out += mound(slotX(lastRow, e), TOP + lastRow * ROW_H + 60);
    }

    plants.forEach(function (p, i) {
      var row = Math.floor(i / PER_ROW), col = i % PER_ROW;
      out += plantGroup(p, slotX(row, col) + p.dx, TOP + row * ROW_H + 60 + p.dy, i, true);
    });

    // Motýle prilákajú až rozkvitnuté kvietky: prvý od 1 kvietka, druhý od 10.
    var bloomed = plants.filter(function (p) { return p.bloom; }).length;
    if (bloomed && !reducedMotion()) {
      var low = Math.min(height - 30, TOP + 60);
      out += butterfly('M40 ' + (low - 10) + 'C100 ' + (TOP - 30) + ' 170 ' + (low + 20) + ' 230 ' + (TOP - 5) +
        'S340 ' + (TOP - 40) + ' 310 ' + low + 'S150 ' + (low + 10) + ' 40 ' + (low - 10) + 'Z', 22, ['#F6A04D', '#9A4300']);
      if (bloomed >= 10) {
        out += butterfly('M320 ' + (TOP + 20) + 'C250 ' + (TOP - 40) + ' 160 ' + (TOP + 40) + ' 90 ' + (TOP - 10) +
          'S20 ' + (TOP + 50) + ' 120 ' + (TOP + 70) + 'S300 ' + (TOP + 60) + ' 320 ' + (TOP + 20) + 'Z', 27, ['#9CC7EE', '#22598A'], 4);
      }
    }
    return out + '</svg>';
  }

  function miniSvg(plants) {
    var shown = plants.slice(-PER_ROW);
    var out = '<svg viewBox="0 0 ' + W + ' 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect y="58" width="' + W + '" height="22" fill="#A6D38D"/>' +
      '<rect x="8" y="57" width="' + (W - 16) + '" height="16" rx="8" fill="#A97C52"/>';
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
          // kvietok poskočí (animácia sa spustí znova aj pri opakovanom ťuknutí)
          var grow = node.querySelector('.plant-grow');
          grow.classList.remove('hop');
          void grow.getBoundingClientRect();
          grow.classList.add('hop');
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
