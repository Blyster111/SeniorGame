/*
 * Hra „Spoj, čo k sebe patrí“: spájanie slov do ustálených spojení a začiatkov prísloví s ich koncom.
 */
(function () {
  'use strict';

  var GAME_ID = 'spoj-dvojice';
  var el = App.el;

  // Prídavné meno má rod podstatného mena, takže väčšina krížových kombinácií gramaticky nesedí.
  var PHRASES = [
    ['Východné', 'Slovensko'], ['Hlavné', 'mesto'], ['Rozbúrené', 'more'], ['Nemocničné', 'oddelenie'],
    ['Pouličné', 'osvetlenie'], ['Vtáčie', 'hniezdo'], ['Kuracie', 'mäso'], ['Kravské', 'mlieko'],
    ['Veľkonočné', 'vajíčko'], ['Jarné', 'upratovanie'], ['Obilné', 'pole'],
    ['Presný', 'čas'], ['Opustený', 'ostrov'], ['Zubný', 'kaz'], ['Prestupný', 'rok'],
    ['Strážny', 'anjel'], ['Súkromný', 'pozemok'], ['Maďarský', 'guláš'], ['Listnatý', 'strom'],
    ['Slnečnicový', 'olej'], ['Zimný', 'kabát'], ['Vianočný', 'stromček'], ['Nočný', 'stolík'],
    ['Hasičský', 'zbor'], ['Krvný', 'tlak'], ['Bylinkový', 'čaj'], ['Včelí', 'med'],
    ['Rodný', 'list'], ['Vodovodný', 'kohútik'], ['Telefónny', 'zoznam'], ['Poštový', 'holub'],
    ['Smetný', 'kôš'], ['Ľadový', 'medveď'], ['Hokejový', 'zápas'], ['Kuchynský', 'stôl'],
    ['Šijací', 'stroj'], ['Prací', 'prášok'], ['Mliečny', 'zub'], ['Snubný', 'prsteň'],
    ['Morský', 'koník'], ['Zemný', 'plyn'], ['Svätý', 'Mikuláš'], ['Nedeľný', 'obed'],
    ['Pletený', 'sveter'], ['Veterný', 'mlyn'], ['Rodinný', 'album'],
    ['Školská', 'taška'], ['Poštová', 'schránka'], ['Horská', 'chata'], ['Lesná', 'jahoda'],
    ['Polárna', 'žiara'], ['Zubná', 'kefka'], ['Mliečna', 'čokoláda'], ['Slepačia', 'polievka'],
    ['Kyslá', 'kapusta'], ['Telefónna', 'búdka'], ['Čerpacia', 'stanica'], ['Autobusová', 'zastávka'],
    ['Zdravotná', 'sestra'], ['Krstná', 'mama'], ['Svadobná', 'torta'], ['Kachľová', 'pec'],
    ['Prvá', 'pomoc'], ['Tichá', 'noc'], ['Dlhá', 'chvíľa'], ['Kostolná', 'veža'],
    ['Minútová', 'ručička'], ['Ranná', 'káva'],
    ['Bryndzové', 'halušky'], ['Slnečné', 'okuliare'], ['Liečivé', 'bylinky'], ['Ovocné', 'knedle'],
    ['Vlnené', 'ponožky'], ['Gumené', 'čižmy'], ['Zemiakové', 'placky']
  ];

  var PROVERBS = [
    ['Bez práce', 'nie sú koláče.'],
    ['Ráno múdrejšie', 'ako večer.'],
    ['Kto druhému jamu kope,', 'sám do nej padne.'],
    ['Darovanému koňovi', 'na zuby nepozeraj.'],
    ['Aký otec,', 'taký syn.'],
    ['Lepší vrabec v hrsti', 'ako holub na streche.'],
    ['Kto skoro ráno vstáva,', 'tomu Pán Boh požehnáva.'],
    ['Tichá voda', 'brehy myje.'],
    ['Čo môžeš urobiť dnes,', 'neodkladaj na zajtra.'],
    ['Všetko zlé', 'je na niečo dobré.'],
    ['Kto sa smeje naposledy,', 'ten sa smeje najlepšie.'],
    ['Komu niet rady,', 'tomu niet pomoci.'],
    ['Trpezlivosť', 'ruže prináša.'],
    ['Jablko nepadá', 'ďaleko od stromu.'],
    ['Opakovanie', 'je matka múdrosti.'],
    ['Kde sa dvaja bijú,', 'tretí víťazí.'],
    ['Hlad je', 'najlepší kuchár.'],
    ['Na hrubé vrece', 'hrubá záplata.'],
    ['Vrana k vrane', 'sadá.'],
    ['Kto nič nerobí,', 'nič nepokazí.'],
    ['Ako sa do hory volá,', 'tak sa z hory ozýva.'],
    ['Nie je všetko zlato,', 'čo sa blyští.']
  ];

  var LEVELS = [
    { kind: 'phrase', pairs: 4 },
    { kind: 'phrase', pairs: 5 },
    { kind: 'phrase', pairs: 6 },
    { kind: 'proverb', pairs: 4 },
    { kind: 'phrase', pairs: 7 },
    { kind: 'proverb', pairs: 5 },
    { kind: 'phrase', pairs: 8 },
    { kind: 'proverb', pairs: 6 }
  ];

  var DEFAULT_STATE = { level: 1, window: [], totalStars: 0, rounds: 0, recent: [] };
  var PAIR_COLORS = 8;
  var WRONG_MS = 700;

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

  function keyOf(pair) { return pair[0] + '|' + pair[1]; }

  function pickPairs(pool, count, recent) {
    var ordered = shuffle(pool.filter(function (p) { return recent.indexOf(keyOf(p)) === -1; }))
      .concat(shuffle(pool.filter(function (p) { return recent.indexOf(keyOf(p)) !== -1; })));
    var picked = [];
    var usedLeft = {}, usedRight = {};
    for (var i = 0; i < ordered.length && picked.length < count; i++) {
      var p = ordered[i];
      var l = p[0].toLowerCase(), r = p[1].toLowerCase();
      if (usedLeft[l] || usedRight[r]) continue;
      usedLeft[l] = usedRight[r] = true;
      picked.push(p);
    }
    return picked;
  }

  // Pravý stĺpec premiešaný tak, aby čo najmenej dvojíc stálo hneď vedľa seba.
  function rightOrder(n) {
    var best = null, bestFixed = n + 1;
    for (var t = 0; t < 30 && bestFixed > 0; t++) {
      var order = shuffle(Array.from({ length: n }, function (_, i) { return i; }));
      var fixed = order.filter(function (v, i) { return v === i; }).length;
      if (fixed < bestFixed) { best = order; bestFixed = fixed; }
    }
    return best;
  }

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = clampLevel(state.level);
    var timers = [];
    var round = null;

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var board = el('div', { class: 'match' });
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    var hintBtn = el('button', {
      class: 'btn btn-secondary', type: 'button',
      text: 'Poradiť jednu dvojicu (−1 hviezdička)',
      onclick: giveHint
    });
    var actions = el('div', { class: 'actions' }, [hintBtn]);
    var resultBox = el('div');
    [instruction, board, feedback, actions, resultBox].forEach(function (n) { container.appendChild(n); });

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function updateStatus() { api.setStatus(state.level, LEVELS.length, state.totalStars); }

    function startRound() {
      clearTimers();
      var cfg = LEVELS[state.level - 1];
      var pairs = pickPairs(cfg.kind === 'proverb' ? PROVERBS : PHRASES, cfg.pairs, state.recent);
      round = {
        cfg: cfg, pairs: pairs, matched: 0, mistakes: 0, hints: 0,
        selected: null, left: [], right: [], done: false
      };

      board.textContent = '';
      board.className = 'match' + (cfg.kind === 'proverb' ? ' match-long' : '');
      var leftCol = el('div', { class: 'match-col', role: 'group', 'aria-label': cfg.kind === 'proverb' ? 'Začiatky prísloví' : 'Prvé slová' });
      var rightCol = el('div', { class: 'match-col', role: 'group', 'aria-label': cfg.kind === 'proverb' ? 'Konce prísloví' : 'Druhé slová' });
      var leftOrder = shuffle(pairs.map(function (_, i) { return i; }));
      var rOrder = rightOrder(pairs.length);

      leftOrder.forEach(function (pairIdx) {
        var tile = makeTile('left', pairIdx, pairs[pairIdx][0]);
        round.left[pairIdx] = tile;
        leftCol.appendChild(tile);
      });
      rOrder.forEach(function (pos) {
        var pairIdx = leftOrder[pos];
        var tile = makeTile('right', pairIdx, pairs[pairIdx][1]);
        round.right[pairIdx] = tile;
        rightCol.appendChild(tile);
      });
      board.appendChild(leftCol);
      board.appendChild(rightCol);

      instruction.textContent = cfg.kind === 'proverb'
        ? 'Spojte začiatok príslovia s jeho koncom.'
        : 'Ťuknite na slovo vľavo a potom na slovo vpravo, ktoré k nemu patrí.';
      feedback.textContent = '';
      feedback.className = 'feedback';
      actions.hidden = false;
      hintBtn.disabled = false;
      resultBox.textContent = '';
      updateStatus();
    }

    function makeTile(side, pairIdx, text) {
      var tile = el('button', { class: 'tile', type: 'button', 'aria-pressed': 'false', text: text });
      tile.addEventListener('click', function () { tapTile(side, pairIdx, tile); });
      return tile;
    }

    function select(sel) {
      if (round.selected) {
        round.selected.tile.classList.remove('selected');
        round.selected.tile.setAttribute('aria-pressed', 'false');
      }
      round.selected = sel;
      if (sel) {
        sel.tile.classList.add('selected');
        sel.tile.setAttribute('aria-pressed', 'true');
      }
    }

    function tapTile(side, pairIdx, tile) {
      var r = round;
      if (r.done || tile.classList.contains('matched')) return;
      var sel = r.selected;
      if (!sel || sel.side === side) {
        select(sel && sel.tile === tile ? null : { side: side, pairIdx: pairIdx, tile: tile });
        sfx('tap');
        return;
      }
      select(null);
      if (sel.pairIdx === pairIdx) {
        markMatched(pairIdx);
        return;
      }
      r.mistakes++;
      sfx('wrong');
      [sel.tile, tile].forEach(function (t) {
        t.classList.add('wrong');
        later(function () { t.classList.remove('wrong'); }, WRONG_MS);
      });
      feedback.className = 'feedback';
      feedback.textContent = 'Tieto k sebe nepatria. Skúste inú dvojicu.';
    }

    function markMatched(pairIdx) {
      var r = round;
      var n = r.matched + 1;
      [r.left[pairIdx], r.right[pairIdx]].forEach(function (t) {
        t.classList.remove('hint', 'selected', 'wrong');
        t.classList.add('matched');
        t.style.setProperty('--pc', 'var(--pair-' + ((n - 1) % PAIR_COLORS) + ')');
        t.setAttribute('data-n', n);
        t.setAttribute('aria-pressed', 'false');
        t.setAttribute('aria-disabled', 'true');
      });
      r.matched = n;
      if (r.matched < r.pairs.length) sfx('right', { step: n - 1 }); // posledná dvojica zaznie záverečnou melódiou
      var p = r.pairs[pairIdx];
      feedback.className = 'feedback ok';
      feedback.textContent = 'Správne: ' + p[0] + ' ' + p[1];
      if (r.matched === r.pairs.length) finishRound();
    }

    function giveHint() {
      var r = round;
      if (r.done) return;
      var open = r.pairs.map(function (_, i) { return i; })
        .filter(function (i) { return !r.left[i].classList.contains('matched'); });
      if (!open.length) return;
      // Ak je vybrané slovo, poradí sa práve k nemu.
      var target = r.selected ? r.selected.pairIdx : open[rand(open.length)];
      select(null);
      r.hints++;
      sfx('show');
      [r.left[target], r.right[target]].forEach(function (t) { t.classList.add('hint'); });
      feedback.className = 'feedback';
      feedback.textContent = 'Blikajúce políčka patria k sebe. Ťuknite na ne.';
    }

    function finishRound() {
      var r = round;
      r.done = true;
      actions.hidden = true;
      instruction.textContent = 'Všetko je spojené!';

      var stars = App.starsFor(r.mistakes + r.hints * 2);
      state.totalStars += stars;
      state.rounds++;
      state.recent = state.recent.concat(r.pairs.map(keyOf)).slice(-40);
      var change = App.adaptLevel(state, stars >= 2, LEVELS.length);
      App.saveGameState(GAME_ID, state);
      updateStatus();

      var list = el('ul', { class: 'result-list' });
      r.pairs.forEach(function (p) { list.appendChild(el('li', { text: p[0] + ' ' + p[1] })); });

      var panel = App.resultPanel({
        stars: stars,
        body: [
          el('div', { class: 'result-label', text: r.cfg.kind === 'proverb' ? 'Prečítajte si príslovia ešte raz:' : 'Prečítajte si spojenia ešte raz:' }),
          list
        ],
        note: App.levelNote(change, state.level, stars === 3 ? 'Spojili ste všetko bez jedinej chyby.' : ''),
        onNext: startRound
      });
      resultBox.appendChild(panel.node);
      later(function () {
        panel.node.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }, 400);
    }

    startRound();
    return clearTimers;
  }

  App.registerGame({
    id: GAME_ID,
    title: 'Spoj, čo k sebe patrí',
    description: 'Spojte slová, ktoré k sebe patria, napríklad „Východné“ a „Slovensko“. Neskôr aj príslovia.',
    theme: 'blue',
    preview:
      '<svg viewBox="0 0 100 100">' +
      '<rect x="4" y="8" width="36" height="20" rx="5" fill="#F8E7AF" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="4" y="40" width="36" height="20" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="4" y="72" width="36" height="20" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="60" y="8" width="36" height="20" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="60" y="40" width="36" height="20" rx="5" fill="#fff" stroke="currentColor" stroke-width="3"/>' +
      '<rect x="60" y="72" width="36" height="20" rx="5" fill="#F8E7AF" stroke="currentColor" stroke-width="3"/>' +
      '<path d="M40 18 C52 18 48 82 60 82" fill="none" stroke="#1E2B3A" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="40" cy="18" r="4.5" fill="#1E2B3A"/><circle cx="60" cy="82" r="4.5" fill="#1E2B3A"/>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
