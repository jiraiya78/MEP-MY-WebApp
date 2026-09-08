(function () {
  'use strict';

  var extLookup = {};
  var alarmLookup = {};
  var noteLookup = {};

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(text) {
    return escapeHtml(text).replace(/'/g, '&#39;');
  }

  function expandTokens(value) {
    if (!value || value === '—') return [];
    return value.split(',').reduce(function (acc, part) {
      part.split(/\s+or\s+/i).forEach(function (segment) {
        segment.split(/\s*&\s*/).forEach(function (token) {
          token = token.trim();
          if (token) acc.push(token);
        });
      });
      return acc;
    }, []);
  }

  function formatCodeGroups(value, cssClass, lookup) {
    if (!value || value === '—') {
      return '<span class="ref-empty" style="padding:0;">—</span>';
    }
    return value.split(',').map(function (part) {
      part = part.trim();
      var tokens = part.split(/\s*&\s*/).map(function (t) { return t.trim(); }).filter(Boolean);
      return tokens.map(function (code) {
        var tip = lookup[code] || code;
        return tipSpan(code, tip, 'ref-code ref-code--' + cssClass);
      }).join(' <span class="ref-notes-sep">&amp;</span> ');
    }).join('<span class="ref-notes-sep">, </span>');
  }

  function tipSpan(label, tip, extraClass) {
    return (
      '<span class="ref-tip' + (extraClass ? ' ' + extraClass : '') + '" tabindex="0" data-tip="' + escapeAttr(tip) + '">' +
      escapeHtml(label) +
      '</span>'
    );
  }

  function formatCodes(value, cssClass, lookup) {
    return formatCodeGroups(value, cssClass, lookup);
  }

  function formatNotes(value) {
    if (!value || value === '—') {
      return '<span class="ref-empty" style="padding:0;">—</span>';
    }
    return expandTokens(value).map(function (part) {
      var tip = noteLookup[part] || part;
      return tipSpan(part, tip);
    }).join('<span class="ref-notes-sep">, </span>');
  }

  function renderLegend(items, cssClass) {
    return items.map(function (item) {
      return (
        '<div class="ref-legend-item">' +
          tipSpan(item.code, item.label, 'ref-code ref-code--' + cssClass) + ' ' +
          escapeHtml(item.label) +
        '</div>'
      );
    }).join('');
  }

  function buildLookups(data) {
    data.legends.extinguish.forEach(function (item) {
      extLookup[item.code] = item.code + ' — ' + item.label;
    });
    data.legends.alarm.forEach(function (item) {
      alarmLookup[item.code] = item.code + ' — ' + item.label;
    });
    data.notes.forEach(function (note) {
      noteLookup[note.id] = 'Note ' + note.id + ': ' + note.text;
    });
    noteLookup.DGFR = 'Director General of Fire and Rescue (DGFR) — site-specific or special hazard requirements';
    noteLookup['Overall risk'] = 'To be considered as part of an overall risk within the complex';
    noteLookup['Highest risk requirement'] = 'Gross area calculated against the highest risk requirement';
    noteLookup['Ward: signal indicator'] = 'All fire alarm systems within wards shall be of the signal indicator type';
    noteLookup['Detection: common area only'] = 'Automatic fire detection when required shall be confined to the common area only';
  }

  function renderRows(rows) {
    return rows.map(function (row, idx) {
      return (
        '<tr data-row-index="' + idx + '" data-group="' + escapeAttr(row.group) + '">' +
          '<td>' + escapeHtml(row.group) + '</td>' +
          '<td>' + escapeHtml(row.occupancy) + '</td>' +
          '<td>' + escapeHtml(row.criteria) + '</td>' +
          '<td>' + formatCodes(row.extinguish, 'ext', extLookup) + '</td>' +
          '<td>' + formatCodes(row.alarm, 'alarm', alarmLookup) + '</td>' +
          '<td class="ref-notes-cell">' + formatNotes(row.notes) + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function applyFilters() {
    var query = (document.getElementById('ref-search').value || '').trim().toLowerCase();
    var activeGroup = document.querySelector('.ref-filter-btn.is-active');
    var groupFilter = activeGroup ? activeGroup.getAttribute('data-group') : 'all';
    var visible = 0;

    document.querySelectorAll('#ubbl-table tbody tr').forEach(function (tr) {
      var text = tr.textContent.toLowerCase();
      var group = tr.getAttribute('data-group') || '';
      var matchGroup = groupFilter === 'all' || group === groupFilter;
      var matchQuery = !query || text.indexOf(query) >= 0;
      var show = matchGroup && matchQuery;
      tr.classList.toggle('is-hidden', !show);
      if (show) visible += 1;
    });

    var emptyEl = document.getElementById('ref-empty');
    if (emptyEl) emptyEl.style.display = visible === 0 ? 'block' : 'none';
  }

  function init() {
    var data = window.UBBL_REF;
    if (!data) return;

    buildLookups(data);

    document.getElementById('legend-extinguish').innerHTML = renderLegend(data.legends.extinguish, 'ext');
    document.getElementById('legend-alarm').innerHTML = renderLegend(data.legends.alarm, 'alarm');

    document.getElementById('schedule-notes').innerHTML = data.notes.map(function (note) {
      return (
        '<li>' +
          tipSpan('Note ' + note.id, 'Note ' + note.id + ': ' + note.text) + ': ' +
          escapeHtml(note.text) +
        '</li>'
      );
    }).join('');

    if (data.scheduleNotes && document.getElementById('schedule-extra-notes')) {
      document.getElementById('schedule-extra-notes').innerHTML = data.scheduleNotes.map(function (block) {
        return (
          '<div class="ref-section" style="margin-bottom:0.75rem;padding:0.85rem;">' +
            '<div class="ref-section__title" style="font-size:0.92rem;">' + escapeHtml(block.title) + '</div>' +
            '<p style="margin:0.5rem 0 0;color:var(--text-muted);font-size:0.9rem;line-height:1.55;">' +
              escapeHtml(block.text) +
            '</p>' +
          '</div>'
        );
      }).join('');
    }

    if (data.riserBylaws && document.getElementById('riser-bylaws')) {
      document.getElementById('riser-bylaws').innerHTML = data.riserBylaws.map(function (block) {
        return (
          '<div class="ref-section" style="margin-bottom:0.75rem;padding:0.85rem;">' +
            '<div class="ref-section__title" style="font-size:0.92rem;">' + escapeHtml(block.bylaw) + '</div>' +
            '<ul class="ref-steps" style="margin:0.5rem 0 0 1rem;">' +
              block.clauses.map(function (clause) {
                return '<li>' + escapeHtml(clause) + '</li>';
              }).join('') +
            '</ul>' +
          '</div>'
        );
      }).join('');
    }

    document.getElementById('open-criteria').innerHTML = data.openCriteria.map(function (block) {
      return (
        '<div class="ref-section" style="margin-bottom:0.75rem;padding:0.85rem;">' +
          '<div class="ref-section__title" style="font-size:0.92rem;">' + escapeHtml(block.title) + '</div>' +
          '<ul class="ref-steps" style="margin:0.5rem 0 0 1rem;">' +
            block.items.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') +
          '</ul>' +
        '</div>'
      );
    }).join('');

    document.getElementById('ref-steps').innerHTML = data.steps.map(function (step) {
      return '<li>' + escapeHtml(step) + '</li>';
    }).join('');

    document.getElementById('ubbl-table').querySelector('tbody').innerHTML = renderRows(data.rows);

    var groups = ['all'];
    data.rows.forEach(function (row) {
      if (groups.indexOf(row.group) < 0) groups.push(row.group);
    });

    var filterRow = document.getElementById('ref-filters');
    groups.forEach(function (group, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ref-filter-btn' + (idx === 0 ? ' is-active' : '');
      btn.setAttribute('data-group', group);
      btn.textContent = group === 'all' ? 'All groups' : group.replace(/^[IVX]+\.\s*/, '');
      btn.addEventListener('click', function () {
        filterRow.querySelectorAll('.ref-filter-btn').forEach(function (b) {
          b.classList.remove('is-active');
        });
        btn.classList.add('is-active');
        applyFilters();
      });
      filterRow.appendChild(btn);
    });

    document.getElementById('ref-search').addEventListener('input', applyFilters);
    applyFilters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
