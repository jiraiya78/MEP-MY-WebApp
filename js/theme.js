/**
 * Dark / desert-sand light theme toggle — shared across all pages.
 * Load in <head> after theme.css so the saved theme applies before paint.
 */
(function () {
  'use strict';

  var STORE = 'webapp-utility-theme';
  var DEFAULT = 'dark';

  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    return t === 'light' || t === 'dark' ? t : DEFAULT;
  }

  function applyTheme(theme) {
    var next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORE, next);
    } catch (e) {
      /* ignore quota / private mode */
    }
    syncButtons(next);
  }

  function syncButtons(theme) {
    var isLight = theme === 'light';
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      var icon = btn.querySelector('.theme-toggle__icon');
      var label = btn.querySelector('.theme-toggle__label');
      if (icon) icon.textContent = isLight ? '🌙' : '☀️';
      if (label) label.textContent = isLight ? 'Dark' : 'Light';
      btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      btn.setAttribute('title', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    });
  }

  function toggleTheme() {
    applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
  }

  function mountButton() {
    var header = document.querySelector('.app-header');
    if (!header || header.querySelector('.theme-toggle')) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-toggle';
    btn.innerHTML =
      '<span class="theme-toggle__icon" aria-hidden="true">☀️</span>' +
      '<span class="theme-toggle__label">Light</span>';
    btn.addEventListener('click', toggleTheme);
    header.appendChild(btn);
    syncButtons(currentTheme());
  }

  // Apply saved theme immediately (script is in <head>)
  var saved = DEFAULT;
  try {
    saved = localStorage.getItem(STORE) || DEFAULT;
  } catch (e) {
    saved = DEFAULT;
  }
  applyTheme(saved);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
