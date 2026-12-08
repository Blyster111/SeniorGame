/*
 * Hra „Poradie farieb“: na chvíľu sa ukáže náhrdelník z farebných korálok,
 * potom sa zakryje a hráč navlečie korálky v rovnakom poradí.
 * Každá farba má aj svoj tvar, aby hru zvládli aj ľudia, ktorí horšie rozlišujú farby.
 */
(function () {
  'use strict';

  var GAME_ID = 'poradie-farieb';
  var el = App.el;

  var COLORS = [
    { id: 'red', name: 'červená', fill: '#D9463B', edge: '#8E1F1A', mark: '#FFFFFF', shape: 'heart', shapeName: 'srdce' },
    { id: 'blue', name: 'modrá', fill: '#2F6DB5', edge: '#153B5D', mark: '#FFFFFF', shape: 'square', shapeName: 'štvorec' },
    { id: 'yellow', name: 'žltá', fill: '#F2C230', edge: '#8A5A00', mark: '#5C3D00', shape: 'star', shapeName: 'hviezda' },
    { id: 'green', name: 'zelená', fill: '#3E9A4E', edge: '#1F4A2B', mark: '#FFFFFF', shape: 'triangle', shapeName: 'trojuholník' },
    { id: 'purple', name: 'fialová', fill: '#8B5CC7', edge: '#4E2F80', mark: '#FFFFFF', shape: 'diamond', shapeName: 'kosoštvorec' },
    { id: 'orange', name: 'oranžová', fill: '#EE8A2E', edge: '#9A4300', mark: '#FFFFFF', shape: 'dot', shapeName: 'bodka' },
    { id: 'white', name: 'biela', fill: '#FFFFFF', edge: '#8A95A0', mark: '#4B5868', shape: 'plus', shapeName: 'krížik' }
  ];

  var SHAPES = {
    heart: '<path d="M0 7C-9 0 -8 -7 -3.5 -7C-1.5 -7 0 -5.5 0 -4C0 -5.5 1.5 -7 3.5 -7C8 -7 9 0 0 7Z"/>',
    square: '<rect x="-6" y="-6" width="12" height="12" rx="1.5"/>',
    star: '<path d="M0 -8L2.3 -2.6L8 -2.5L3.5 1.1L5 6.8L0 3.6L-5 6.8L-3.5 1.1L-8 -2.5L-2.3 -2.6Z"/>',
    triangle: '<path d="M0 -7.5L7.5 6H-7.5Z"/>',
    diamond: '<path d="M0 -8.5L7 0L0 8.5L-7 0Z"/>',
    dot: '<circle r="6"/>',
    plus: '<path d="M-2.5 -8H2.5V-2.5H8V2.5H2.5V8H-2.5V2.5H-8V-2.5H-2.5Z"/>'
  };

  // Postup: začína sa 3 korálkami, každé bezchybné kolo pridá ďalšiu, až po 7.
  // extra = koľko farieb navyše (ktoré v predlohe nie sú) je v zásobníku
  var LEVELS = [
    { beads: 3, extra: 1, repeats: false, showMs: 4500 },
    { beads: 4, extra: 1, repeats: false, showMs: 5000 },
    { beads: 5, extra: 1, repeats: false, showMs: 5500 },
    { beads: 5, extra: 2, repeats: true, showMs: 5500 },
    { beads: 6, extra: 1, repeats: false, showMs: 6000 },
    { beads: 6, extra: 2, repeats: true, showMs: 6000 },
    { beads: 7, extra: 0, repeats: false, showMs: 6500 },
    { beads: 7, extra: 2, repeats: true, showMs: 6000 }
  ];

  // Rýchlejší postup ako v ostatných hrách: bezchybné kolo = o úroveň vyššie,
  // menej ako polovica správnych korálok = o úroveň nižšie, inak sa ostáva
  // (jedna zámena dvoch susedných korálok teda úroveň nezníži).
  function nextLevel(state, ratio, replays) {
    var change = 0;
    if (ratio === 1 && !replays && state.level < LEVELS.length) change = 1;
    else if (ratio < 0.5 && state.level > 1) change = -1;
    state.level += change;
    return change;
  }

  var DEFAULT_STATE = { level: 1, window: [], totalStars: 0, rounds: 0 };
  var TIP_ROUNDS = 3;
  var PREP_MS = 900;

  var MARK_STEP_MS = 380;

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

  // Predloha: bez opakovania, alebo s aspoň jedným opakovaním, ale nikdy dve rovnaké vedľa seba.
  function makePattern(cfg) {
    if (!cfg.repeats) return shuffle(COLORS).slice(0, cfg.beads);
    var pool = shuffle(COLORS).slice(0, Math.max(3, cfg.beads - 2));
    for (;;) {
      var seq = [];
      for (var i = 0; i < cfg.beads; i++) {
        var options = pool.filter(function (c) { return !seq.length || seq[seq.length - 1] !== c; });
        seq.push(options[rand(options.length)]);
      }
      var unique = seq.filter(function (c, idx) { return seq.indexOf(c) === idx; }).length;
      if (unique < seq.length) return seq;
    }
  }

  // Zásobník: farby z predlohy + niekoľko navyše, vždy v pevnom poradí palety.
  function makeTray(pattern, extra) {
    var used = COLORS.filter(function (c) { return pattern.indexOf(c) !== -1; });
    var others = shuffle(COLORS.filter(function (c) { return used.indexOf(c) === -1; })).slice(0, extra);
    return COLORS.filter(function (c) { return used.indexOf(c) !== -1 || others.indexOf(c) !== -1; });
  }

  function beadSvg(c) {
    return '<svg viewBox="-24 -24 48 48" aria-hidden="true">' +
      '<circle r="21" fill="' + c.fill + '" stroke="' + c.edge + '" stroke-width="2.5"/>' +
      '<ellipse cx="-8" cy="-10" rx="6" ry="3.5" fill="#FFFFFF" opacity="0.4" transform="rotate(-30 -8 -10)"/>' +
      '<g fill="' + c.mark + '">' + SHAPES[c.shape] + '</g></svg>';
  }

  function beadLabel(c) { return c.name + ' (' + c.shapeName + ')'; }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = clampLevel(state.level);
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var tip = el('p', { class: 'bead-tip' });
    var progressFill = el('div', { class: 'progress-fill' });
    var progress = el('div', { class: 'progress' }, [progressFill]);

    var patternRow = el('div', { class: 'necklace', role: 'img' });
    var patternBox = el('section', { class: 'necklace-box' }, [
      el('h2', { class: 'necklace-title', text: 'Predloha' }), patternRow
    ]);
    var answerRow = el('div', { class: 'necklace', role: 'group', 'aria-label': 'Váš náhrdelník' });
    var answerBox = el('section', { class: 'necklace-box necklace-answer' }, [
      el('h2', { class: 'necklace-title', text: 'Váš náhrdelník' }), answerRow
    ]);
    var tray = el('div', { class: 'tray', role: 'group', 'aria-label': 'Korálky na navlečenie' });
    var trayBox = el('section', { class: 'tray-box' }, [
      el('h2', { class: 'necklace-title', text: 'Ťuknite na korálku a navlečiete ju' }), tray
    ]);
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });

    var readyBtn = el('button', {
      class: 'btn btn-secondary', type: 'button', text: 'Už si to pamätám', onclick: function () { beginPlay(); }
    });
    var doneBtn = el('button', {
      class: 'btn btn-primary btn-big', type: 'button', text: 'Hotovo', onclick: function () { check(); }
    });
    var replayBtn = el('button', {
      class: 'btn btn-secondary', type: 'button', text: 'Ukázať predlohu znova (−1 hviezdička)',
      onclick: function () { replay(); }
    });
    var actions = el('div', { class: 'actions' }, [readyBtn, doneBtn, replayBtn]);
    var resultBox = el('div');

    [instruction, tip, progress, patternBox, answerBox, trayBox, feedback, actions, resultBox].forEach(function (n) {
      container.appendChild(n);
    });

    function later(fn, ms) {
      var id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function updateStatus() { api.setStatus(state.level, LEVELS.length, state.totalStars); }
    function setSize(n) { container.style.setProperty('--beads', n); }

    function startRound() {
      clearTimers();
      var cfg = LEVELS[state.level - 1];
      var pattern = makePattern(cfg);
      round = {
        cfg: cfg, pattern: pattern, tray: makeTray(pattern, cfg.extra),
        answer: pattern.map(function () { return null; }),
        replays: 0, phase: 'prep', showTimer: null
      };
      setSize(cfg.beads);

      patternRow.setAttribute('aria-label', 'Predloha: ' + pattern.map(beadLabel).join(', '));
      patternRow.textContent = '';
      pattern.forEach(function (c, idx) {
        var bead = el('span', { class: 'bead', style: '--i:' + idx });
        bead.innerHTML = beadSvg(c);
        patternRow.appendChild(bead);
      });

      tray.textContent = '';
      round.tray.forEach(function (c) {
        var btn = el('button', {
          class: 'tray-bead', type: 'button', 'aria-label': 'Navliecť: ' + beadLabel(c),
          onclick: function () {
            // korálka v zásobníku krátko poskočí, nech je vidieť, že sa ťuknutie podarilo
            btn.classList.remove('tapped');
            void btn.offsetWidth;
            btn.classList.add('tapped');
            addBead(c);
          }
        }, [el('span', { class: 'bead' }), el('span', { class: 'tray-name', text: c.name })]);
        btn.firstChild.innerHTML = beadSvg(c);
        tray.appendChild(btn);
      });

      renderAnswer();
      tip.hidden = state.rounds >= TIP_ROUNDS;
      tip.textContent = 'Rada: povedzte si farby potichu po poradí, ako keby ste ich čítali. Lepšie sa to zapamätá.';
      resultBox.textContent = '';
      feedback.textContent = '';
      feedback.className = 'feedback';
      patternBox.classList.remove('is-covered', 'is-compare');
      patternBox.hidden = true;
      answerBox.hidden = true;
      trayBox.hidden = true;
      actions.hidden = true;
      instruction.textContent = 'Pripravte sa, o chvíľu sa ukáže náhrdelník…';
      updateStatus();
      later(showPattern, PREP_MS);
    }

    function showPattern() {
      var r = round;
      r.phase = 'show';
      patternBox.hidden = false;
      patternBox.classList.remove('is-covered');
      answerBox.hidden = true;
      trayBox.hidden = true;
      actions.hidden = false;
      readyBtn.hidden = false;
      doneBtn.hidden = true;
      replayBtn.hidden = true;
      instruction.textContent = 'Zapamätajte si poradie korálok zľava doprava.';
      sfx('show');

      progress.classList.add('active');
      progressFill.style.transition = 'none';
      progressFill.style.width = '100%';
      void progressFill.offsetWidth;
      progressFill.style.transition = 'width ' + r.cfg.showMs + 'ms linear';
      progressFill.style.width = '0%';
      r.showTimer = later(beginPlay, r.cfg.showMs);
    }

    function beginPlay() {
      var r = round;
      if (r.phase !== 'show') return;
      clearTimeout(r.showTimer);
      r.phase = 'play';
      sfx('cover');
      progress.classList.remove('active');
      patternBox.classList.add('is-covered');
      answerBox.hidden = false;
      trayBox.hidden = false;
      readyBtn.hidden = true;
      doneBtn.hidden = false;
      replayBtn.hidden = false;
      tip.hidden = true;
      instruction.textContent = 'Navlečte korálky v rovnakom poradí. Ťuknutím na navlečenú korálku ju vrátite.';
      renderAnswer();
    }

    function replay() {
      if (!round || round.phase !== 'play') return;
      round.replays++;
      showPattern();
    }

    // justAdded: index práve navlečenej korálky – iba tá spadne na šnúrku s animáciou.
    function renderAnswer(justAdded) {
      var r = round;
      var next = r.answer.indexOf(null);
      answerRow.textContent = '';
      answerRow.classList.remove('wave');
      r.answer.forEach(function (c, i) {
        var slot;
        if (c) {
          slot = el('button', {
            class: 'bead slot-filled' + (i === justAdded ? ' just-added' : ''), type: 'button', style: '--i:' + i,
            'aria-label': (i + 1) + '. miesto: ' + beadLabel(c) + '. Ťuknutím ju vrátite.',
            onclick: function () { removeBead(i); }
          });
          slot.innerHTML = beadSvg(c);
        } else {
          slot = el('span', {
            class: 'bead slot-empty' + (i === next && r.phase === 'play' ? ' is-next' : ''), style: '--i:' + i,
            'aria-label': (i + 1) + '. miesto: prázdne', text: String(i + 1)
          });
        }
        answerRow.appendChild(slot);
      });
      var full = next === -1;
      doneBtn.disabled = !full;
      Array.prototype.forEach.call(tray.children, function (b) { b.disabled = full || r.phase !== 'play'; });
    }

    function addBead(c) {
      var r = round;
      if (r.phase !== 'play') return;
      var i = r.answer.indexOf(null);
      if (i === -1) return;
      r.answer[i] = c;
      sfx('bead', { step: i });
      feedback.textContent = '';
      renderAnswer(i);
      if (r.answer.indexOf(null) === -1) {
        feedback.className = 'feedback ok';
        feedback.textContent = 'Náhrdelník je navlečený. Stlačte Hotovo.';
      }
    }

    function removeBead(i) {
      var r = round;
      if (r.phase !== 'play') return;
      r.answer[i] = null;
      sfx('remove');
      feedback.textContent = '';
      renderAnswer();
    }

    function levelNote(change, n) {
      var cfg = LEVELS[state.level - 1];
      if (change > 0 && cfg.beads > n) return 'Výborne! Ďalší náhrdelník bude mať ' + cfg.beads + ' ' + App.plural(cfg.beads, 'korálku', 'korálky', 'korálok') + '.';
      if (change > 0) return 'Výborne! Ďalší náhrdelník bude o niečo náročnejší.';
      if (change < 0) return 'Ďalší náhrdelník bude o niečo ľahší, nech sa vám hrá príjemne.';
      if (state.level === LEVELS.length) return 'Ste na najvyššej úrovni. Klobúk dole!';
      return 'Keď navlečiete celý náhrdelník bez chyby, pribudne ďalšia korálka.';
    }

    function check() {
      var r = round;
      if (r.phase !== 'play' || r.answer.indexOf(null) !== -1) return;
      r.phase = 'done';
      var correct = 0;
      var rightSoFar = 0;
      // Korálky sa označia postupne zľava doprava, každá so svojím zvukom.
      Array.prototype.forEach.call(answerRow.children, function (slot, i) {
        var ok = r.answer[i] === r.pattern[i];
        if (ok) correct++;
        slot.disabled = true;
        slot.setAttribute('aria-label', (i + 1) + '. miesto: ' + beadLabel(r.answer[i]) + (ok ? ', správne' : ', malo tu byť: ' + beadLabel(r.pattern[i])));
        later(function () {
          slot.classList.add(ok ? 'is-right' : 'is-wrong');
          if (ok) sfx('right', { step: rightSoFar++ });
          else sfx('wrong');
        }, 300 + i * MARK_STEP_MS);
      });
      patternBox.classList.remove('is-covered');
      patternBox.classList.add('is-compare');
      trayBox.hidden = true;
      actions.hidden = true;
      feedback.textContent = '';
      var n = r.pattern.length;
      instruction.textContent = 'Porovnajte svoj náhrdelník s predlohou.';
      var marksDone = 300 + n * MARK_STEP_MS + 150;

      // Hviezdičky podľa podielu správnych korálok; každé zopakovanie predlohy uberie jednu.
      var ratio = correct / n;
      var stars = Math.max(1, (ratio === 1 ? 3 : ratio >= 0.6 ? 2 : 1) - r.replays);
      state.totalStars += stars;
      state.rounds++;
      var change = nextLevel(state, ratio, r.replays);
      App.saveGameState(GAME_ID, state);
      updateStatus();

      // Výsledok až po označení všetkých korálok.
      later(function () {
        if (correct === n) {
          instruction.textContent = 'Presne podľa predlohy!';
          answerRow.classList.add('wave'); // korálky radostne poskočia jedna po druhej
        }
        var panel = App.resultPanel({
          stars: stars,
          body: [el('div', {
            class: 'result-label',
            text: 'Správne navlečené: ' + correct + ' z ' + n + ' korálok.'
          })],
          note: levelNote(change, n),
          onNext: startRound
        });
        resultBox.appendChild(panel.node);
        later(function () { panel.node.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 500);
      }, marksDone);
    }

    startRound();
    return clearTimers;
  }

  App.registerGame({
    id: GAME_ID,
    title: 'Poradie farieb',
    description: 'Zapamätajte si farebné korálky na náhrdelníku a navlečte ich v rovnakom poradí.',
    theme: 'rose',
    preview:
      '<svg viewBox="0 0 100 100">' +
      '<path d="M8 30Q50 92 92 30" fill="none" stroke="#8A6A4A" stroke-width="3"/>' +
      '<circle cx="18" cy="46" r="9" fill="#D9463B" stroke="#8E1F1A" stroke-width="2"/>' +
      '<circle cx="34" cy="62" r="9" fill="#F2C230" stroke="#8A5A00" stroke-width="2"/>' +
      '<circle cx="50" cy="67" r="9" fill="#2F6DB5" stroke="#153B5D" stroke-width="2"/>' +
      '<circle cx="66" cy="62" r="9" fill="#3E9A4E" stroke="#1F4A2B" stroke-width="2"/>' +
      '<circle cx="82" cy="46" r="9" fill="#8B5CC7" stroke="#4E2F80" stroke-width="2"/>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
