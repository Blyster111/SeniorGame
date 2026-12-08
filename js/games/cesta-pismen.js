/*
 * Hra „Cesta písmen“: zapamätať si cestu na mriežke a prejsť ju po písmenách tak, aby vzniklo slovo.
 */
(function () {
  'use strict';

  var GAME_ID = 'cesta-pismen';
  var el = App.el;

  // Slová bez „CH“, aby každé písmeno zaberalo práve jedno políčko.
  var WORDS = [
    'RUKA', 'NOHA', 'VODA', 'MAMA', 'OTEC', 'PLOT', 'STÔL', 'OKNO', 'KVET', 'RYBA',
    'MORE', 'HORA', 'LIST', 'ZIMA', 'LETO', 'MAPA', 'KÁVA', 'VLAK', 'AUTO', 'DVOR',
    'SOVA', 'KOZA', 'HUSA', 'ŽABA', 'NEBO', 'POLE', 'ROSA', 'DÁŽĎ', 'ÚSTA', 'PERO',
    'LAMPA', 'STROM', 'DCÉRA', 'MAČKA', 'HLAVA', 'MESTO', 'KNIHA', 'ŠKOLA', 'DVERE', 'SLNKO',
    'KABÁT', 'POHÁR', 'SUSED', 'KOLÁČ', 'GULÁŠ', 'CESTA', 'RIEKA', 'MRKVA', 'OBRAZ', 'HUDBA',
    'LÍŠKA', 'ZAJAC', 'HOLUB', 'KRAVA', 'KOHÚT', 'DEDKO', 'RÁDIO', 'ULICA', 'MOTÝĽ', 'VČELA', 'FOTKA',
    'LAVICA', 'JABLKO', 'HRUŠKA', 'TANIER', 'LYŽICA', 'VNUČKA', 'ZEMIAK', 'CIBUĽA', 'KOSTOL', 'PIESEŇ',
    'MEDVEĎ', 'VRABEC', 'HODINY', 'NEDEĽA', 'RODINA', 'POSTEĽ', 'VANKÚŠ', 'PERINA', 'NOVINY', 'DOKTOR',
    'VEČERA', 'DEDINA', 'SLIVKA', 'JAHODA', 'MALINA', 'BOCIAN', 'DARČEK', 'KLOBÚK', 'KOŠEĽA', 'MLIEKO',
    'ZÁHRADA', 'SLIEPKA', 'BABIČKA', 'TELEFÓN', 'LEKÁREŇ', 'RAŇAJKY', 'ČEREŠŇA', 'TULIPÁN', 'VIANOCE',
    'SVIEČKA', 'TOPÁNKY', 'DÁŽDNIK', 'ZÁSTERA', 'AUTOBUS', 'BICYKEL', 'PRIATEĽ',
    'VIDLIČKA', 'KALENDÁR', 'PONDELOK', 'OKULIARE', 'POLIEVKA', 'ZMRZLINA', 'ČOKOLÁDA', 'NÁMESTIE',
    'ZÁHRADKA', 'PESNIČKA', 'RUKAVICE', 'LIETADLO'
  ];

  // Častejšie písmená sú uvedené viackrát, aby výplň pôsobila prirodzene.
  var FILLER = 'AAAAEEEEOOOOIIINNNSSSRRRTTTVVKKLLDDPPMMUUJZBHCYGFÁÍÉÚÝÔČŠŽŤĽŇĎ';

  var LEVELS = [
    { size: 4, len: 4, showMs: 6000, startHint: true },
    { size: 4, len: 5, showMs: 6000, startHint: true },
    { size: 5, len: 5, showMs: 5500, startHint: true },
    { size: 5, len: 6, showMs: 5500, startHint: false },
    { size: 5, len: 7, showMs: 5000, startHint: false },
    { size: 6, len: 7, showMs: 5000, startHint: false },
    { size: 6, len: 8, showMs: 4500, startHint: false },
    { size: 6, len: 8, showMs: 3500, startHint: false }
  ];

  var DEFAULT_STATE = { level: 3, window: [], totalStars: 0, rounds: 0, recent: [] };
  var PREP_MS = 1200;
  var MISSES_BEFORE_HINT = 3;
  var DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function pick(list) { return list[rand(list.length)]; }
  function letters(word) { return Array.from(word); }

  function clampLevel(level) {
    return Math.min(LEVELS.length, Math.max(1, level | 0 || DEFAULT_STATE.level));
  }

  function pickWord(len, recent) {
    var candidates = WORDS.filter(function (w) { return letters(w).length === len; });
    var fresh = candidates.filter(function (w) { return recent.indexOf(w) === -1; });
    return pick(fresh.length ? fresh : candidates);
  }

  // Náhodná cesta bez kríženia; mierne uprednostňuje rovné úseky, aby sa dala zapamätať.
  function generatePath(size, len) {
    for (;;) {
      var path = [[rand(size), rand(size)]];
      var used = {};
      used[path[0].join(',')] = true;
      var lastDir = null;
      while (path.length < len) {
        var head = path[path.length - 1];
        var options = DIRS.filter(function (d) {
          var r = head[0] + d[0], c = head[1] + d[1];
          return r >= 0 && c >= 0 && r < size && c < size && !used[r + ',' + c];
        });
        if (!options.length) break;
        var dir = (lastDir && options.indexOf(lastDir) !== -1 && Math.random() < 0.55) ? lastDir : pick(options);
        var next = [head[0] + dir[0], head[1] + dir[1]];
        used[next.join(',')] = true;
        path.push(next);
        lastDir = dir;
      }
      if (path.length === len) return path;
    }
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function buildOverlay(size, path) {
    var svg = svgEl('svg', { class: 'path-overlay', viewBox: '0 0 ' + size + ' ' + size, 'aria-hidden': 'true' });
    var pts = path.map(function (p) { return [p[1] + 0.5, p[0] + 0.5]; });
    var last = pts[pts.length - 1], prev = pts[pts.length - 2];
    var dx = last[0] - prev[0], dy = last[1] - prev[1];
    var tip = [last[0] + dx * 0.3, last[1] + dy * 0.3];
    var base = [last[0] + dx * 0.05, last[1] + dy * 0.05];
    var linePts = pts.slice(0, -1).concat([base]);
    svg.appendChild(svgEl('polyline', {
      class: 'path-line',
      points: linePts.map(function (p) { return p.join(','); }).join(' ')
    }));
    svg.appendChild(svgEl('circle', { class: 'path-dot', cx: pts[0][0], cy: pts[0][1], r: 0.15 }));
    // Hrot šípky: trojuholník kolmý na posledný krok.
    var w = 0.17;
    svg.appendChild(svgEl('polygon', {
      class: 'path-arrow',
      points: [
        tip.join(','),
        (base[0] - dy * w) + ',' + (base[1] + dx * w),
        (base[0] + dy * w) + ',' + (base[1] - dx * w)
      ].join(' ')
    }));
    return svg;
  }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = clampLevel(state.level);
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var progressFill = el('div', { class: 'progress-fill' });
    var progress = el('div', { class: 'progress' }, [progressFill]);
    var boardWrap = el('div');
    var slots = el('div', { class: 'word-slots', 'aria-label': 'Nájdené písmená' });
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    var replayBtn = el('button', {
      class: 'btn btn-secondary', type: 'button',
      text: 'Ukázať cestu znova (−1 hviezdička)',
      onclick: replayPath
    });
    var actions = el('div', { class: 'actions' }, [replayBtn]);
    var resultBox = el('div');

    [instruction, progress, boardWrap, slots, feedback, actions, resultBox].forEach(function (n) {
      container.appendChild(n);
    });

    function later(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function updateTopbar() {
      api.setStatus(state.level, LEVELS.length, state.totalStars);
    }

    function startRound() {
      clearTimers();
      var cfg = LEVELS[state.level - 1];
      var word = pickWord(cfg.len, state.recent);
      var path = generatePath(cfg.size, cfg.len);
      var wordLetters = letters(word);
      var grid = [];
      for (var i = 0; i < cfg.size * cfg.size; i++) grid.push(pick(letters(FILLER)));
      path.forEach(function (p, idx) { grid[p[0] * cfg.size + p[1]] = wordLetters[idx]; });

      round = {
        cfg: cfg, word: word, wordLetters: wordLetters, path: path,
        step: 0, mistakes: 0, replays: 0, missesAtStep: 0, phase: 'prep', cells: []
      };

      var board = el('div', { class: 'board letters-hidden', style: '--n:' + cfg.size });
      grid.forEach(function (letter, idx) {
        var r = Math.floor(idx / cfg.size), c = idx % cfg.size;
        var cell = el('button', {
          class: 'cell', type: 'button', text: letter, disabled: '',
          onclick: function () { tapCell(r, c); }
        });
        round.cells.push(cell);
        board.appendChild(cell);
      });
      round.board = board;
      round.overlay = buildOverlay(cfg.size, path);
      round.overlay.setAttribute('hidden', '');
      board.appendChild(round.overlay);

      boardWrap.textContent = '';
      boardWrap.appendChild(board);
      resultBox.textContent = '';
      feedback.textContent = '';
      slots.hidden = false;
      feedback.hidden = false;
      actions.hidden = true;
      replayBtn.classList.remove('attention');
      slots.textContent = '';
      wordLetters.forEach(function () { slots.appendChild(el('div', { class: 'slot' })); });
      updateTopbar();

      instruction.textContent = 'Pripravte sa, o chvíľu sa ukáže cesta…';
      later(showPath, PREP_MS);
    }

    function showPath() {
      var r = round;
      r.phase = 'show';
      instruction.textContent = 'Zapamätajte si cestu od bodky po šípku.';
      sfx('show');
      feedback.textContent = '';
      actions.hidden = true;
      r.board.classList.add('letters-hidden');
      r.cells.forEach(function (cell) {
        cell.disabled = true;
        cell.classList.remove('hint', 'wrong', 'start-hint');
      });
      r.overlay.removeAttribute('hidden');

      progress.classList.add('active');
      progressFill.style.transition = 'none';
      progressFill.style.width = '100%';
      void progressFill.offsetWidth;
      progressFill.style.transition = 'width ' + r.cfg.showMs + 'ms linear';
      progressFill.style.width = '0%';

      later(beginPlay, r.cfg.showMs);
    }

    function cellAt(pos) {
      return round.cells[pos[0] * round.cfg.size + pos[1]];
    }

    function beginPlay() {
      var r = round;
      r.phase = 'play';
      sfx('cover');
      progress.classList.remove('active');
      r.overlay.setAttribute('hidden', '');
      r.board.classList.remove('letters-hidden');
      r.cells.forEach(function (cell) { cell.disabled = false; });
      actions.hidden = false;
      if (r.step === 0 && r.cfg.startHint) {
        cellAt(r.path[0]).classList.add('start-hint');
        instruction.textContent = 'Začnite na modro označenom políčku a prejdite cestu.';
      } else if (r.step === 0) {
        instruction.textContent = 'Ťuknite na políčko, kde cesta začínala, a prejdite ju celú.';
      } else {
        instruction.textContent = 'Pokračujte v ceste ďalším políčkom.';
      }
    }

    function tapCell(row, col) {
      var r = round;
      if (r.phase !== 'play') return;
      var cell = r.cells[row * r.cfg.size + col];
      if (cell.classList.contains('visited')) return;
      var expected = r.path[r.step];

      if (expected[0] === row && expected[1] === col) {
        cell.classList.remove('hint', 'wrong', 'start-hint');
        cell.classList.add('visited');
        slots.children[r.step].textContent = r.wordLetters[r.step];
        // každé ďalšie písmeno o tón vyššie; posledné zaznie záverečnou melódiou
        if (r.step < r.path.length - 1) sfx('bead', { step: r.step });
        r.step++;
        r.missesAtStep = 0;
        feedback.textContent = '';
        replayBtn.classList.remove('attention');
        if (r.step === r.path.length) finishRound();
        else instruction.textContent = 'Správne! Pokračujte ďalším políčkom.';
        return;
      }

      r.mistakes++;
      r.missesAtStep++;
      sfx('wrong');
      cell.classList.add('wrong');
      later(function () { cell.classList.remove('wrong'); }, 700);
      if (r.missesAtStep >= MISSES_BEFORE_HINT) {
        cellAt(expected).classList.add('hint');
        feedback.textContent = 'Nevadí, pomôžem vám – skúste blikajúce políčko.';
      } else {
        feedback.textContent = 'To nebolo ono. Skúste iné políčko.';
        if (r.missesAtStep === 2) replayBtn.classList.add('attention');
      }
    }

    function replayPath() {
      if (!round || round.phase !== 'play') return;
      round.replays++;
      round.missesAtStep = 0;
      replayBtn.classList.remove('attention');
      showPath();
    }

    function finishRound() {
      var r = round;
      r.phase = 'done';
      r.cells.forEach(function (cell) {
        cell.disabled = true;
        cell.classList.remove('wrong', 'hint');
      });
      slots.hidden = true;
      feedback.hidden = true;
      r.overlay.classList.add('solved');
      r.overlay.removeAttribute('hidden');
      actions.hidden = true;
      feedback.textContent = '';
      instruction.textContent = 'Cesta je hotová!';

      var stars = App.starsFor(r.mistakes + r.replays * 2);
      state.totalStars += stars;
      state.rounds++;
      state.recent = state.recent.concat([r.word]).slice(-15);
      var change = App.adaptLevel(state, stars >= 2, LEVELS.length);
      App.saveGameState(GAME_ID, state);
      updateTopbar();

      var panel = App.resultPanel({
        stars: stars,
        body: [
          el('div', { class: 'result-label', text: 'Našli ste slovo' }),
          el('div', { class: 'result-word', text: r.word })
        ],
        note: App.levelNote(change, state.level, stars === 3 ? 'Prešli ste cestu bez jedinej chyby.' : ''),
        onNext: startRound
      });
      resultBox.appendChild(panel.node);
      panel.nextBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    startRound();
    return clearTimers;
  }

  App.registerGame({
    id: GAME_ID,
    title: 'Cesta písmen',
    description: 'Zapamätajte si cestu na mriežke a prejdite ju po písmenách. Z písmen vznikne slovo.',
    theme: 'green',
    preview:
      '<svg viewBox="-0.1 -0.1 4.2 4.2">' +
      '<rect x="0" y="0" width="4" height="4" rx="0.3" fill="none" stroke="currentColor" stroke-width="0.08"/>' +
      '<path d="M1 0V4M2 0V4M3 0V4M0 1H4M0 2H4M0 3H4" stroke="currentColor" stroke-opacity="0.35" stroke-width="0.05"/>' +
      '<polyline points="0.5,0.5 0.5,1.5 1.5,1.5 1.5,2.5 2.5,2.5 3.1,2.5" fill="none" stroke="#1E2B3A" stroke-width="0.16" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="0.5" cy="0.5" r="0.2" fill="#1E2B3A"/>' +
      '<polygon points="3.6,2.5 3.05,2.2 3.05,2.8" fill="#1E2B3A"/>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
