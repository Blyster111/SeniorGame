/*
 * Hra „Nákupný zoznam“: zapamätať si 5 vecí zo zoznamu a potom ich v obchode vybrať.
 * Na vyšších úrovniach je medzi zoznamom a obchodom krátka počtová úloha (oneskorené vybavenie)
 * a zoznam sa ukáže len slovami, bez obrázkov.
 */
(function () {
  'use strict';

  var GAME_ID = 'nakupny-zoznam';
  var el = App.el;
  var IMG_DIR = 'img/nakup/';

  // emoji = náhrada, keby sa obrázok nenačítal
  var ITEMS = [
    { id: 'chlieb', name: 'chlieb', emoji: '🍞' },
    { id: 'rozky', name: 'rožky', emoji: '🥐' },
    { id: 'mlieko', name: 'mlieko', emoji: '🥛' },
    { id: 'vajicka', name: 'vajíčka', emoji: '🥚' },
    { id: 'maslo', name: 'maslo', emoji: '🧈' },
    { id: 'syr', name: 'syr', emoji: '🧀' },
    { id: 'jogurt', name: 'jogurt', emoji: '🥣' },
    { id: 'jablka', name: 'jablká', emoji: '🍎' },
    { id: 'banany', name: 'banány', emoji: '🍌' },
    { id: 'citrony', name: 'citróny', emoji: '🍋' },
    { id: 'hrozno', name: 'hrozno', emoji: '🍇' },
    { id: 'mrkva', name: 'mrkva', emoji: '🥕' },
    { id: 'zemiaky', name: 'zemiaky', emoji: '🥔' },
    { id: 'paradajky', name: 'paradajky', emoji: '🍅' },
    { id: 'cibula', name: 'cibuľa', emoji: '🧅' },
    { id: 'uhorky', name: 'uhorky', emoji: '🥒' },
    { id: 'kava', name: 'káva', emoji: '☕' },
    { id: 'caj', name: 'čaj', emoji: '🍵' },
    { id: 'cukor', name: 'cukor', emoji: '🍬' },
    { id: 'med', name: 'med', emoji: '🍯' }
  ];

  var LIST_SIZE = 5;

  // choices = koľko vecí je v obchode, pause = počtová úloha pred obchodom, words = zoznam bez obrázkov
  var LEVELS = [
    { choices: 10, pause: false, words: false },
    { choices: 12, pause: false, words: false },
    { choices: 12, pause: true, words: false },
    { choices: 15, pause: true, words: false },
    { choices: 15, pause: true, words: true },
    { choices: 20, pause: true, words: true }
  ];

  var DEFAULT_STATE = { level: 1, window: [], totalStars: 0, rounds: 0 };

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }
  function rand(n) { return Math.floor(Math.random() * n); }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rand(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function clampLevel(level) {
    return Math.min(LEVELS.length, Math.max(1, level | 0 || DEFAULT_STATE.level));
  }

  function itemPicture(item) {
    var box = el('span', { class: 'item-pic', 'aria-hidden': 'true' });
    var img = el('img', { src: IMG_DIR + item.id + '.png', alt: '', draggable: 'false' });
    img.addEventListener('error', function () {
      box.textContent = item.emoji;
      box.classList.add('is-emoji');
    });
    box.appendChild(img);
    return box;
  }

  // Jednoduchý príklad na sčítanie; dve nesprávne možnosti blízko správnej.
  function makeSum() {
    var a = 2 + rand(7), b = 2 + rand(7);
    var right = a + b;
    var opts = [right];
    while (opts.length < 3) {
      var o = right + (rand(2) ? 1 : -1) * (1 + rand(2));
      if (o > 0 && opts.indexOf(o) === -1) opts.push(o);
    }
    return { a: a, b: b, right: right, options: opts.sort(function (x, y) { return x - y; }) };
  }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = clampLevel(state.level);
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var stage = el('div', { class: 'shop-stage' });
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    var actions = el('div', { class: 'actions' });
    var resultBox = el('div');
    [instruction, stage, feedback, actions, resultBox].forEach(function (n) { container.appendChild(n); });

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function updateStatus() { api.setStatus(state.level, LEVELS.length, state.totalStars); }

    function setActions(buttons) {
      actions.textContent = '';
      buttons.forEach(function (b) { actions.appendChild(b); });
      actions.hidden = !buttons.length;
    }

    function button(text, cls, onclick) {
      return el('button', { class: 'btn ' + cls, type: 'button', text: text, onclick: onclick });
    }

    function startRound() {
      clearTimers();
      var cfg = LEVELS[state.level - 1];
      var list = shuffle(ITEMS).slice(0, LIST_SIZE);
      var others = shuffle(ITEMS.filter(function (it) { return list.indexOf(it) === -1; }));
      round = {
        cfg: cfg,
        list: list,
        shop: shuffle(list.concat(others.slice(0, cfg.choices - LIST_SIZE))),
        basket: [],
        looks: 0
      };
      resultBox.textContent = '';
      updateStatus();
      showList();
    }

    function showList() {
      var r = round;
      r.looks++;
      sfx('show');
      instruction.textContent = 'Zapamätajte si, čo treba kúpiť. Nikam sa neponáhľajte.';
      feedback.textContent = '';
      var items = el('ol', { class: 'shop-list' + (r.cfg.words ? ' words-only' : '') });
      r.list.forEach(function (item, i) {
        items.appendChild(el('li', { style: '--i:' + i }, [
          r.cfg.words ? null : itemPicture(item),
          el('span', { class: 'shop-list-name', text: item.name })
        ]));
      });
      stage.textContent = '';
      stage.appendChild(el('div', { class: 'note-paper' }, [
        el('h2', { class: 'note-title', text: 'Nákupný zoznam' }),
        items
      ]));
      setActions([button('Mám to zapamätané', 'btn-primary btn-big', hideList)]);
    }

    function hideList() {
      sfx('cover');
      if (round.cfg.pause && round.looks === 1) showPause();
      else showShop();
    }

    // Krátka úloha medzi zoznamom a obchodom: pamäť musí vydržať aj chvíľku rozptýlenia.
    function showPause() {
      var sum = makeSum();
      instruction.textContent = 'Cestou do obchodu ešte rýchly príklad:';
      stage.textContent = '';
      var answers = el('div', { class: 'sum-answers' });
      sum.options.forEach(function (n) {
        answers.appendChild(el('button', {
          class: 'btn btn-secondary sum-answer', type: 'button', text: String(n),
          onclick: function () {
            var ok = n === sum.right;
            sfx(ok ? 'right' : 'tap', { step: 2 });
            Array.prototype.forEach.call(answers.children, function (b) { b.disabled = true; });
            feedback.className = 'feedback ok';
            feedback.textContent = ok ? 'Správne! A teraz rovno do obchodu.' : 'Výsledok je ' + sum.right + '. Nevadí, ideme do obchodu.';
            later(function () { feedback.textContent = ''; showShop(); }, 1500);
          }
        }));
      });
      stage.appendChild(el('div', { class: 'sum-card' }, [
        el('div', { class: 'sum-question', text: sum.a + ' + ' + sum.b + ' = ?' }),
        answers
      ]));
      setActions([]);
    }

    function showShop() {
      var r = round;
      instruction.textContent = 'Ste v obchode. Ťuknite na veci, ktoré boli na zozname.';
      feedback.className = 'feedback';
      feedback.textContent = '';
      var shelf = el('div', { class: 'shelf', role: 'group', 'aria-label': 'Regál v obchode' });
      r.tiles = {};
      r.shop.forEach(function (item) {
        var tile = el('button', {
          class: 'shelf-item' + (r.basket.indexOf(item) !== -1 ? ' in-basket' : ''), type: 'button',
          'aria-pressed': r.basket.indexOf(item) !== -1 ? 'true' : 'false',
          onclick: function () { toggle(item); }
        }, [itemPicture(item), el('span', { class: 'shelf-name', text: item.name })]);
        r.tiles[item.id] = tile;
        shelf.appendChild(tile);
      });
      r.counter = el('div', { class: 'basket-count', 'aria-live': 'polite' });
      stage.textContent = '';
      stage.appendChild(shelf);
      stage.appendChild(r.counter);
      r.payBtn = button('Zaplatiť', 'btn-primary btn-big', check);
      setActions([
        r.payBtn,
        button('Pozrieť zoznam znova (−1 hviezdička)', 'btn-secondary', showList)
      ]);
      updateBasket();
    }

    function toggle(item) {
      var r = round;
      var i = r.basket.indexOf(item);
      if (i === -1) {
        if (r.basket.length >= LIST_SIZE) {
          feedback.className = 'feedback';
          feedback.textContent = 'Košík je plný. Ak chcete niečo vymeniť, najprv ťuknite na vec v košíku.';
          return;
        }
        r.basket.push(item);
        sfx('bead', { step: r.basket.length - 1 });
      } else {
        r.basket.splice(i, 1);
        sfx('remove');
      }
      feedback.textContent = '';
      var tile = r.tiles[item.id];
      var inBasket = r.basket.indexOf(item) !== -1;
      tile.classList.toggle('in-basket', inBasket);
      tile.setAttribute('aria-pressed', inBasket ? 'true' : 'false');
      updateBasket();
    }

    function updateBasket() {
      var r = round;
      var n = r.basket.length;
      r.counter.textContent = 'V košíku: ' + n + ' z ' + LIST_SIZE;
      r.payBtn.disabled = n !== LIST_SIZE;
      if (n === LIST_SIZE) {
        feedback.className = 'feedback ok';
        feedback.textContent = 'Košík je plný. Stlačte Zaplatiť.';
      }
    }

    function check() {
      var r = round;
      var correct = r.basket.filter(function (it) { return r.list.indexOf(it) !== -1; }).length;
      var replays = r.looks - 1;

      r.shop.forEach(function (item) {
        var tile = r.tiles[item.id];
        var onList = r.list.indexOf(item) !== -1;
        var picked = r.basket.indexOf(item) !== -1;
        tile.disabled = true;
        if (picked && onList) tile.classList.add('is-right');
        else if (picked) tile.classList.add('is-wrong');
        else if (onList) tile.classList.add('is-missed');
        else tile.classList.add('is-dim');
      });
      sfx(correct === LIST_SIZE ? 'right' : 'tap', { step: 4 });
      setActions([]);
      feedback.textContent = '';
      instruction.textContent = correct === LIST_SIZE
        ? 'Všetko ste nakúpili podľa zoznamu!'
        : 'Zelené ste kúpili správne, prerušované boli na zozname.';

      var base = correct === LIST_SIZE ? 3 : correct >= LIST_SIZE - 1 ? 2 : 1;
      var stars = Math.max(1, base - replays);
      state.totalStars += stars;
      state.rounds++;
      var change = App.adaptLevel(state, stars >= 2, LEVELS.length);
      App.saveGameState(GAME_ID, state);
      updateStatus();

      var listNode = el('ul', { class: 'result-list' });
      r.list.forEach(function (it) {
        var got = r.basket.indexOf(it) !== -1;
        listNode.appendChild(el('li', { class: got ? 'got' : 'missed', text: (got ? '✓ ' : '○ ') + it.name }));
      });

      later(function () {
        var panel = App.resultPanel({
          stars: stars,
          body: [
            el('div', { class: 'result-label', text: 'Správne nakúpené: ' + correct + ' z ' + LIST_SIZE + '. Na zozname bolo:' }),
            listNode
          ],
          note: App.levelNote(change, state.level, stars === 3 ? 'Nič ste nezabudli. Výborná pamäť!' : ''),
          onNext: startRound
        });
        resultBox.appendChild(panel.node);
        later(function () { panel.node.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 400);
      }, 900);
    }

    startRound();
    return clearTimers;
  }

  App.registerGame({
    id: GAME_ID,
    title: 'Nákupný zoznam',
    description: 'Zapamätajte si, čo treba kúpiť, a potom to v obchode vyberte z regála.',
    theme: 'sun',
    preview:
      '<svg viewBox="0 0 100 100">' +
      '<rect x="18" y="6" width="64" height="88" rx="6" fill="#FFFDF4" stroke="currentColor" stroke-width="3"/>' +
      '<path d="M30 30H72M30 48H72M30 66H72" stroke="currentColor" stroke-opacity="0.25" stroke-width="2"/>' +
      '<path d="M28 25l4 4 7-8M28 43l4 4 7-8" fill="none" stroke="#2F6E40" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M44 26H68M44 44H64M30 62H62" stroke="#1E2B3A" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="36" y="2" width="28" height="10" rx="3" fill="currentColor"/>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
