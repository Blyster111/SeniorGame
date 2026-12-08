/*
 * Hra „Čo sa zmenilo?“: prezrieť si preplnenú izbu, potom nájsť jedinú vec, ktorá sa zmenila.
 * Každá scéna má obrázok pred a po zmene a obdĺžnik zmeny v pomere k obrázku (0–1).
 */
(function () {
  'use strict';

  var GAME_ID = 'co-sa-zmenilo';
  var el = App.el;
  var DIR = 'img/zmena/';

  var SCENES = [
    {
      id: 'obyvacka',
      before: 'obyvacka-a.webp',
      after: 'obyvacka-b.webp',
      area: { x: 0.554, y: 0.79, w: 0.148, h: 0.057 },
      text: 'Zo stola zmizli okuliare.'
    }
  ];

  // Nápoveda príde sama: najprv širšia oblasť, potom presné miesto. Skôr aj po niekoľkých chybných ťuknutiach.
  var LEVELS = [{ hintAfter: 3, hintMs: 10000, exactHintMs: 20000 }];
  var DEFAULT_STATE = { level: 1, window: [], totalStars: 0, rounds: 0, recent: [] };
  // Dotyk prstom je nepresný, preto sa ráta aj kúsok okolo zmeneného miesta.
  var TAP_MARGIN = 0.04;
  var SWAP_MS = 700;

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }

  function pickScene(recent) {
    var fresh = SCENES.filter(function (s) { return recent.indexOf(s.id) === -1; });
    var pool = fresh.length ? fresh : SCENES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = 1;
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var imgBefore = el('img', { class: 'scene-img', alt: '', draggable: 'false' });
    var imgAfter = el('img', { class: 'scene-img scene-after', alt: '', draggable: 'false' });
    var marks = el('div', { class: 'scene-marks', 'aria-hidden': 'true' });
    var curtain = el('div', { class: 'scene-curtain', 'aria-hidden': 'true' });
    var scene = el('div', { class: 'scene', role: 'img' }, [imgBefore, imgAfter, marks, curtain]);
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    var actions = el('div', { class: 'actions' });
    var resultBox = el('div');
    [instruction, scene, feedback, actions, resultBox].forEach(function (n) { container.appendChild(n); });

    scene.addEventListener('click', onTap);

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
      var s = pickScene(state.recent || []);
      round = { scene: s, phase: 'look', misses: 0, looks: 0, hint: 0 };
      imgBefore.src = DIR + s.before;
      imgAfter.src = DIR + s.after;
      marks.textContent = '';
      resultBox.textContent = '';
      feedback.textContent = '';
      updateStatus();
      showBefore();
    }

    function showBefore() {
      var r = round;
      r.looks++;
      r.phase = 'look';
      scene.classList.remove('show-after', 'is-playing');
      scene.setAttribute('aria-label', 'Izba pred zmenou');
      instruction.textContent = 'Pozorne si prezrite izbu. Neponáhľajte sa, jedna vec sa potom zmení.';
      feedback.textContent = '';
      sfx('show');
      setActions([button('Mám to zapamätané', 'btn-primary btn-big', swapToAfter)]);
    }

    // Krátke zatmenie medzi obrázkami, aby zmena „neblikla“ a musela sa naozaj hľadať v pamäti.
    function swapToAfter() {
      var r = round;
      r.phase = 'swap';
      setActions([]);
      sfx('cover');
      instruction.textContent = 'Chvíľku strpenia…';
      scene.classList.add('is-curtain');
      later(function () {
        scene.classList.add('show-after');
        scene.classList.remove('is-curtain');
        r.phase = 'play';
        scene.classList.add('is-playing');
        scene.setAttribute('aria-label', 'Izba po zmene. Ťuknite na miesto, kde sa niečo zmenilo.');
        instruction.textContent = 'Čo sa zmenilo? Ťuknite na to miesto v obrázku.';
        setActions([button('Pozrieť pôvodnú izbu znova (−1 hviezdička)', 'btn-secondary', showBefore)]);
        var cfg = LEVELS[state.level - 1];
        var look = r.looks;
        later(function () { if (r.looks === look) showHint(1); }, cfg.hintMs);
        later(function () { if (r.looks === look) showHint(2); }, cfg.exactHintMs);
      }, SWAP_MS);
    }

    function showHint(level) {
      var r = round;
      if (r.phase !== 'play' || r.hint >= level) return;
      r.hint = level;
      marks.querySelectorAll('.is-hint').forEach(function (m) { m.remove(); });
      var a = r.scene.area;
      sfx('show');
      feedback.className = 'feedback';
      if (level === 1) {
        var cx = a.x + a.w / 2, cy = a.y + a.h / 2;
        var w = 0.5, h = 0.3;
        addMark('is-hint', Math.min(1 - w, Math.max(0, cx - w / 2)), Math.min(1 - h, Math.max(0, cy - h / 2)), w, h);
        feedback.textContent = 'Malá pomoc: zmena je niekde vo vyznačenej časti.';
      } else {
        addMark('is-hint is-exact', a.x, a.y, a.w, a.h);
        feedback.textContent = 'Pozrite sa na blikajúce miesto. Čo tam predtým bolo?';
      }
    }

    function addMark(cls, x, y, w, h) {
      var m = el('span', { class: 'scene-mark ' + cls });
      m.style.left = (x * 100) + '%';
      m.style.top = (y * 100) + '%';
      if (w) { m.style.width = (w * 100) + '%'; m.style.height = (h * 100) + '%'; }
      marks.appendChild(m);
      return m;
    }

    function onTap(e) {
      var r = round;
      if (!r || r.phase !== 'play') return;
      var box = scene.getBoundingClientRect();
      var x = (e.clientX - box.left) / box.width;
      var y = (e.clientY - box.top) / box.height;
      var a = r.scene.area;
      var hit = x >= a.x - TAP_MARGIN && x <= a.x + a.w + TAP_MARGIN &&
        y >= a.y - TAP_MARGIN && y <= a.y + a.h + TAP_MARGIN;
      if (hit) {
        finish();
        return;
      }
      r.misses++;
      sfx('wrong');
      var miss = addMark('is-miss', x, y);
      later(function () { miss.remove(); }, 900);
      if (r.misses >= LEVELS[state.level - 1].hintAfter && !r.hint) {
        showHint(1);
      } else {
        feedback.className = 'feedback';
        feedback.textContent = 'Tu sa nič nezmenilo. Skúste inde.';
      }
    }

    function finish() {
      var r = round;
      r.phase = 'done';
      scene.classList.remove('is-playing');
      setActions([]);
      marks.textContent = '';
      var a = r.scene.area;
      addMark('is-found', a.x, a.y, a.w, a.h);
      sfx('right', { step: 4 });
      instruction.textContent = 'Našli ste to!';
      feedback.className = 'feedback ok';
      feedback.textContent = r.scene.text;

      var penalty = Math.max(0, r.misses - 1) + (r.looks - 1) * 2 + r.hint;
      var stars = App.starsFor(penalty);
      state.totalStars += stars;
      state.rounds++;
      state.recent = (state.recent || []).concat([r.scene.id]).slice(-Math.max(1, SCENES.length - 1));
      App.adaptLevel(state, stars >= 2, LEVELS.length);
      App.saveGameState(GAME_ID, state);
      updateStatus();

      var compare = el('button', {
        class: 'btn btn-secondary', type: 'button', text: 'Porovnať s pôvodnou izbou',
        onclick: function () {
          var showing = scene.classList.toggle('show-after');
          compare.textContent = showing ? 'Porovnať s pôvodnou izbou' : 'Ukázať izbu po zmene';
        }
      });

      later(function () {
        var panel = App.resultPanel({
          stars: stars,
          body: [el('div', { class: 'result-label', text: r.scene.text }), compare],
          note: stars === 3 ? 'Na prvý raz! Máte bystré oko aj pamäť.' : 'Každé hľadanie precvičuje pozornosť aj pamäť.',
          onNext: startRound
        });
        resultBox.appendChild(panel.node);
        later(function () { panel.node.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 400);
      }, 1200);
    }

    startRound();
    return clearTimers;
  }

  App.registerGame({
    id: GAME_ID,
    title: 'Čo sa zmenilo?',
    description: 'Prezrite si izbu plnú vecí. Potom nájdite jednu vec, ktorá sa zmenila.',
    theme: 'blue',
    preview:
      '<svg viewBox="0 0 100 100">' +
      '<rect x="6" y="10" width="40" height="80" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="54" y="10" width="40" height="80" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="12" y="62" width="28" height="12" rx="2" fill="#C9A27A"/><rect x="60" y="62" width="28" height="12" rx="2" fill="#C9A27A"/>' +
      '<circle cx="20" cy="30" r="6" fill="#A9BBA0"/><circle cx="68" cy="30" r="6" fill="#A9BBA0"/>' +
      '<rect x="27" y="48" width="8" height="14" rx="2" fill="#D9A0AC"/>' +
      '<circle cx="79" cy="55" r="11" fill="none" stroke="#E0A100" stroke-width="3.5"/>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
