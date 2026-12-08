/*
 * Testovacia konzola pre nás vývojárov – seniori ju nevidia.
 * Zapne sa otvorením adresy s ?test na konci (napr. index.html?test) a ostane zapnutá,
 * kým ju v konzole nevypneme. Je samostatná: vlastné štýly, nič iné od nej nezávisí.
 */
(function () {
  'use strict';

  var FLAG = 'trening-pamati.test';
  var on = /[?&#]test\b/.test(location.search + location.hash);
  try {
    if (on) localStorage.setItem(FLAG, '1');
    else on = localStorage.getItem(FLAG) === '1';
  } catch (e) { /* bez úložiska ostane konzola len pre túto návštevu */ }
  if (!on) return;

  var el = App.el;

  var CSS =
    '.tc-toggle{position:fixed;right:12px;bottom:12px;z-index:200;min-height:48px;padding:8px 16px;border:0;border-radius:999px;' +
    'background:#1E2B3A;color:#fff;font:inherit;font-size:.8rem;font-weight:800;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer}' +
    '.tc-panel{position:fixed;left:0;right:0;bottom:0;z-index:201;max-height:82vh;overflow-y:auto;padding:14px 16px 20px;' +
    'background:#1E2B3A;color:#fff;border-radius:20px 20px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.35);font-size:.8rem}' +
    '.tc-panel h2{font-size:1rem;margin:0;color:#fff}.tc-panel h3{font-size:.75rem;text-transform:uppercase;letter-spacing:.06em;' +
    'color:#9FB3C8;margin:14px 0 6px}.tc-head{display:flex;justify-content:space-between;align-items:center;gap:8px}' +
    '.tc-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tc-panel button{min-height:44px;padding:8px 10px;border:0;' +
    'border-radius:10px;background:#2F4257;color:#fff;font:inherit;font-weight:700;text-align:left;cursor:pointer}' +
    '.tc-panel button:active{background:#3F5670}.tc-panel button.tc-danger{background:#6B2A24}.tc-panel button.tc-close{' +
    'background:#fff;color:#1E2B3A;text-align:center}.tc-status{margin:8px 0 0;padding:8px 10px;background:#0E1620;' +
    'border-radius:10px;font-family:Consolas,monospace;font-size:.72rem;white-space:pre-wrap;line-height:1.4}' +
    '.tc-msg{min-height:1.2em;margin:8px 0 0;color:#F6C945;font-weight:700}' +
    '@media (max-width:420px){.tc-grid{grid-template-columns:1fr}}';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(date) { return App.dayKey(date); }

  function data() { return App.loadData(); }
  function save(all) { App.saveData(all); }

  function todayKey() { return keyOf(new Date()); }

  // Vymyslené dni: predminulý a minulý mesiac + tento mesiac do dneška.
  function seedDemo() {
    var now = new Date();
    var act = {};
    for (var back = 2; back >= 0; back--) {
      var first = new Date(now.getFullYear(), now.getMonth() - back, 1);
      var last = back === 0 ? now.getDate() : new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      for (var d = 1; d <= last; d++) {
        // predminulý mesiac riedko, minulý takmer každý deň
        var skip = back === 2 ? d % 3 !== 1 && d % 4 !== 0 : back === 1 ? d % 7 === 0 : false;
        if (skip) continue;
        var key = first.getFullYear() + '-' + pad(first.getMonth() + 1) + '-' + pad(d);
        act[key] = { rounds: d % 6 === 0 ? 2 : 3, stars: 6 };
      }
    }
    act[todayKey()] = { rounds: 2, stars: 4 };
    var all = data();
    all.activity = act;
    save(all);
    App.garden.resetSeen();
  }

  function changeToday(delta) {
    var all = data();
    all.activity = all.activity || {};
    var k = todayKey();
    var day = all.activity[k] || { rounds: 0, stars: 0 };
    day.rounds = Math.max(0, day.rounds + delta);
    if (day.rounds) all.activity[k] = day; else delete all.activity[k];
    save(all);
  }

  function status() {
    var act = data().activity || {};
    var keys = Object.keys(act).filter(function (k) { return act[k].rounds > 0; }).sort();
    var months = {};
    keys.forEach(function (k) { months[k.slice(0, 7)] = (months[k.slice(0, 7)] || 0) + 1; });
    var seen = App.loadGameState('zahrada', { seen: [] }).seen;
    var today = (act[todayKey()] || {}).rounds || 0;
    return 'Dnes (' + todayKey() + '): ' + today + ' ' + App.plural(today, 'kolo', 'kolá', 'kôl') + '\n' +
      'Dní s tréningom: ' + keys.length + '\n' +
      'Po mesiacoch: ' + (Object.keys(months).map(function (m) { return m + ' → ' + months[m]; }).join(', ') || '–') + '\n' +
      'Videné kytice: ' + (seen.join(', ') || '–');
  }

  var panel, statusEl, msgEl;

  function refresh(message) {
    statusEl.textContent = status();
    msgEl.textContent = message || '';
  }

  function action(label, fn, cls) {
    return el('button', {
      type: 'button', class: cls || '', text: label,
      onclick: function () {
        var message = fn();
        if (panel.isConnected) refresh(message);
      }
    });
  }

  function hidePanel() { panel.hidden = true; }

  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    statusEl = el('div', { class: 'tc-status' });
    msgEl = el('p', { class: 'tc-msg', 'aria-live': 'polite' });

    panel = el('section', { class: 'tc-panel', 'aria-label': 'Testovacia konzola', hidden: '' }, [
      el('div', { class: 'tc-head' }, [
        el('h2', { text: 'Testovacia konzola' }),
        el('button', { type: 'button', class: 'tc-close', text: 'Zavrieť', onclick: hidePanel })
      ]),

      el('h3', { text: 'Kytica a záhrada' }),
      el('div', { class: 'tc-grid' }, [
        action('Ukázať animáciu kytice', function () {
          hidePanel();
          App.garden.demoBouquet();
        }),
        action('Simulovať nový mesiac (kytica sa ukáže sama)', function () {
          App.garden.resetSeen();
          hidePanel();
          App.goHome();
          return document.querySelector('.bq-modal') ? '' : 'Nie je žiadny skončený mesiac – najprv naplňte ukážkové dáta.';
        })
      ]),

      el('h3', { text: 'Dáta' }),
      el('div', { class: 'tc-grid' }, [
        action('Naplniť ukážkové dáta (3 mesiace)', function () {
          if (!confirm('Prepísať uložené dni ukážkovými dátami?')) return '';
          seedDemo();
          App.goHome();
          return 'Ukážkové dáta sú uložené.';
        }),
        action('+1 kolo dnes', function () { changeToday(1); App.goHome(); return 'Pridané kolo.'; }),
        action('−1 kolo dnes', function () { changeToday(-1); App.goHome(); return 'Ubraté kolo.'; }),
        action('Vymazať všetky dáta', function () {
          if (!confirm('Naozaj vymazať všetky uložené dáta (postup, hviezdičky, záhradu)?')) return '';
          save({});
          App.goHome();
          return 'Všetko je vymazané.';
        }, 'tc-danger')
      ]),

      el('h3', { text: 'Stav' }),
      statusEl,
      msgEl,

      el('h3', { text: 'Konzola' }),
      el('div', { class: 'tc-grid' }, [
        action('Vypnúť testovací režim', function () {
          try { localStorage.removeItem(FLAG); } catch (e) { /* nič */ }
          panel.remove();
          toggle.remove();
          return '';
        }, 'tc-danger')
      ])
    ]);

    var toggle = el('button', {
      type: 'button', class: 'tc-toggle', text: 'Test',
      'aria-label': 'Otvoriť testovaciu konzolu',
      onclick: function () {
        panel.hidden = !panel.hidden;
        if (!panel.hidden) refresh();
      }
    });

    document.body.appendChild(panel);
    document.body.appendChild(toggle);
  }

  build();
})();
