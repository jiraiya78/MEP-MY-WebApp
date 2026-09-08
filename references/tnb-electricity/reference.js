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
    const thead = table.columns.map(function (col) {
      return '<th>' + escapeHtml(col) + '</th>';
    }).join('');

    const tbody = table.rows.map(function (row, idx) {
      const cells = row.map(function (cell) {
        return '<td>' + escapeHtml(cell) + '</td>';
      }).join('');
      return '<tr data-row-index="' + idx + '">' + cells + '</tr>';
    }).join('');

    const footnote = table.footnote
      ? '<p class="ref-section__caption" style="margin-top:0.75rem;margin-bottom:0;">' + escapeHtml(table.footnote) + '</p>'
      : '';

    return (
      '<section class="ref-section" id="' + table.id + '" data-table-id="' + table.id + '">' +
        '<h2 class="ref-section__title">' + escapeHtml(table.title) + '</h2>' +
        '<p class="ref-section__caption">' + escapeHtml(table.caption) + '</p>' +
        '<div class="ref-table-wrap">' +
          '<table class="ref-table">' +
            '<thead><tr>' + thead + '</tr></thead>' +
            '<tbody>' + tbody + '</tbody>' +
          '</table>' +
        '</div>' +
        footnote +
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
  }

  function init() {
    const data = window.TNB_REF;
    if (!data) return;

    const principlesEl = document.getElementById('ref-principles');
    if (principlesEl) {
      principlesEl.innerHTML = data.principles.map(function (p) {
        return '<li>' + escapeHtml(p) + '</li>';
      }).join('');
    }

    const notesEl = document.getElementById('ref-notes');
    if (notesEl && data.notes) {
      notesEl.innerHTML = data.notes.map(function (note) {
        return (
          '<div class="ref-section" style="margin-bottom:0.75rem;padding:0.85rem;">' +
            '<div class="ref-section__title" style="font-size:0.92rem;">' + escapeHtml(note.title) + '</div>' +
            '<p style="margin:0.5rem 0 0;color:var(--text-muted);font-size:0.9rem;line-height:1.55;">' +
              escapeHtml(note.text) +
            '</p>' +
          '</div>'
        );
      }).join('');
    }

    const tocEl = document.getElementById('ref-toc');
    const contentEl = document.getElementById('ref-content');
    if (!contentEl) return;

    data.tables.forEach(function (table) {
      if (tocEl) {
        const link = document.createElement('a');
        link.href = '#' + table.id;
        link.textContent = table.title;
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
