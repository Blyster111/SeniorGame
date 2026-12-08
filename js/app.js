/*
 * Jadro appky: register hier, domovská obrazovka, ukladanie postupu.
 * Hra je objekt { id, title, description, summary(state), mount(container, api) -> unmount() }.
 * Zámerne bez ES modulov, aby appka fungovala aj otvorená priamo zo súboru (file://).
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'trening-pamati.v1';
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

  function clearScreen() {
    if (unmountCurrent) {
      unmountCurrent();
      unmountCurrent = null;
    }
    root.textContent = '';
    window.scrollTo(0, 0);
  }

  function showHome() {
    clearScreen();
    var cards = games.map(function (game) {
      var state = App.loadGameState(game.id, {});
      return el('section', { class: 'card' }, [
        el('h2', { text: game.title }),
        el('p', { text: game.description }),
        el('p', { class: 'card-summary', text: game.summary ? game.summary(state) : '' }),
        el('button', {
          class: 'btn btn-primary btn-big',
          type: 'button',
          text: 'Hrať',
          'aria-label': 'Hrať hru ' + game.title,
          onclick: function () { startGame(game.id); }
        })
      ]);
    });
    root.appendChild(el('div', { class: 'screen home' }, [
      el('h1', { text: 'Tréning pamäti' }),
      el('p', { class: 'lead', text: 'Pár minút denne pre sviežu myseľ.' })
    ].concat(cards)));
  }

  function startGame(id) {
    var game = games.filter(function (g) { return g.id === id; })[0];
    if (!game) return;
    clearScreen();
    var container = el('div', { class: 'screen' });
    root.appendChild(container);
    unmountCurrent = game.mount(container, { goHome: showHome });
  }

  var App = {
    el: el,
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
