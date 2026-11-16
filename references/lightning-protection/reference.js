(function () {
  'use strict';

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTable(table) {
    const thead = table.columns
      .map(function (col) {
        return '<th>' + escapeHtml(col) + '</th>';
      })
      .join('');

    const tbody = table.rows
      .map(function (row, idx) {
        const cells = row
          .map(function (cell) {
            return '<td>' + escapeHtml(cell) + '</td>';
          })
          .join('');
        return '<tr data-row-index="' + idx + '">' + cells + '</tr>';
      })
      .join('');

    const footnote = table.footnote
      ? '<p class="ref-section__caption" style="margin-top:0.75rem;margin-bottom:0;">' +
        escapeHtml(table.footnote) +
        '</p>'
      : '';

    return (
      '<section class="ref-section" id="' +
      table.id +
      '" data-table-id="' +
      table.id +
      '">' +
      '<h2 class="ref-section__title">' +
      escapeHtml(table.title) +
      '</h2>' +
      '<p class="ref-section__caption">' +
      escapeHtml(table.caption) +
      '</p>' +
      '<div class="ref-table-wrap">' +
      '<table class="ref-table">' +
      '<thead><tr>' +
      thead +
      '</tr></thead>' +
      '<tbody>' +
      tbody +
      '</tbody>' +
      '</table>' +
      '</div>' +
      footnote +
      '</section>'
    );
  }

  function renderMethods(methods) {
    if (!methods || !methods.length) return '';
    const cards = methods
      .map(function (m) {
        return (
          '<article class="lps-method" id="' +
          escapeHtml(m.id) +
          '">' +
          '<h3 class="lps-method__title">' +
          escapeHtml(m.title) +
          '</h3>' +
          '<p class="lps-method__param"><strong>Table 2 parameter:</strong> ' +
          escapeHtml(m.parameter) +
          '</p>' +
          '<p class="lps-method__text">' +
          escapeHtml(m.summary) +
          '</p>' +
          '</article>'
        );
      })
      .join('');

    return (
      '<section class="ref-section" id="air-termination-methods">' +
      '<h2 class="ref-section__title">Air-termination positioning methods</h2>' +
      '<p class="ref-section__caption">MS IEC 62305-3 Clause 5.2.2 — acceptable methods (may be used in combination).</p>' +
      '<div class="lps-methods">' +
      cards +
      '</div>' +
      '</section>'
    );
  }

  function filterTables(query) {
    const q = query.trim().toLowerCase();
    document.querySelectorAll('.ref-section[data-table-id]').forEach(function (section) {
      let visible = 0;
      section.querySelectorAll('tbody tr').forEach(function (tr) {
        const text = tr.textContent.toLowerCase();
        const show = !q || text.indexOf(q) >= 0;
        tr.classList.toggle('is-hidden', !show);
        if (show) visible += 1;
      });
      section.style.display = visible === 0 && q ? 'none' : '';
    });

    document.querySelectorAll('.lps-method').forEach(function (card) {
      const text = card.textContent.toLowerCase();
      const show = !q || text.indexOf(q) >= 0;
      card.style.display = show ? '' : 'none';
    });
  }

  function init() {
    const data = window.LPS_REF;
    if (!data) return;

    const principlesEl = document.getElementById('ref-principles');
    if (principlesEl) {
      principlesEl.innerHTML = data.principles
        .map(function (p) {
          return '<li>' + escapeHtml(p) + '</li>';
        })
        .join('');
    }

    const tocEl = document.getElementById('ref-toc');
    const contentEl = document.getElementById('ref-content');
    if (!contentEl) return;

    if (data.methods) {
      if (tocEl) {
        const link = document.createElement('a');
        link.href = '#air-termination-methods';
        link.textContent = 'Air-termination methods';
        tocEl.appendChild(link);
      }
      contentEl.insertAdjacentHTML('beforeend', renderMethods(data.methods));
    }

    data.tables.forEach(function (table) {
      if (tocEl) {
        const link = document.createElement('a');
        link.href = '#' + table.id;
        link.textContent = table.title.replace(/^Table \d+[^—]*—\s*/, '');
        tocEl.appendChild(link);
      }
      contentEl.insertAdjacentHTML('beforeend', renderTable(table));
    });

    const search = document.getElementById('ref-search');
    if (search) {
      search.addEventListener('input', function () {
        filterTables(search.value);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
