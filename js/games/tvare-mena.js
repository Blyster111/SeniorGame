/*
 * Hra „Tváre a mená“: ukáže sa 3 až 6 ľudí – tvár, meno a záľuba
 * („Mária rada pečie koláče“). Potom sa tváre ukazujú po jednej
 * a hráč vyberá, ako sa človek volá (na vyšších úrovniach aj čo rád robí).
 * Tváre sú kreslené v pokojnom ilustračnom štýle, každá je iná
 * (účes, farba vlasov, okuliare, oblečenie), aby sa dali rozlíšiť.
 */
(function () {
  'use strict';

  var GAME_ID = 'tvare-mena';
  var el = App.el;

  var NAMES = {
    f: ['Mária', 'Anna', 'Helena', 'Zuzana', 'Eva', 'Katarína', 'Jana', 'Margita', 'Elena', 'Viera', 'Oľga', 'Božena', 'Alžbeta', 'Ľudmila', 'Terézia', 'Agnesa'],
    m: ['Jozef', 'Ján', 'Štefan', 'Peter', 'Milan', 'Pavol', 'Ladislav', 'Vladimír', 'Juraj', 'Karol', 'Ondrej', 'Imrich', 'Rudolf', 'Tibor', 'František', 'Michal']
  };

  // Záľuby v tvare, ktorý sa hodí za „rád / rada“.
  var HOBBIES = [
    'pečie koláče', 'chodí na ryby', 'pracuje v záhrade', 'lúšti krížovky', 'spieva v zbore',
    'hrá šach', 'chodí po horách', 'pletie svetre', 'číta detektívky', 'tancuje',
    'maľuje obrazy', 'hrá na harmonike', 'chová včely', 'varí guláš', 'jazdí na bicykli',
    'pozoruje vtáky', 'hrá karty', 'zbiera známky', 'chodí na huby', 'vyšíva obrusy'
  ];

  /* ---------- Kreslenie tvárí ---------- */

  var SKIN = [
    { base: '#F2D5BF', shade: '#DDB79C' },
    { base: '#EBC6A6', shade: '#D2A685' },
    { base: '#DDB08C', shade: '#C2916D' },
    { base: '#C08E6B', shade: '#A27352' },
    { base: '#94664A', shade: '#7A5139' }
  ];
  var HAIR = [
    { id: 'siva', c: '#A8A6A0', d: '#85837D' },
    { id: 'biela', c: '#E4E0D6', d: '#BDB8AC' },
    { id: 'hneda', c: '#5A4130', d: '#3F2D21' },
    { id: 'cierna', c: '#2E2925', d: '#1A1714' },
    { id: 'plava', c: '#CDAE72', d: '#A88A52' },
    { id: 'gastanova', c: '#8E4E33', d: '#6B3824' },
    { id: 'sediva', c: '#77726B', d: '#5A564F' }
  ];
  var CLOTHES = ['#6F8FAF', '#A86F7C', '#6F8E62', '#B98F4A', '#7E6FA0', '#8C6A55', '#5E7C80', '#B0705A'];
  var BACKS = ['#E6ECEF', '#EFE8DF', '#E9EDE3', '#EEE6EA', '#E8E6F0', '#F1ECDD'];
  var STYLES = {
    f: ['bob', 'drdol', 'kucery', 'dlhe', 'kratke-f'],
    m: ['kratke', 'pleska', 'pesinka', 'kucery-m', 'ustupujuce']
  };

  // Zadná časť vlasov (za hlavou).
  function hairBack(style, h) {
    switch (style) {
      case 'bob':
        return '<path d="M34 54C31 28 45 19 60 19C75 19 89 28 86 54L88 77C82 81 75 79 72 74H48C45 79 38 81 32 77Z" fill="' + h.c + '"/>';
      case 'dlhe':
        return '<path d="M34 50C30 25 45 17 60 17C75 17 90 25 86 50L93 102C82 106 73 101 70 93H50C47 101 38 106 27 102Z" fill="' + h.c + '"/>';
      case 'drdol':
        return '<circle cx="60" cy="19" r="11" fill="' + h.c + '" stroke="' + h.d + '" stroke-width="0.8"/>' +
          '<path d="M52 17C56 14 64 14 68 17" fill="none" stroke="' + h.d + '" stroke-width="0.8"/>';
      default:
        return '';
    }
  }

  // Predná časť vlasov (cez čelo).
  function hairFront(style, h) {
    var c = h.c, d = h.d;
    switch (style) {
      case 'bob':
        return '<path d="M37 50C36 30 47 23 60 23C73 23 84 30 83 50C79 38 70 33 58 34C49 35 41 41 37 50Z" fill="' + c + '"/>' +
          '<path d="M58 34C52 30 46 31 42 36" fill="none" stroke="' + d + '" stroke-width="0.9"/>';
      case 'dlhe':
        return '<path d="M37 52C35 30 47 22 60 23C73 22 85 30 83 52C80 38 70 31 60 30C50 31 40 38 37 52Z" fill="' + c + '"/>' +
          '<path d="M60 24V31" stroke="' + d + '" stroke-width="0.9"/>';
      case 'drdol':
        return '<path d="M37 50C36 31 47 25 60 25C73 25 84 31 83 50C80 39 71 33 60 33C49 33 40 39 37 50Z" fill="' + c + '"/>' +
          '<path d="M44 34C50 29 70 29 76 34" fill="none" stroke="' + d + '" stroke-width="0.8"/>';
      case 'kucery':
      case 'kucery-m':
        var big = style === 'kucery';
        var out = '<path d="M36 52C35 30 47 23 60 23C73 23 85 30 84 52C80 40 72 34 60 34C48 34 40 40 36 52Z" fill="' + c + '"/>';
        var n = big ? 11 : 9, rx = big ? 25 : 23, ry = big ? 28 : 26, r = big ? 6.5 : 5;
        for (var i = 0; i < n; i++) {
          var a = Math.PI * (1.05 + 0.9 * i / (n - 1));
          var x = 60 + Math.cos(a) * rx, y = 50 + Math.sin(a) * ry;
          out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + c + '" stroke="' + d + '" stroke-width="0.6"/>';
        }
        return out;
      case 'kratke-f':
        return '<path d="M36 54C34 29 47 21 61 22C75 22 86 31 84 52C81 41 74 36 66 35C60 40 48 42 40 44C38 47 37 50 36 54Z" fill="' + c + '"/>' +
          '<path d="M66 35C60 40 50 42 42 43" fill="none" stroke="' + d + '" stroke-width="0.9"/>';
      case 'kratke':
        return '<path d="M37 48C36 30 47 24 60 24C73 24 84 30 83 48C80 39 72 35 60 35C48 35 40 39 37 48Z" fill="' + c + '"/>';
      case 'pesinka':
        return '<path d="M37 49C35 30 46 23 60 23C74 23 85 30 83 49C81 40 76 35 68 33C60 32 50 34 44 38C41 41 38 45 37 49Z" fill="' + c + '"/>' +
          '<path d="M50 25C47 29 45 33 44 38" fill="none" stroke="' + d + '" stroke-width="0.9"/>';
      case 'pleska':
        return '<path d="M37 58C35 49 37 42 41 38L44 47C41 50 40 54 39 59Z" fill="' + c + '"/>' +
          '<path d="M83 58C85 49 83 42 79 38L76 47C79 50 80 54 81 59Z" fill="' + c + '"/>';
      case 'ustupujuce':
        return '<path d="M37 52C35 38 39 31 45 28C44 34 42 40 41 46Z" fill="' + c + '"/>' +
          '<path d="M83 52C85 38 81 31 75 28C76 34 78 40 79 46Z" fill="' + c + '"/>' +
          '<path d="M49 27C55 24 65 24 71 27C66 29 54 29 49 27Z" fill="' + c + '" opacity="0.8"/>';
      default:
        return '';
    }
  }

  function portraitSvg(p) {
    var s = p.skin, h = p.hair;
    var stroke = 'stroke="' + s.shade + '" stroke-width="0.8"';
    var collar = p.sex === 'f'
      ? '<path d="M50 84L60 97L70 84" fill="' + s.base + '" ' + stroke + '/>'
      : '<path d="M48 84L60 94L72 84" fill="' + s.base + '"/><path d="M47 83L55 99L60 94L65 99L73 83" fill="#F4F1EA" stroke="#C9C3B6" stroke-width="0.8"/>';
    // výrez: hlava a kúsok ramien, aby bola tvár čo najväčšia
    var out = '<svg viewBox="16 6 88 88" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect width="120" height="120" fill="' + p.back + '"/>' +
      hairBack(p.style, h) +
      // ramená a oblečenie
      '<path d="M10 122C13 96 33 86 60 86C87 86 107 96 110 122Z" fill="' + p.clothes + '"/>' +
      '<path d="M10 122C13 96 33 86 60 86C87 86 107 96 110 122" fill="none" stroke="#000" stroke-opacity="0.15" stroke-width="0.8"/>' +
      // krk
      '<path d="M51 70V86C55 89 65 89 69 86V70Z" fill="' + s.shade + '"/>' +
      collar +
      // uši a hlava
      '<ellipse cx="38" cy="56" rx="4" ry="6" fill="' + s.base + '" ' + stroke + '/>' +
      '<ellipse cx="82" cy="56" rx="4" ry="6" fill="' + s.base + '" ' + stroke + '/>' +
      '<ellipse cx="60" cy="52" rx="22" ry="26" fill="' + s.base + '" ' + stroke + '/>';
    if (p.earrings) {
      out += '<circle cx="38" cy="64" r="1.8" fill="#D9C27A" stroke="#A8904A" stroke-width="0.5"/>' +
        '<circle cx="82" cy="64" r="1.8" fill="#D9C27A" stroke="#A8904A" stroke-width="0.5"/>';
    }
    // obočie, oči, nos, ústa
    out += '<path d="M47 46Q52 43.5 56 45.5M64 45.5Q68 43.5 73 46" fill="none" stroke="' + h.d + '" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="52" rx="2" ry="2.3" fill="#2E2925"/><ellipse cx="68" cy="52" rx="2" ry="2.3" fill="#2E2925"/>' +
      '<path d="M60 54C59 59 58 61 57 62.5C58.5 63.5 61 63.5 62.5 62.5" fill="none" stroke="' + s.shade + '" stroke-width="1.1" stroke-linecap="round"/>' +
      '<path d="M53.5 68.5Q60 72.5 66.5 68.5" fill="none" stroke="#9A5B4F" stroke-width="1.5" stroke-linecap="round"/>' +
      '<ellipse cx="48" cy="62" rx="4" ry="2.4" fill="#D98C7A" opacity="0.18"/><ellipse cx="72" cy="62" rx="4" ry="2.4" fill="#D98C7A" opacity="0.18"/>';
    if (p.older) {
      // jemné vrásky – vek, nie karikatúra
      out += '<path d="M43 53Q44.5 55 44 57M77 53Q75.5 55 76 57M51 66Q49 69 50 72M69 66Q71 69 70 72" fill="none" stroke="' + s.shade + '" stroke-width="0.7" stroke-linecap="round"/>';
    }
    if (p.mustache) {
      out += '<path d="M52 66.5C55 63.5 58 64 60 65.5C62 64 65 63.5 68 66.5C65 67.5 62 67 60 66.3C58 67 55 67.5 52 66.5Z" fill="' + h.c + '" stroke="' + h.d + '" stroke-width="0.6"/>';
    }
    if (p.beard) {
      out += '<path d="M38.5 56C39 72 48 79 60 79C72 79 81 72 81.5 56C79 66 74 72 68 72.5C64 70.5 56 70.5 52 72.5C46 72 41 66 38.5 56Z" fill="' + h.c + '" stroke="' + h.d + '" stroke-width="0.6"/>';
    }
    out += hairFront(p.style, h);
    if (p.glasses === 'okrúhle') {
      out += '<g fill="#FFFFFF" fill-opacity="0.15" stroke="#4A3F38" stroke-width="1.3">' +
        '<circle cx="52" cy="52" r="6.5"/><circle cx="68" cy="52" r="6.5"/></g>' +
        '<path d="M58.5 51.5Q60 50 61.5 51.5M45.5 51L39 49M74.5 51L81 49" fill="none" stroke="#4A3F38" stroke-width="1.2"/>';
    } else if (p.glasses === 'hranaté') {
      out += '<g fill="#FFFFFF" fill-opacity="0.15" stroke="#6B4A3A" stroke-width="1.5">' +
        '<rect x="44.5" y="47" width="14" height="10" rx="2.5"/><rect x="61.5" y="47" width="14" height="10" rx="2.5"/></g>' +
        '<path d="M58.5 51Q60 49.5 61.5 51M44.5 50L39 49M75.5 50L81 49" fill="none" stroke="#6B4A3A" stroke-width="1.3"/>';
    }
    return out + '</svg>';
  }

  /* ---------- Výber ľudí do kola ---------- */

  function rand(n) { return Math.floor(Math.random() * n); }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rand(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Každý človek v kole má iný účes, inú farbu vlasov, iné oblečenie aj pozadie,
  // a mená sa nezačínajú rovnakým písmenom – aby sa nedali ľahko pomýliť.
  function makePeople(count) {
    var women = Math.max(1, Math.min(count - 1, Math.round(count / 2) + (Math.random() < 0.5 ? 0 : -1 + rand(2))));
    var sexes = shuffle(Array.apply(null, Array(count)).map(function (_, i) { return i < women ? 'f' : 'm'; }));
    var styles = { f: shuffle(STYLES.f), m: shuffle(STYLES.m) };
    var hairs = shuffle(HAIR), clothes = shuffle(CLOTHES), backs = shuffle(BACKS), hobbies = shuffle(HOBBIES);
    var names = { f: shuffle(NAMES.f), m: shuffle(NAMES.m) };
    var usedLetters = [];
    var glassesLeft = shuffle(['okrúhle', 'hranaté', null, null, null, 'okrúhle']);
    return sexes.map(function (sex, i) {
      var name;
      do { name = names[sex].shift(); } while (usedLetters.indexOf(name[0]) !== -1 && names[sex].length);
      usedLetters.push(name[0]);
      var hair = hairs[i % hairs.length];
      var style = styles[sex][i % styles[sex].length];
      var older = hair.id === 'siva' || hair.id === 'biela' || hair.id === 'sediva';
      return {
        id: i, sex: sex, name: name, hobby: hobbies[i],
        skin: SKIN[rand(SKIN.length)], hair: hair, style: style,
        clothes: clothes[i % clothes.length], back: backs[i % backs.length],
        glasses: glassesLeft[i], older: older,
        earrings: sex === 'f' && Math.random() < 0.5,
        beard: sex === 'm' && style !== 'kucery-m' && Math.random() < 0.3,
        mustache: sex === 'm' && Math.random() < 0.35
      };
    });
  }

  function likes(p) { return p.sex === 'f' ? 'rada' : 'rád'; }
  function hobbySentence(p) { return cap(likes(p)) + ' ' + p.hobby + '.'; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- Úrovne ---------- */

  // people = koľko ľudí, hobby = pýtať sa aj na záľubu, extra = mená navyše medzi možnosťami
  var LEVELS = [
    { people: 3, hobby: false, extra: 0 },
    { people: 4, hobby: false, extra: 0 },
    { people: 4, hobby: true, extra: 0 },
    { people: 5, hobby: false, extra: 0 },
    { people: 5, hobby: true, extra: 0 },
    { people: 6, hobby: false, extra: 1 },
    { people: 6, hobby: true, extra: 1 },
    { people: 6, hobby: true, extra: 2 }
  ];

  function nextLevel(state, ratio, replays) {
    var change = 0;
    if (ratio === 1 && !replays && state.level < LEVELS.length) change = 1;
    else if (ratio < 0.5 && state.level > 1) change = -1;
    state.level += change;
    return change;
  }

  var DEFAULT_STATE = { level: 1, totalStars: 0, rounds: 0 };
  var TIP_ROUNDS = 3;

  function sfx(name, opts) { if (App.sound) App.sound.play(name, opts); }

  function clampLevel(level) {
    return Math.min(LEVELS.length, Math.max(1, level | 0 || 1));
  }

  /* ---------- Hra ---------- */

  function mount(container, api) {
    var state = App.loadGameState(GAME_ID, DEFAULT_STATE);
    state.level = clampLevel(state.level);
    var round = null;
    var timers = [];

    var instruction = el('p', { class: 'instruction', 'aria-live': 'polite' });
    var tip = el('p', { class: 'bead-tip' });
    var grid = el('div', { class: 'faces-grid' });
    var learnBox = el('section', { class: 'faces-learn' }, [grid]);
    var readyBtn = el('button', {
      class: 'btn btn-primary btn-big', type: 'button', text: 'Mám to zapamätané', onclick: function () { beginQuiz(); }
    });
    var learnActions = el('div', { class: 'actions' }, [readyBtn]);

    var counter = el('p', { class: 'face-counter' });
    var bigFace = el('div', { class: 'face-big' });
    var question = el('h2', { class: 'face-question' });
    var options = el('div', { class: 'face-options', role: 'group' });
    var feedback = el('p', { class: 'feedback', 'aria-live': 'polite' });
    var nextBtn = el('button', { class: 'btn btn-primary btn-big', type: 'button', text: 'Ďalej', onclick: function () { advance(); } });
    var replayBtn = el('button', {
      class: 'btn btn-secondary', type: 'button', text: 'Ukázať všetkých znova (−1 hviezdička)', onclick: function () { replay(); }
    });
    var quizActions = el('div', { class: 'actions' }, [nextBtn, replayBtn]);
    var quizBox = el('section', { class: 'faces-quiz' }, [counter, bigFace, question, options, feedback, quizActions]);
    var resultBox = el('div');

    [instruction, tip, learnBox, learnActions, quizBox, resultBox].forEach(function (n) { container.appendChild(n); });

    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function updateStatus() { api.setStatus(state.level, LEVELS.length, state.totalStars); }

    function startRound() {
      clearTimers();
      var cfg = LEVELS[state.level - 1];
      var people = makePeople(cfg.people);
      // Otázky: najprv meno ku každej tvári; ak sa pýtame aj na záľubu, hneď po mene.
      var order = shuffle(people);
      var questions = [];
      order.forEach(function (p) {
        questions.push({ kind: 'name', person: p });
        if (cfg.hobby) questions.push({ kind: 'hobby', person: p });
      });
      var extraNames = [];
      if (cfg.extra) {
        var taken = people.map(function (p) { return p.name; });
        var pool = shuffle(NAMES.f.concat(NAMES.m)).filter(function (n) { return taken.indexOf(n) === -1; });
        extraNames = pool.slice(0, cfg.extra);
      }
      var extraHobbies = shuffle(HOBBIES.filter(function (h) {
        return !people.some(function (p) { return p.hobby === h; });
      })).slice(0, cfg.extra);
      round = {
        cfg: cfg, people: people, questions: questions, index: 0,
        extraNames: extraNames, extraHobbies: extraHobbies,
        firstTry: 0, missed: false, replays: 0, phase: 'learn'
      };
      resultBox.textContent = '';
      showLearn();
      updateStatus();
    }

    function card(p) {
      var art = el('div', { class: 'face-portrait' });
      art.innerHTML = portraitSvg(p);
      return el('figure', { class: 'face-card', 'aria-label': p.name + '. ' + hobbySentence(p) }, [
        art,
        el('figcaption', {}, [
          el('span', { class: 'face-name', text: p.name }),
          el('span', { class: 'face-hobby', text: hobbySentence(p) })
        ])
      ]);
    }

    function showLearn() {
      var r = round;
      r.phase = 'learn';
      grid.textContent = '';
      grid.style.setProperty('--count', r.people.length);
      r.people.forEach(function (p, i) {
        var c = card(p);
        c.style.setProperty('--i', i);
        grid.appendChild(c);
      });
      learnBox.hidden = false;
      learnActions.hidden = false;
      quizBox.hidden = true;
      var n = r.people.length;
      instruction.textContent = 'Zoznámte sa: ' + n + ' ' + App.plural(n, 'človek', 'ľudia', 'ľudí') +
        '. Zapamätajte si, ako sa volajú' + (r.cfg.hobby ? ' a čo radi robia.' : '.') + ' Nikam sa neponáhľajte.';
      tip.hidden = state.rounds >= TIP_ROUNDS;
      tip.textContent = 'Rada: spojte si meno so záľubou alebo s niečím na tvári, napríklad „' +
        r.people[0].name + ' ' + r.people[0].hobby + '“. Povedzte si to nahlas.';
      sfx('show');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function beginQuiz() {
      var r = round;
      if (r.phase !== 'learn') return;
      r.phase = 'quiz';
      sfx('cover');
      learnBox.hidden = true;
      learnActions.hidden = true;
      tip.hidden = true;
      quizBox.hidden = false;
      instruction.textContent = 'Teraz uvidíte tváre po jednej.';
      showQuestion();
    }

    function replay() {
      var r = round;
      if (!r || r.phase !== 'quiz') return;
      r.replays++;
      showLearn();
      readyBtn.textContent = 'Pokračovať';
    }

    function showQuestion() {
      var r = round;
      var q = r.questions[r.index];
      var p = q.person;
      r.missed = false;
      r.answered = false;
      bigFace.innerHTML = portraitSvg(p);
      bigFace.classList.remove('is-right');
      bigFace.classList.add('is-in');
      later(function () { bigFace.classList.remove('is-in'); }, 500);
      var nameQs = r.questions.filter(function (x) { return x.kind === 'name'; }).length;
      var personNo = r.questions.slice(0, r.index + 1).filter(function (x) { return x.kind === 'name'; }).length;
      counter.textContent = 'Osoba ' + personNo + ' z ' + nameQs;

      var choices;
      if (q.kind === 'name') {
        question.textContent = 'Ako sa volá?';
        choices = shuffle(r.people.map(function (x) { return x.name; }).concat(r.extraNames));
      } else {
        question.textContent = 'Čo ' + likes(p) + ' robí ' + p.name + '?';
        choices = shuffle(r.people.map(function (x) { return x.hobby; }).concat(r.extraHobbies));
      }
      options.className = 'face-options' + (q.kind === 'hobby' ? ' is-hobby' : '');
      options.setAttribute('aria-label', question.textContent);
      options.textContent = '';
      choices.forEach(function (text) {
        var b = el('button', { class: 'face-option', type: 'button', text: q.kind === 'hobby' ? cap(text) : text });
        b.addEventListener('click', function () { answer(b, text); });
        options.appendChild(b);
      });
      feedback.textContent = '';
      feedback.className = 'feedback';
      nextBtn.hidden = true;
      replayBtn.hidden = false;
      readyBtn.textContent = 'Mám to zapamätané';
    }

    function answer(btn, text) {
      var r = round;
      if (r.phase !== 'quiz' || r.answered) return;
      var q = r.questions[r.index];
      var p = q.person;
      var right = q.kind === 'name' ? text === p.name : text === p.hobby;
      if (!right) {
        r.missed = true;
        sfx('wrong');
        btn.disabled = true;
        btn.classList.add('is-wrong');
        feedback.className = 'feedback hint';
        feedback.textContent = q.kind === 'name'
          ? 'Toto je niekto iný. Skúste ešte raz.'
          : 'To robí niekto iný. Skúste ešte raz.';
        return;
      }
      r.answered = true;
      if (!r.missed) r.firstTry++;
      sfx('right', { step: Math.min(r.index, 7) });
      btn.classList.add('is-right');
      bigFace.classList.add('is-right');
      Array.prototype.forEach.call(options.children, function (b) { b.disabled = true; });
      feedback.className = 'feedback ok';
      feedback.textContent = q.kind === 'name'
        ? 'Áno, to je ' + p.name + '. ' + hobbySentence(p)
        : 'Áno, ' + p.name + ' ' + likes(p) + ' ' + p.hobby + '.';
      var last = r.index === r.questions.length - 1;
      nextBtn.textContent = last ? 'Pozrieť výsledok' : 'Ďalej';
      nextBtn.hidden = false;
      replayBtn.hidden = true;
      nextBtn.focus({ preventScroll: true });
      later(function () { nextBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 100);
    }

    function advance() {
      var r = round;
      if (r.phase !== 'quiz' || !r.answered) return;
      if (r.index < r.questions.length - 1) {
        r.index++;
        showQuestion();
        sfx('tap');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        finish();
      }
    }

    function levelNote(change) {
      var cfg = LEVELS[state.level - 1];
      if (change > 0) {
        return 'Výborne! V ďalšom kole ' + (cfg.hobby && !LEVELS[state.level - 2].hobby
          ? 'sa budem pýtať aj na záľuby.'
          : 'spoznáte ' + cfg.people + ' ' + App.plural(cfg.people, 'človeka', 'ľudí', 'ľudí') + '.');
      }
      if (change < 0) return 'Ďalšie kolo bude o niečo ľahšie, nech sa vám hrá príjemne.';
      if (state.level === LEVELS.length) return 'Ste na najvyššej úrovni. Klobúk dole!';
      return 'Keď všetko uhádnete na prvý raz, pribudne ďalší človek alebo otázka.';
    }

    function finish() {
      var r = round;
      r.phase = 'done';
      var total = r.questions.length;
      var ratio = r.firstTry / total;
      var stars = Math.max(1, (ratio === 1 ? 3 : ratio >= 0.6 ? 2 : 1) - r.replays);
      state.totalStars += stars;
      state.rounds++;
      var change = nextLevel(state, ratio, r.replays);
      App.saveGameState(GAME_ID, state);
      updateStatus();

      quizBox.hidden = true;
      instruction.textContent = 'Dnes ste sa zoznámili s týmito ľuďmi:';
      // Na záver ešte raz všetci pokope – zopakovanie pomáha zapamätať.
      var recap = el('div', { class: 'faces-grid faces-recap' });
      r.people.forEach(function (p) { recap.appendChild(card(p)); });
      var panel = App.resultPanel({
        stars: stars,
        body: [
          el('div', { class: 'result-label', text: 'Na prvý raz správne: ' + r.firstTry + ' z ' + total + '.' }),
          recap
        ],
        note: levelNote(change),
        onNext: startRound
      });
      resultBox.appendChild(panel.node);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    startRound();
    return clearTimers;
  }

  // Ukážkové tváre pre kartičku hry na úvodnej obrazovke.
  var PREVIEW = [
    { sex: 'f', skin: SKIN[0], hair: HAIR[0], style: 'drdol', clothes: '#A86F7C', back: '#EEE6EA', glasses: 'okrúhle', older: true, earrings: true },
    { sex: 'm', skin: SKIN[2], hair: HAIR[2], style: 'pesinka', clothes: '#6F8FAF', back: '#E6ECEF', mustache: true }
  ];

  App.registerGame({
    id: GAME_ID,
    title: 'Tváre a mená',
    description: 'Zoznámte sa s ľuďmi a ich záľubami. Potom priraďte mená k tváram.',
    theme: 'violet',
    preview:
      '<svg viewBox="0 0 100 100">' +
      '<svg x="4" y="8" width="56" height="56" viewBox="16 6 88 88">' + portraitSvg(PREVIEW[0]).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>' +
      '<svg x="40" y="38" width="56" height="56" viewBox="16 6 88 88">' + portraitSvg(PREVIEW[1]).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>' +
      '</svg>',
    levels: LEVELS.length,
    mount: mount
  });
})();
