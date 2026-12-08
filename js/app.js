/*
 * Jadro appky: register hier, domovská obrazovka, ukladanie postupu, spoločné prvky hier.
 * Hra je objekt { id, title, description, theme, preview, levels, mount(container, api) -> unmount() }.
 * Zámerne bez ES modulov, aby appka fungovala aj otvorená priamo zo súboru (file://).
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'trening-pamati.v1';
  var WORDMARK = ['P', 'A', 'M', 'Ä', 'Ť'];
  var WEEKDAYS = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
  var DAILY_GOAL = 3;
  var ADAPT_WINDOW = 5;
  var ADAPT_MIN_ROUNDS = 4;
  var games = [];
  var root = null;
  var unmountCurrent = null;

  function loadAll() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveAll(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Súkromný režim alebo plné úložisko: hra pokračuje bez ukladania.
    }
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function svg(markup, cls) {
    var wrap = el('span', { class: cls, 'aria-hidden': 'true' });
    wrap.innerHTML = markup;
    return wrap;
  }

  // 1 kolo, 2–4 kolá, 5 kôl
  function plural(n, one, few, many) {
    if (n === 1) return one;
    if (n >= 2 && n <= 4) return few;
    return many;
  }

  function dayKey(date) {
    var m = date.getMonth() + 1, d = date.getDate();
    return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }

  function clearScreen() {
    if (unmountCurrent) {
      unmountCurrent();
      unmountCurrent = null;
    }
    root.textContent = '';
    window.scrollTo(0, 0);
  }

  function greeting() {
    var h = new Date().getHours();
    if (h < 10) return 'Dobré ráno!';
    if (h < 18) return 'Dobrý deň!';
    return 'Dobrý večer!';
  }

  function todayLabel() {
    try {
      return new Date().toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) {
      return '';
    }
  }

  function collectStats() {
    var all = loadAll();
    var activity = all.activity || {};
    var stars = 0, rounds = 0;
    games.forEach(function (g) {
      var s = (all.games || {})[g.id] || {};
      stars += s.totalStars || 0;
      rounds += s.rounds || 0;
    });

    var now = new Date();
    var todayKey = dayKey(now);
    var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
    var week = WEEKDAYS.map(function (label, i) {
      var day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      var key = dayKey(day);
      return {
        label: label,
        rounds: (activity[key] || {}).rounds || 0,
        isToday: key === todayKey,
        isFuture: key > todayKey
      };
    });

    return {
      stars: stars,
      rounds: rounds,
      today: (activity[todayKey] || {}).rounds || 0,
      days: Object.keys(activity).length,
      weekDays: week.filter(function (d) { return d.rounds > 0; }).length,
      week: week
    };
  }

  function goalRing(done, goal) {
    var r = 15.9, c = 2 * Math.PI * r;
    var part = Math.min(done, goal) / goal;
    var reached = done >= goal;
    return svg(
      '<svg viewBox="0 0 40 40">' +
      '<circle cx="20" cy="20" r="' + r + '" fill="none" stroke="var(--ring-track)" stroke-width="5"/>' +
      '<circle cx="20" cy="20" r="' + r + '" fill="none" stroke="var(--ring)" stroke-width="5" stroke-linecap="round"' +
      ' stroke-dasharray="' + (c * part) + ' ' + c + '" transform="rotate(-90 20 20)"/>' +
      (reached
        ? '<path d="M13 20.5l4.5 4.5L27 15.5" fill="none" stroke="var(--ring)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
        : '') +
      '</svg>',
      'ring' + (reached ? ' ring-done' : '')
    );
  }

  var FLOWER =
    '<svg viewBox="0 0 40 40"><g transform="translate(20 20.5)">' +
    [0, 72, 144, 216, 288].map(function (r) {
      return '<path d="M0 -2C-8 -5 -11 -14 -6 -17C-3 -18.5 0 -16.5 0 -16.5C0 -16.5 3 -18.5 6 -17C11 -14 8 -5 0 -2Z"' +
        ' transform="rotate(' + r + ')" fill="#D9A0AC" stroke="#A86F7C" stroke-width="0.9"/>';
    }).join('') +
    '<circle r="4.2" fill="#E6CF8A" stroke="#B89A4A" stroke-width="0.7"/></g></svg>';
  var SPROUT =
    '<svg viewBox="0 0 40 40"><path d="M20 33Q21 26 20 19" fill="none" stroke="#6F8E62" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M20 24C15 24 11 20 10 14C15 15 19 18 20 24ZM20 20C21 15 25 11 31 11C30 16 26 20 20 20Z" fill="#9DB58C" stroke="#6F8E62" stroke-width="0.8"/></svg>';

  function weekCard(stats) {
    var row = el('ol', { class: 'week' });
    stats.week.forEach(function (d) {
      var state = d.rounds >= DAILY_GOAL ? 'full' : d.rounds > 0 ? 'some' : d.isFuture ? 'future' : 'empty';
      var desc = d.rounds >= DAILY_GOAL ? 'cieľ splnený'
        : d.rounds > 0 ? d.rounds + ' ' + plural(d.rounds, 'kolo', 'kolá', 'kôl')
        : 'bez tréningu';
      var mark = state === 'full' ? svg(FLOWER, 'day-mark')
        : state === 'some' ? svg(SPROUT, 'day-mark')
        : el('span', { class: 'day-mark day-empty', 'aria-hidden': 'true' });
      row.appendChild(el('li', {
        class: 'day day-' + state + (d.isToday ? ' day-today' : ''),
        'aria-label': d.label + (d.isToday ? ' (dnes)' : '') + ': ' + (d.isFuture ? 'ešte len príde' : desc)
      }, [mark, el('span', { class: 'day-label', text: d.label })]));
    });

    var left = DAILY_GOAL - stats.today;
    var message = stats.today === 0
      ? 'Dnes ste ešte netrénovali. Stačia ' + DAILY_GOAL + ' kolá a rozkvitne ďalší kvietok.'
      : left > 0
        ? 'Ešte ' + left + ' ' + plural(left, 'kolo', 'kolá', 'kôl') + ' a dnešný kvietok rozkvitne.'
        : 'Dnešný cieľ je splnený. Výborná práca!';

    return el('section', { class: 'week-card', 'aria-labelledby': 'week-title' }, [
      el('div', { class: 'week-head' }, [
        el('h2', { id: 'week-title', text: 'Tento týždeň' }),
        el('span', {
          class: 'week-count',
          text: stats.weekDays + ' ' + plural(stats.weekDays, 'deň', 'dni', 'dní') + ' tréningu'
        })
      ]),
      row,
      el('p', { class: 'week-message', text: message })
    ]);
  }

  function topbar(stats) {
    var wordmark = el('div', { class: 'wordmark', role: 'img', 'aria-label': 'Pamäť' });
    WORDMARK.forEach(function (letter, i) {
      wordmark.appendChild(el('span', { 'aria-hidden': 'true', style: '--i:' + i, text: letter }));
    });
    var goalDone = stats.today >= DAILY_GOAL;
    return el('header', { class: 'topbar' }, [
      el('div', { class: 'topbar-inner' }, [
        wordmark,
        el('div', { class: 'topbar-stats' }, [
          el('div', { class: 'stat', 'aria-label': 'Hviezdičky spolu: ' + stats.stars }, [
            el('span', { class: 'stat-icon', 'aria-hidden': 'true', text: '★' }),
            el('span', { class: 'stat-value', text: String(stats.stars) })
          ]),
          el('div', {
            class: 'stat stat-goal' + (goalDone ? ' is-done' : ''),
            'aria-label': 'Dnešný cieľ: ' + Math.min(stats.today, DAILY_GOAL) + ' z ' + DAILY_GOAL + ' kôl'
          }, [
            goalRing(stats.today, DAILY_GOAL),
            el('span', { class: 'stat-text', 'aria-hidden': 'true' }, [
              el('span', { class: 'stat-small', text: 'Dnes' }),
              el('span', { class: 'stat-value', text: Math.min(stats.today, DAILY_GOAL) + ' z ' + DAILY_GOAL })
            ])
          ])
        ])
      ])
    ]);
  }

  function levelMeter(game, state) {
    if (!state.rounds) {
      return el('p', { class: 'game-card-meta', text: 'Zatiaľ ste nehrali. Skúste prvé kolo!' });
    }
    var level = Math.min(game.levels, Math.max(1, state.level || 1));
    var bar = el('div', { class: 'level-bar', 'aria-hidden': 'true', style: '--levels:' + game.levels });
    for (var i = 1; i <= game.levels; i++) {
      bar.appendChild(el('span', { class: i <= level ? 'on' : '' }));
    }
    return el('div', { class: 'game-card-meta' }, [
      el('div', { class: 'meta-row' }, [
        el('span', { text: 'Úroveň ' + level + ' z ' + game.levels }),
        el('span', { class: 'meta-stars', text: '★ ' + (state.totalStars || 0) })
      ]),
      bar
    ]);
  }

  function showHome() {
    clearScreen();
    document.body.removeAttribute('data-theme');
    var stats = collectStats();

    var cards = games.map(function (game) {
      var state = App.loadGameState(game.id, {});
      var preview = el('div', { class: 'game-preview', 'aria-hidden': 'true' });
      preview.innerHTML = game.preview || '';
      return el('section', { class: 'game-card', 'data-theme': game.theme }, [
        preview,
        el('div', { class: 'game-card-text' }, [
          el('h3', { text: game.title }),
          el('p', { text: game.description })
        ]),
        levelMeter(game, state),
        el('button', {
          class: 'btn btn-primary btn-big', type: 'button', text: state.rounds ? 'Pokračovať' : 'Hrať',
          'aria-label': (state.rounds ? 'Pokračovať v hre ' : 'Hrať hru ') + game.title,
          onclick: function () { startGame(game.id); }
        })
      ]);
    });

    root.appendChild(topbar(stats));
    root.appendChild(el('div', { class: 'screen home' }, [
      el('div', { class: 'home-head' }, [
        el('p', { class: 'eyebrow', text: todayLabel() }),
        el('h1', { text: greeting() })
      ]),
      weekCard(stats),
      App.garden ? App.garden.homeCard(openGarden) : null,
      el('h2', { class: 'section-title', text: 'Vyberte si hru' })
    ].concat(cards)));

    // Na začiatku nového mesiaca ukáže kyticu za ten predchádzajúci.
    if (App.garden) App.garden.checkNewBouquet(function () { openGarden({ focusShelf: true }); });
  }

  function openGarden(opts) {
    clearScreen();
    document.body.setAttribute('data-theme', 'green');
    var body = el('div', { class: 'garden-body' });
    root.appendChild(el('div', { class: 'screen garden-screen', 'data-theme': 'green' }, [
      el('header', { class: 'game-head' }, [
        el('button', { class: 'btn btn-back', type: 'button', text: '‹ Domov', onclick: showHome })
      ]),
      el('h1', { class: 'game-title', text: 'Moja záhrada' }),
      body
    ]));
    unmountCurrent = App.garden.mount(body, { goHome: showHome }, opts && opts.focusShelf ? opts : null) || null;
  }

  function startGame(id) {
    var game = games.filter(function (g) { return g.id === id; })[0];
    if (!game) return;
    clearScreen();
    document.body.setAttribute('data-theme', game.theme);

    var levelEl = el('span', { class: 'status-level' });
    var starsEl = el('span', { class: 'status-stars' });
    var body = el('div', { class: 'game-body' });
    root.appendChild(el('div', { class: 'screen game', 'data-theme': game.theme }, [
      el('header', { class: 'game-head' }, [
        el('button', { class: 'btn btn-back', type: 'button', text: '‹ Domov', onclick: showHome }),
        el('div', { class: 'game-head-right' }, [
          App.sound ? App.sound.toggleButton() : null,
          el('div', { class: 'status' }, [levelEl, starsEl])
        ])
      ]),
      el('h1', { class: 'game-title', text: game.title }),
      body
    ]));

    unmountCurrent = game.mount(body, {
      goHome: showHome,
      setStatus: function (level, maxLevel, stars) {
        levelEl.textContent = 'Úroveň ' + level + ' z ' + maxLevel;
        starsEl.textContent = '★ ' + stars;
        starsEl.setAttribute('aria-label', 'Hviezdičky v tejto hre: ' + stars);
      }
    });
  }

  function recordRound(stars) {
    var all = loadAll();
    var key = dayKey(new Date());
    all.activity = all.activity || {};
    var day = all.activity[key] || { rounds: 0, stars: 0 };
    day.rounds++;
    day.stars += stars;
    all.activity[key] = day;
    saveAll(all);
    return day.rounds;
  }

  // Posun obťažnosti tak, aby úspešnosť ostala okolo 80 %.
  function adaptLevel(state, success, maxLevel) {
    state.window = (state.window || []).concat([success]).slice(-ADAPT_WINDOW);
    if (state.window.length < ADAPT_MIN_ROUNDS) return 0;
    var rate = state.window.filter(Boolean).length / state.window.length;
    var change = 0;
    if (rate > 0.8 && state.level < maxLevel) change = 1;
    else if (rate < 0.6 && state.level > 1) change = -1;
    if (change) {
      state.level += change;
      state.window = [];
    }
    return change;
  }

  function starsFor(penalty) {
    if (penalty === 0) return 3;
    return penalty <= 2 ? 2 : 1;
  }

  // Zapíše kolo do denného postupu a vráti panel s výsledkom.
  function resultPanel(opts) {
    var todayRounds = recordRound(opts.stars);
    if (App.sound) App.sound.play(opts.stars === 3 ? 'perfect' : opts.stars === 2 ? 'good' : 'tryAgain');
    var title = opts.stars === 3 ? 'Výborne!' : opts.stars === 2 ? 'Veľmi dobre!' : 'Podarilo sa!';
    var starsEl = el('div', {
      class: 'result-stars', role: 'img',
      'aria-label': 'Počet hviezdičiek: ' + opts.stars + ' z 3'
    });
    for (var i = 1; i <= 3; i++) {
      starsEl.appendChild(el('span', { class: i <= opts.stars ? 'on' : 'off', style: '--i:' + i, text: '★' }));
    }

    var goal;
    if (todayRounds === DAILY_GOAL) {
      goal = el('div', { class: 'result-goal is-done' }, [
        svg(FLOWER, 'result-goal-icon'),
        el('span', { text: 'Dnešný cieľ je splnený! Vo vašej záhrade rozkvitol kvietok.' })
      ]);
      if (App.garden) {
        goal.appendChild(el('button', {
          class: 'btn btn-secondary', type: 'button', text: 'Pozrieť záhradu', onclick: openGarden
        }));
      }
    } else if (todayRounds < DAILY_GOAL) {
      var left = DAILY_GOAL - todayRounds;
      goal = el('div', { class: 'result-goal' }, [
        goalRing(todayRounds, DAILY_GOAL),
        el('span', { text: 'Dnešný cieľ: ešte ' + left + ' ' + plural(left, 'kolo', 'kolá', 'kôl') + '.' })
      ]);
    }

    var nextBtn = el('button', {
      class: 'btn btn-primary btn-big', type: 'button', text: 'Ďalšie kolo', onclick: opts.onNext
    });
    var node = el('div', { class: 'result' }, [
      el('div', { class: 'result-title', text: title }),
      starsEl
    ].concat(opts.body || []).concat([
      el('p', { class: 'result-note', text: opts.note }),
      goal,
      el('div', { class: 'actions' }, [nextBtn])
    ]));
    return { node: node, nextBtn: nextBtn };
  }

  function levelNote(change, level, perfectText) {
    if (change > 0) return 'Ide vám to skvele – postupujete na úroveň ' + level + '.';
    if (change < 0) return 'Ďalšie kolo bude o niečo ľahšie, nech sa vám hrá príjemne.';
    return perfectText || 'Každé kolo precvičuje vašu pamäť.';
  }

  var App = {
    el: el,
    adaptLevel: adaptLevel,
    starsFor: starsFor,
    resultPanel: resultPanel,
    levelNote: levelNote,
    plural: plural,
    dayKey: dayKey,
    dailyGoal: DAILY_GOAL,
    loadActivity: function () { return loadAll().activity || {}; },
    // Pre testovaciu konzolu: priamy prístup k uloženým dátam a návrat domov.
    loadData: loadAll,
    saveData: saveAll,
    goHome: function () { showHome(); },
    registerGame: function (game) { games.push(game); },
    loadGameState: function (id, defaults) {
      var all = loadAll();
      return Object.assign({}, defaults, (all.games || {})[id]);
    },
    saveGameState: function (id, state) {
      var all = loadAll();
      all.games = all.games || {};
      all.games[id] = state;
      saveAll(all);
    },
    start: function (rootElement) {
      root = rootElement;
      showHome();
    }
  };

  window.App = App;
})();
