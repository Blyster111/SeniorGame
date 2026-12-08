/*
 * Hra „Čo sa zmenilo?“: prezrieť si preplnenú izbu, potom nájsť jedinú vec, ktorá sa zmenila.
 * Každá scéna má jeden obrázok a veľa variantov zmeny. Variant je malý výrez (patch), ktorý sa
 * položí na obrázok na miesto „at“. Súradnice sú v pomere k obrázku (0–1): [x, y, šírka, výška].
 */
(function () {
  'use strict';

  var GAME_ID = 'co-sa-zmenilo';
  var el = App.el;
  var DIR = 'img/zmena/';

  var SCENES = [{
    id: 'obyvacka',
    image: 'obyvacka-a.webp',
    variants: [
      { n: 1, at: [0.5537, 0.791, 0.1514, 0.0573], area: [0.5596, 0.7949, 0.1396, 0.0495], text: 'Zo stola zmizli okuliare.' },
      { n: 2, at: [0.2021, 0.3854, 0.1494, 0.0872], area: [0.208, 0.3893, 0.1377, 0.0794], text: 'Ružový vankúš na gauči zmenil farbu na modrú.' },
      { n: 3, at: [0.7568, 0.0859, 0.0713, 0.0443], area: [0.7627, 0.0898, 0.0596, 0.0365], text: 'Vtáčik v klietke už nie je žltý, ale modrý.' },
      { n: 4, at: [0.4141, 0.849, 0.0703, 0.0391], area: [0.4199, 0.8529, 0.0586, 0.0312], text: 'Namiesto náprstku stojí na stole šálka.' },
      { n: 5, at: [0.6133, 0.1934, 0.1104, 0.054], area: [0.6191, 0.1973, 0.0986, 0.0462], text: 'Zaváraniny na polici si vymenili miesto.' },
      { n: 6, at: [0.7969, 0.1823, 0.0742, 0.0456], area: [0.8027, 0.1862, 0.0625, 0.0378], text: 'V skrinke stojí namiesto šálky cukornička.' },
      { n: 7, at: [0.001, 0.2083, 0.0615, 0.0677], area: [0.0068, 0.2122, 0.0498, 0.0599], text: 'Z háčika na stene zmizli kľúče.' },
      { n: 8, at: [0.7979, 0.0182, 0.0928, 0.0794], area: [0.8037, 0.0221, 0.0811, 0.0716], text: 'Namiesto obrázka so slnečnicami visí obrázok s ružami.' },
      { n: 9, at: [0.8838, 0.0462, 0.1025, 0.1094], area: [0.8896, 0.0501, 0.0909, 0.1016], text: 'Mašľa na slamenom klobúku je modrá.' },
      { n: 10, at: [0.9561, 0.1608, 0.0439, 0.1146], area: [0.9619, 0.1647, 0.0381, 0.1068], text: 'Dáždnik v rohu už nie je modrý, ale vínový.' },
      { n: 11, at: [0.0127, 0.724, 0.084, 0.0801], area: [0.0186, 0.7279, 0.0723, 0.0723], text: 'Termoska už nie je zelená, ale fialová.' },
      { n: 12, at: [0.1406, 0.7493, 0.0859, 0.0521], area: [0.1465, 0.7533, 0.0742, 0.0443], text: 'Modré klbko vlny v košíku je teraz zelené.' },
      { n: 13, at: [0.6104, 0.3066, 0.0898, 0.043], area: [0.6162, 0.3105, 0.0781, 0.0352], text: 'Koník na polici má modré sedlo a kolieska.' },
      { n: 14, at: [0.5508, 0.3001, 0.0547, 0.0475], area: [0.5566, 0.304, 0.043, 0.0397], text: 'Zlatý zvonček na polici je teraz strieborný.' },
      { n: 15, at: [0.6777, 0.8158, 0.291, 0.0697], area: [0.6836, 0.8216, 0.2792, 0.0586], text: 'Vzor na rukaviciach je zelený namiesto červeného.' },
      { n: 16, at: [0.6348, 0.1348, 0.1387, 0.0645], area: [0.6406, 0.1387, 0.127, 0.0566], text: 'Anjelik a srnka na polici si vymenili miesta.' },
      { n: 17, at: [0.165, 0.1862, 0.1289, 0.0566], area: [0.1709, 0.1901, 0.1172, 0.0488], text: 'Muškát v okne kvitne fialovou farbou.' },
      { n: 18, at: [0.6523, 0.0, 0.1387, 0.0729], area: [0.6582, 0.0039, 0.127, 0.0651], text: 'Zo steny zmizol obrázok s krajinou.' },
      { n: 19, at: [0.7031, 0.7721, 0.1211, 0.0612], area: [0.709, 0.776, 0.1094, 0.0534], text: 'Namiesto hrebeňa leží na stole zvonček.' },
      { n: 20, at: [0.501, 0.4948, 0.0967, 0.0358], area: [0.5068, 0.4987, 0.085, 0.028], text: 'Červené jablká v miske sú teraz zelené.' }
    ]
  }];

  var ROUNDS = [];
  SCENES.forEach(function (s) {
    s.variants.forEach(function (v) {
      ROUNDS.push({
        id: s.id + '-' + v.n,
        image: s.image,
        patch: s.id + '-' + (v.n < 10 ? '0' : '') + v.n + '.webp',
        at: v.at,
        area: { x: v.area[0], y: v.area[1], w: v.area[2], h: v.area[3] },
        text: v.text
      });
    });
  });
  // Scéna je na výšku 2 : 3, takže výška v pomere k šírke je 1,5-krát väčšia.
  var SCENE_RATIO = 1.5;
  var RECENT_KEEP = 10;
  // Nápoveda príde sama: najprv širšia oblasť, potom presné miesto. Skôr aj po niekoľkých chybných ťuknutiach.
  var LEVELS = [{ hintAfter: 3, hintMs: 10000, exactHintMs: 20000 }];
  var DEFAULT_STATE = { level: 1, window: [], totalStars: 0, rounds: 0, recent: [] };
  // Dotyk prstom je nepresný, preto sa ráta aj kúsok okolo zmeneného miesta.
  var TAP_MARGIN = 0.04;
  var SWAP_MS = 700;

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }

  function pickRound(recent) {
    var fresh = ROUNDS.filter(function (s) { return recent.indexOf(s.id) === -1; });
    var pool = fresh.length ? fresh : ROUNDS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = 1;
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var imgBefore = el('img', { class: 'scene-img', alt: '', draggable: 'false' });
    var imgAfter = el('img', { class: 'scene-patch', alt: '', draggable: 'false' });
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
      var s = pickRound(state.recent || []);
      round = { scene: s, phase: 'look', misses: 0, looks: 0, hint: 0 };
      imgBefore.src = DIR + s.image;
      imgAfter.src = DIR + s.patch;
      imgAfter.style.left = (s.at[0] * 100) + '%';
      imgAfter.style.top = (s.at[1] * 100) + '%';
      imgAfter.style.width = (s.at[2] * 100) + '%';
      imgAfter.style.height = (s.at[3] * 100) + '%';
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
        // Kruh okolo zmeny, trikrát väčší ako samotná vec, aby bol dobre viditeľný.
        var d = Math.min(0.6, 3 * Math.max(a.w, a.h * SCENE_RATIO));
        var dh = d / SCENE_RATIO;
        addMark('is-hint is-exact', a.x + a.w / 2 - d / 2, a.y + a.h / 2 - dh / 2, d, dh);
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
      state.recent = (state.recent || []).concat([r.scene.id]).slice(-Math.min(RECENT_KEEP, ROUNDS.length - 1));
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
          body: [el('div', { class: 'result-label', text: r.scene.text }), beforeAfter(r.scene), compare],
          note: stars === 3 ? 'Na prvý raz! Máte bystré oko aj pamäť.' : 'Každé hľadanie precvičuje pozornosť aj pamäť.',
          onNext: startRound
        });
        resultBox.appendChild(panel.node);
        later(function () { panel.node.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 400);
      }, 1200);
    }

    // Priblížený výrez okolo zmeny: vľavo pôvodný stav, vpravo stav po zmene.
    function beforeAfter(s) {
      var a = s.area;
      var zw = Math.min(1, Math.max(0.3, a.w * 2.2, a.h * SCENE_RATIO * 2.2));
      var zh = zw / SCENE_RATIO;
      var x0 = Math.min(1 - zw, Math.max(0, a.x + a.w / 2 - zw / 2));
      var y0 = Math.min(1 - zh, Math.max(0, a.y + a.h / 2 - zh / 2));
      function pane(label, withPatch) {
        var parts = [el('img', { class: 'scene-img', src: DIR + s.image, alt: '', draggable: 'false' })];
        if (withPatch) {
          var p = el('img', { class: 'zoom-patch', src: DIR + s.patch, alt: '', draggable: 'false' });
          p.style.left = (s.at[0] * 100) + '%';
          p.style.top = (s.at[1] * 100) + '%';
          p.style.width = (s.at[2] * 100) + '%';
          p.style.height = (s.at[3] * 100) + '%';
          parts.push(p);
        }
        var inner = el('div', { class: 'zoom-inner' }, parts);
        inner.style.width = (100 / zw) + '%';
        inner.style.height = (100 / zh) + '%';
        inner.style.left = (-x0 / zw * 100) + '%';
        inner.style.top = (-y0 / zh * 100) + '%';
        return el('figure', { class: 'zoom-pane' }, [
          el('div', { class: 'zoom-box', role: 'img', 'aria-label': label }, [inner]),
          el('figcaption', { text: label })
        ]);
      }
      return el('div', { class: 'before-after' }, [pane('Predtým', false), pane('Teraz', true)]);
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
