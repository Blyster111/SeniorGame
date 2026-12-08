/*
 * Záhrada: za každý deň tréningu v nej rastie jeden kvietok.
 * Deň so splneným denným cieľom = rozkvitnutý kvietok, inak púčik.
 * Druh a farba kvietka sa odvodí z dátumu, takže daný deň má vždy ten istý kvietok.
 */
(function () {
  'use strict';

  var el = App.el;
  var plural = App.plural;

  var W = 360;          // šírka scény v jednotkách SVG
  var TOP = 112;        // kde začína tráva pod plotom
  var ROW_H = 74;       // výška jedného záhonu
  var PER_ROW = 6;      // kvietkov v jednom záhone
  var SLOT_W = 56;

  var COLORS = [
    { petal: '#F4A7BE', edge: '#A33C62', name: 'ružový' },
    { petal: '#F6CF4E', edge: '#8A5A00', name: 'žltý' },
    { petal: '#C7B2F0', edge: '#5B3FA0', name: 'fialový' },
    { petal: '#F7A982', edge: '#A3471F', name: 'oranžový' },
    { petal: '#9CC7EE', edge: '#22598A', name: 'modrý' },
    { petal: '#E8625A', edge: '#8E1F1A', name: 'červený' }
  ];
  var KINDS = ['margarétka', 'kvietok', 'tulipán', 'slnečnica', 'levanduľa'];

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
    var text;
    try {
      text = parseKey(key).toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) {
      text = key;
    }
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Zoznam dní s tréningom od najstaršieho, každý s vlastnosťami svojho kvietka.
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
        rounds: rounds,
        bloom: rounds >= App.dailyGoal,
        isToday: key === today,
        kind: h % KINDS.length,
        color: COLORS[(h >>> 4) % COLORS.length],
        flip: (h >>> 8) & 1,
        dx: ((h >>> 10) % 11) - 5,
        dy: ((h >>> 14) % 7) - 3,
        scale: 0.94 + ((h >>> 18) % 12) / 100
      };
    });
  }

  /* ---------- Kreslenie kvietkov (pätka stonky je v bode 0,0) ---------- */

  function stem(height, flip) {
    var s = flip ? -1 : 1;
    return '<path d="M0 0V-' + height + '" stroke="#3F8A4E" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M0 -10c' + (-10 * s) + ' -1 ' + (-15 * s) + ' -8 ' + (-14 * s) + ' -15c' + (7 * s) + ' 0 ' + (13 * s) + ' 5 ' + (14 * s) + ' 15z"' +
      ' fill="#7DB56E" stroke="#2F6E40" stroke-width="1.2" stroke-linejoin="round"/>';
  }

  function ring(count, dist, shape) {
    var out = '';
    for (var k = 0; k < count; k++) {
      out += shape.replace('{r}', (360 / count) * k).replace('{d}', dist);
    }
    return out;
  }

  function flowerHead(p) {
    var c = p.color;
    switch (KINDS[p.kind]) {
      case 'margarétka':
        return '<g transform="translate(0 -40)">' +
          ring(10, 0, '<ellipse cx="0" cy="-8.5" rx="3.6" ry="8" transform="rotate({r})" fill="#FFFFFF" stroke="#8A95A0" stroke-width="1"/>') +
          '<circle r="5.5" fill="#F2C230" stroke="#8A5A00" stroke-width="1.2"/></g>';
      case 'tulipán':
        return '<path d="M-10 -47L-5 -40L0 -49L5 -40L10 -47Q12 -30 0 -27Q-12 -30 -10 -47Z" fill="' + c.petal +
          '" stroke="' + c.edge + '" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M0 -29V-41" stroke="' + c.edge + '" stroke-width="1" opacity="0.5"/>';
      case 'slnečnica':
        return '<g transform="translate(0 -42)">' +
          ring(14, 0, '<ellipse cx="0" cy="-10.5" rx="3.4" ry="7" transform="rotate({r})" fill="#F6CF4E" stroke="#8A5A00" stroke-width="1"/>') +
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
          ring(5, 0, '<circle cx="0" cy="-8" r="7" transform="rotate({r})" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="1.5"/>') +
          '<circle r="5" fill="#E0A100" stroke="#8A5A00" stroke-width="1"/></g>';
    }
  }

  function flowerSvg(p) {
    if (!p.bloom) {
      var c = p.color;
      return stem(26, p.flip) +
        '<path d="M0 -26C-7 -30 -6 -40 0 -47C6 -40 7 -30 0 -26Z" fill="' + c.petal + '" stroke="' + c.edge + '" stroke-width="1.5"/>' +
        '<path d="M0 -25C-6 -26 -8 -31 -6 -35L0 -30L6 -35C8 -31 6 -26 0 -25Z" fill="#7DB56E" stroke="#2F6E40" stroke-width="1.1" stroke-linejoin="round"/>';
    }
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
      '<g transform="scale(' + p.scale + ')"><g class="plant-grow" style="--d:' + delay + 'ms">' + flowerSvg(p) + '</g></g>' +
      '</g>';
  }

  function mound(x, y) {
    return '<ellipse cx="' + x + '" cy="' + (y - 1) + '" rx="10" ry="4" fill="#8E6A45"/>';
  }

  function slotX(row, col) {
    return 30 + col * SLOT_W + (row % 2 ? 22 : 8);
  }

  /* ---------- Celá záhrada ---------- */

  function sceneSvg(plants) {
    var rows = Math.max(1, Math.ceil(plants.length / PER_ROW));
    var height = TOP + rows * ROW_H + 10;
    var out = '<svg viewBox="0 0 ' + W + ' ' + height + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#CDE6F6"/><stop offset="1" stop-color="#EEF6EA"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + height + '" fill="#A6D38D"/>' +
      '<rect width="' + W + '" height="' + (TOP - 6) + '" fill="url(#garden-sky)"/>' +
      // slnko a mraky
      '<circle cx="306" cy="38" r="27" fill="#F8D66B" opacity="0.35"/><circle cx="306" cy="38" r="19" fill="#F6C945"/>' +
      '<g fill="#FFFFFF"><ellipse cx="70" cy="34" rx="26" ry="10"/><ellipse cx="88" cy="28" rx="16" ry="11"/>' +
      '<ellipse cx="190" cy="50" rx="20" ry="8"/><ellipse cx="203" cy="45" rx="12" ry="8"/></g>' +
      // kopce
      '<path d="M0 92Q70 58 150 84T300 76T360 80V' + TOP + 'H0Z" fill="#BEDFA6"/>';

    // plot
    out += '<g fill="#FFFFFF" stroke="#B8C4BE" stroke-width="1.2">' +
      '<rect x="0" y="84" width="' + W + '" height="6" rx="2"/><rect x="0" y="100" width="' + W + '" height="6" rx="2"/>';
    for (var fx = 4; fx < W; fx += 22) {
      out += '<path d="M' + fx + ' ' + (TOP - 2) + 'V80L' + (fx + 6) + ' 73L' + (fx + 12) + ' 80V' + (TOP - 2) + 'Z"/>';
    }
    out += '</g>';
    out += '<rect y="' + (TOP - 4) + '" width="' + W + '" height="6" fill="#8FC676"/>';

    // záhony
    for (var r = 0; r < rows; r++) {
      var base = TOP + r * ROW_H + 60;
      out += '<rect x="8" y="' + (base - 9) + '" width="' + (W - 16) + '" height="20" rx="10" fill="#A97C52"/>' +
        '<rect x="14" y="' + (base - 7) + '" width="' + (W - 28) + '" height="5" rx="2.5" fill="#BE936A"/>';
    }

    // prázdne miesta v poslednom záhone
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

  // Malý pruh záhrady na domovskú obrazovku: posledných pár kvietkov.
  function miniSvg(plants) {
    var shown = plants.slice(-PER_ROW);
    var out = '<svg viewBox="0 0 ' + W + ' 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect y="58" width="' + W + '" height="22" fill="#A6D38D"/>' +
      '<rect x="8" y="57" width="' + (W - 16) + '" height="16" rx="8" fill="#A97C52"/>';
    for (var e = shown.length; e < PER_ROW; e++) out += mound(slotX(0, e), 66);
    shown.forEach(function (p, i) {
      out += plantGroup(p, slotX(0, i) + p.dx, 66, i, false);
    });
    return out + '</svg>';
  }

  function legendIcon(bloom) {
    var sample = { bloom: bloom, kind: 1, color: COLORS[0], flip: 0 };
    return el('span', { class: 'legend-icon', 'aria-hidden': 'true' }, [
      (function () {
        var wrap = el('span');
        wrap.innerHTML = '<svg viewBox="-22 -54 44 58">' + flowerSvg(sample) + '</svg>';
        return wrap.firstChild;
      })()
    ]);
  }

  function summaryText(plants) {
    var n = plants.length;
    if (!n) return 'Vaša záhrada je zatiaľ prázdna.';
    var bloomed = plants.filter(function (p) { return p.bloom; }).length;
    return 'V záhrade rastie ' + n + ' ' + plural(n, 'kvietok', 'kvietky', 'kvietkov') +
      (bloomed ? ', z toho ' + bloomed + ' ' + plural(bloomed, 'rozkvitnutý', 'rozkvitnuté', 'rozkvitnutých') + '.' : '.');
  }

  function todayText(plants) {
    var last = plants[plants.length - 1];
    if (!last || !last.isToday) return 'Dnes ste ešte nehrali. Jedno kolo zasadí nový kvietok.';
    if (last.bloom) return 'Dnešný kvietok už rozkvitol. Výborne!';
    var left = App.dailyGoal - last.rounds;
    return 'Dnešný púčik už rastie. Ešte ' + left + ' ' + plural(left, 'kolo', 'kolá', 'kôl') + ' a rozkvitne.';
  }

  function mount(container, api) {
    var plants = collectPlants();

    var scene = el('div', { class: 'garden-scene' });
    scene.innerHTML = sceneSvg(plants);

    var info = el('p', { class: 'garden-info', 'aria-live': 'polite',
      text: plants.length ? 'Ťuknite na kvietok a uvidíte, kedy ste ho zasadili.' : todayText(plants) });

    var picked = null;
    function pick(node) {
      if (picked) picked.classList.remove('is-picked');
      picked = node;
      node.classList.add('is-picked');
      info.textContent = node.getAttribute('aria-label');
    }
    Array.prototype.forEach.call(scene.querySelectorAll('.plant'), function (node) {
      node.addEventListener('click', function () { pick(node); });
      node.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(node); }
      });
    });

    [
      el('p', { class: 'garden-summary', text: summaryText(plants) }),
      el('p', { class: 'garden-today', text: plants.length ? todayText(plants) : 'Za každý deň, keď si zahráte, tu vyrastie kvietok.' }),
      scene,
      info,
      el('ul', { class: 'garden-legend' }, [
        el('li', {}, [legendIcon(true), el('span', { text: 'Rozkvitnutý kvietok: v ten deň ste odohrali aspoň ' + App.dailyGoal + ' kolá.' })]),
        el('li', {}, [legendIcon(false), el('span', { text: 'Púčik: v ten deň ste odohrali 1 alebo 2 kolá.' })])
      ]),
      el('div', { class: 'actions' }, [
        el('button', { class: 'btn btn-primary btn-big', type: 'button', text: 'Ísť hrať', onclick: api.goHome })
      ])
    ].forEach(function (n) { container.appendChild(n); });

    // Dnešný kvietok nech je hneď vidieť, aj keď je záhrada dlhá.
    var todayNode = scene.querySelector('.plant.is-today');
    if (todayNode && plants.length > PER_ROW * 2) {
      setTimeout(function () { todayNode.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
    }
  }

  function homeCard(open) {
    var plants = collectPlants();
    var n = plants.length;
    var mini = el('div', { class: 'garden-mini' });
    mini.innerHTML = miniSvg(plants);
    return el('section', { class: 'garden-card', 'data-theme': 'green', 'aria-labelledby': 'garden-title' }, [
      el('div', { class: 'garden-card-head' }, [
        el('h2', { id: 'garden-title', text: 'Moja záhrada' }),
        el('span', { class: 'garden-count', text: n + ' ' + plural(n, 'kvietok', 'kvietky', 'kvietkov') })
      ]),
      mini,
      el('p', { text: todayText(plants) }),
      el('button', { class: 'btn btn-primary btn-big', type: 'button', text: 'Pozrieť záhradu', onclick: open })
    ]);
  }

  App.garden = { mount: mount, homeCard: homeCard };
})();
