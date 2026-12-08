/*
 * Jemné zvukové efekty pre všetky hry. Zvuky sa tvoria priamo v prehliadači (Web Audio),
 * takže nie sú potrebné žiadne zvukové súbory a fungujú aj bez internetu.
 * Použitie v hre: App.sound.play('bead', { step: 2 }).
 * Zvuk sa dá vypnúť tlačidlom v hlavičke hry; nastavenie sa pamätá.
 */
(function () {
  'use strict';

  var KEY = 'trening-pamati.zvuk';
  var VOLUME = 0.22;
  // Pentatonika C5–D6: akékoľvek poradie tónov znie príjemne. Stredné výšky počuť aj horšie počujúci.
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

  var ctx = null;
  var enabled = true;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* predvolene zapnuté */ }

  function audio() {
    if (!ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Jeden tón s mäkkým nábehom a doznievaním, ako ťuknutie na zvonček či marimbu.
  function tone(freq, at, dur, opts) {
    opts = opts || {};
    var a = ctx;
    var t = a.currentTime + (at || 0);
    var gain = a.createGain();
    var peak = VOLUME * (opts.volume || 1);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    gain.connect(a.destination);

    var osc = a.createOscillator();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, t + dur * 0.8);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + dur + 0.05);

    // jemný vyšší alikvót pre „drevený“ zvuk
    if (opts.overtone) {
      var g2 = a.createGain();
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(peak * 0.25, t + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.4);
      g2.connect(a.destination);
      var o2 = a.createOscillator();
      o2.frequency.setValueAtTime(freq * 2.01, t);
      o2.connect(g2);
      o2.start(t);
      o2.stop(t + dur);
    }
  }

  function note(step) { return SCALE[Math.max(0, Math.min(SCALE.length - 1, step | 0))]; }

  var SOUNDS = {
    // ťuknutie / navlečenie korálky – každé ďalšie miesto o tón vyššie
    bead: function (o) { tone(note(o.step), 0, 0.28, { overtone: true }); },
    // obyčajné ťuknutie / výber (napr. slovo v hre Spoj, kvietok v záhrade)
    tap: function () { tone(698.46, 0, 0.16, { volume: 0.55 }); },
    // vrátenie korálky – krátky klesajúci tón
    remove: function () { tone(523.25, 0, 0.22, { slideTo: 392, volume: 0.7 }); },
    // predloha sa ukáže – dva jemné zvončeky
    show: function () { tone(659.25, 0, 0.5, { volume: 0.7 }); tone(987.77, 0.12, 0.6, { volume: 0.6 }); },
    // predloha sa zakryje – mäkký nižší tón
    cover: function () { tone(392, 0, 0.35, { type: 'triangle', volume: 0.6 }); },
    // vyhodnotenie jednej korálky
    right: function (o) { tone(note(o.step + 2), 0, 0.35, { overtone: true, volume: 0.9 }); },
    wrong: function () { tone(261.63, 0, 0.3, { type: 'triangle', volume: 0.7 }); },
    // koniec kola
    perfect: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.11, 0.6, { overtone: true }); });
    },
    good: function () { tone(659.25, 0, 0.45, { overtone: true }); tone(783.99, 0.14, 0.6, { overtone: true }); },
    tryAgain: function () { tone(523.25, 0, 0.4, { type: 'triangle', volume: 0.8 }); tone(587.33, 0.16, 0.5, { type: 'triangle', volume: 0.8 }); },
    // zapnutie zvuku – nech človek hneď počuje, že funguje
    toggle: function () { tone(783.99, 0, 0.3, { overtone: true, volume: 0.8 }); }
  };

  function play(name, opts) {
    if (!enabled || !SOUNDS[name]) return;
    try {
      if (!audio()) return;
      SOUNDS[name](opts || {});
    } catch (e) { /* zvuk nie je dôležitejší ako hra */ }
  }

  var SPEAKER_ON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' +
    '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var SPEAKER_OFF =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' +
    '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // Tlačidlo na zapnutie/vypnutie zvuku (do hlavičky hry).
  function toggleButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-back btn-sound';
    function update() {
      btn.innerHTML = enabled ? SPEAKER_ON : SPEAKER_OFF;
      btn.setAttribute('aria-label', enabled ? 'Zvuk je zapnutý. Ťuknutím ho vypnete.' : 'Zvuk je vypnutý. Ťuknutím ho zapnete.');
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.title = enabled ? 'Vypnúť zvuk' : 'Zapnúť zvuk';
    }
    btn.addEventListener('click', function () {
      enabled = !enabled;
      try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) { /* nič */ }
      update();
      play('toggle');
    });
    update();
    return btn;
  }

  App.sound = {
    play: play,
    toggleButton: toggleButton,
    isEnabled: function () { return enabled; }
  };
})();
