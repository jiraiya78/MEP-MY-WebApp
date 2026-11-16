(function () {
  'use strict';

  var selected = new Set();

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatCell(text) {
    return escapeHtml(text).replace(/\n/g, '<br>');
  }

  function keyList(key) {
    if (!key) return [];
    return Array.isArray(key) ? key.slice() : [key];
  }

  function contractById(data) {
    var map = {};
    data.contracts.forEach(function (c) {
      map[c.id] = c;
    });
    return map;
  }

  function headerFor(keys, fullLabel, byId) {
    var active = keys.filter(function (id) { return selected.has(id); });
    if (!active.length || active.length === keys.length) return fullLabel;
    return active.map(function (id) { return byId[id].short; }).join(' / ');
  }

  function renderTable(table) {
    var keys = table.columnKeys || table.columns.map(function () { return null; });
    var thead = table.columns.map(function (col, i) {
      var attr = keyList(keys[i]).join(' ');
      return '<th data-contracts="' + escapeHtml(attr) + '" data-full-label="' + escapeHtml(col) + '">' + escapeHtml(col) + '</th>';
    }).join('');

    var tbody = table.rows.map(function (row, idx) {
      var cells = row.map(function (cell, i) {
        var attr = keyList(keys[i]).join(' ');
        return '<td data-contracts="' + escapeHtml(attr) + '">' + formatCell(cell) + '</td>';
      }).join('');
      return '<tr data-row-index="' + idx + '">' + cells + '</tr>';
    }).join('');

    var footnote = table.footnote
      ? '<p class="ref-section__caption" style="margin-top:0.75rem;margin-bottom:0;">' + escapeHtml(table.footnote) + '</p>'
      : '';

    return (
      '<section class="ref-section" id="' + table.id + '" data-table-id="' + table.id + '">' +
        '<h2 class="ref-section__title">' + escapeHtml(table.title) + '</h2>' +
        '<p class="ref-section__caption">' + escapeHtml(table.caption) + '</p>' +
        '<div class="ref-table-wrap">' +
          '<table class="ref-table cmp-table">' +
            '<thead><tr>' + thead + '</tr></thead>' +
            '<tbody>' + tbody + '</tbody>' +
          '</table>' +
        '</div>' +
        '<p class="cmp-empty" hidden>None of the ticked contracts are in this table.</p>' +
        footnote +
      '</section>'
    );
  }

  function renderPicker(data) {
    var host = document.getElementById('cmp-groups');
    if (!host) return;
    var groups = [];
    data.contracts.forEach(function (c) {
      if (groups.indexOf(c.group) < 0) groups.push(c.group);
    });
    host.innerHTML = groups.map(function (group) {
      var ticks = data.contracts.filter(function (c) { return c.group === group; }).map(function (c) {
        return (
          '<label class="cmp-tick">' +
            '<input type="checkbox" data-contract="' + escapeHtml(c.id) + '" checked />' +
            '<span>' + escapeHtml(c.label) + '</span>' +
          '</label>'
        );
      }).join('');
      return (
        '<div class="cmp-group">' +
          '<div class="cmp-group__label">' + escapeHtml(group) + '</div>' +
          '<div class="cmp-ticks">' + ticks + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function readSelection() {
    selected = new Set();
    document.querySelectorAll('#cmp-groups input[data-contract]').forEach(function (input) {
      if (input.checked) selected.add(input.getAttribute('data-contract'));
    });
  }

  function setGroup(data, group) {
    document.querySelectorAll('#cmp-groups input[data-contract]').forEach(function (input) {
      var id = input.getAttribute('data-contract');
      var contract = data.contracts.filter(function (c) { return c.id === id; })[0];
      input.checked = !group || (contract && contract.group === group);
    });
    readSelection();
    applyColumns(data);
  }

  function applyColumns(data) {
    var byId = contractById(data);
    document.querySelectorAll('.cmp-table').forEach(function (table) {
      var visible = 0;
      table.querySelectorAll('th[data-contracts], td[data-contracts]').forEach(function (cell) {
        var keys = (cell.getAttribute('data-contracts') || '').split(/\s+/).filter(Boolean);
        if (!keys.length) return;
        var on = keys.some(function (id) { return selected.has(id); });
        cell.classList.toggle('is-col-off', !on);
        if (on && cell.tagName === 'TH') {
          visible += 1;
          cell.textContent = headerFor(keys, cell.getAttribute('data-full-label') || '', byId);
        }
      });
      table.style.minWidth = Math.max(720, (visible + 1) * 240) + 'px';
      var section = table.closest('.ref-section');
      if (!section) return;
      section.classList.toggle('is-no-contracts', visible === 0);
      var empty = section.querySelector('.cmp-empty');
      if (empty) empty.hidden = visible !== 0;
    });
    var printBtn = document.getElementById('btn-print-pdf');
    if (printBtn) printBtn.disabled = selected.size === 0;
  }

  function filterTables(query) {
    var q = query.trim().toLowerCase();
    document.querySelectorAll('.ref-section[data-table-id]').forEach(function (section) {
      var title = ((section.querySelector('.ref-section__title') || {}).textContent || '').toLowerCase();
      var caption = ((section.querySelector('.ref-section__caption') || {}).textContent || '').toLowerCase();
      var sectionMatch = !q || title.indexOf(q) >= 0 || caption.indexOf(q) >= 0;
      var visible = 0;
      section.querySelectorAll('tbody tr').forEach(function (tr) {
        var show = !q || sectionMatch || tr.textContent.toLowerCase().indexOf(q) >= 0;
        tr.classList.toggle('is-hidden', !show);
        if (show) visible += 1;
      });
      if (q && visible === 0) section.style.display = 'none';
      else section.style.display = '';
    });
  }

  function pdfText(value) {
    return String(value || '')
      .replace(/\u2018|\u2019/g, "'")
      .replace(/\u201c|\u201d/g, '"')
      .replace(/\u2014|\u2013/g, ' - ')
      .replace(/\u00b7/g, '|')
      .replace(/\n/g, ' ');
  }

  function visibleColumnIndexes(table) {
    var keys = table.columnKeys || [];
    var indexes = [0];
    for (var i = 1; i < table.columns.length; i += 1) {
      var list = keyList(keys[i]);
      if (list.some(function (id) { return selected.has(id); })) indexes.push(i);
    }
    return indexes;
  }

  function paintPageChrome(doc, page, pages) {
    var w = doc.internal.pageSize.getWidth();
    var h = doc.internal.pageSize.getHeight();
    doc.setFillColor(22, 48, 82);
    doc.rect(0, 0, w, 11, 'F');
    doc.setFillColor(196, 154, 74);
    doc.rect(0, 11, w, 1.1, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text('Contract form comparison', 12, 7.2);
    doc.setFont('times', 'italic');
    doc.setFontSize(9);
    doc.text('Malaysia', w - 12, 7.2, { align: 'right' });
    doc.setFont('times', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 98, 110);
    doc.text('Working guide for the named editions. Not a legal opinion. Read the signed form.', 12, h - 6);
    doc.text('Page ' + page + ' of ' + pages, w - 12, h - 6, { align: 'right' });
  }

  function exportPdf(data) {
    var JsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!JsPDF) {
      window.alert('PDF library failed to load. Refresh the page and try again.');
      return;
    }
    if (selected.size === 0) {
      window.alert('Tick at least one contract to include in the PDF.');
      return;
    }

    var byId = contractById(data);
    var names = data.contracts.filter(function (c) { return selected.has(c.id); }).map(function (c) { return c.label; });
    var widest = 0;
    data.tables.forEach(function (table) {
      widest = Math.max(widest, visibleColumnIndexes(table).length - 1);
    });
    var doc = new JsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: widest > 4 ? 'a3' : 'a4',
    });
    var pageW = doc.internal.pageSize.getWidth();
    var marginX = 12;
    var usable = pageW - marginX * 2;
    var questionW = Math.min(42, usable * 0.22);

    doc.setFont('times', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(22, 48, 82);
    doc.text('Comparison of contract forms', marginX, 22);
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(70, 78, 90);
    var y = 28;
    var subtitle = doc.splitTextToSize(
      'Bill of quantities, short and extra quantities, variations, and provisional work',
      usable
    );
    subtitle.forEach(function (line) {
      doc.text(line, marginX, y);
      y += 5;
    });

    doc.setFont('times', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(40, 48, 58);
    var formLines = doc.splitTextToSize(pdfText('Forms compared:  ' + names.join('   |   ')), usable);
    formLines.forEach(function (line) {
      doc.text(line, marginX, y);
      y += 4.2;
    });
    var issued = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.setTextColor(90, 98, 110);
    doc.text(pdfText('Prepared ' + issued + '. Short = the documents require less than the BQ quantity. Extra = they require more.'), marginX, y + 1);
    y += 8;

    var search = document.getElementById('ref-search');
    var query = search ? search.value.trim().toLowerCase() : '';

    data.tables.forEach(function (table) {
      var indexes = visibleColumnIndexes(table);
      if (indexes.length < 2) return;
      var section = document.getElementById(table.id);
      if (section && section.style.display === 'none') return;

      var head = [indexes.map(function (i) {
        var keys = keyList((table.columnKeys || [])[i]);
        if (!keys.length) return table.columns[i];
        return pdfText(headerFor(keys, table.columns[i], byId));
      })];

      var body = [];
      table.rows.forEach(function (row, idx) {
        if (section) {
          var tr = section.querySelector('tbody tr[data-row-index="' + idx + '"]');
          if (tr && tr.classList.contains('is-hidden')) return;
        }
        body.push(indexes.map(function (i) { return pdfText(row[i]); }));
      });
      if (!body.length) return;

      var fontSize = indexes.length <= 3 ? 9 : indexes.length <= 5 ? 8 : 7.5;
      var colStyles = { 0: { fontStyle: 'bold', cellWidth: questionW, fillColor: [241, 245, 249] } };
      var each = (usable - questionW) / (indexes.length - 1);
      for (var c = 1; c < indexes.length; c += 1) colStyles[c] = { cellWidth: each };

      doc.autoTable({
        startY: y,
        head: head,
        body: body,
        margin: { top: 16, bottom: 14, left: marginX, right: marginX },
        theme: 'grid',
        styles: {
          font: 'times',
          fontSize: fontSize,
          cellPadding: 1.8,
          textColor: [30, 41, 59],
          lineColor: [203, 213, 225],
          lineWidth: 0.15,
          valign: 'top',
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [22, 48, 82],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: fontSize,
          valign: 'middle',
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: colStyles,
        showHead: 'everyPage',
        rowPageBreak: 'auto',
      });
      y = doc.lastAutoTable.finalY + 8;

      if (table.footnote) {
        if (y > doc.internal.pageSize.getHeight() - 22) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('times', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(90, 98, 110);
        var notes = doc.splitTextToSize(pdfText(table.footnote), usable);
        notes.forEach(function (line) {
          doc.text(line, marginX, y);
          y += 3.6;
        });
        y += 4;
      }
    });

    var total = doc.internal.getNumberOfPages();
    for (var p = 1; p <= total; p += 1) {
      doc.setPage(p);
      paintPageChrome(doc, p, total);
    }

    var slug = data.contracts.filter(function (c) { return selected.has(c.id); }).map(function (c) { return c.id; }).join('-');
    doc.save('contract-comparison-' + slug + '.pdf');
  }

  function init() {
    var data = window.CONTRACT_REF;
    if (!data) return;

    var principlesEl = document.getElementById('ref-principles');
    if (principlesEl) {
      principlesEl.innerHTML = data.principles.map(function (p) {
        return '<li>' + escapeHtml(p) + '</li>';
      }).join('');
    }

    var notesEl = document.getElementById('ref-notes');
    if (notesEl && data.notes) {
      notesEl.innerHTML = data.notes.map(function (note) {
        return (
          '<div class="ref-section" style="margin-bottom:0.75rem;padding:0.85rem;">' +
            '<div class="ref-section__title" style="font-size:0.92rem;">' + escapeHtml(note.title) + '</div>' +
            '<p style="margin:0.5rem 0 0;color:var(--text-muted);font-size:0.9rem;line-height:1.55;">' +
              formatCell(note.text) +
            '</p>' +
          '</div>'
        );
      }).join('');
    }

    renderPicker(data);
    data.contracts.forEach(function (c) { selected.add(c.id); });

    var tocEl = document.getElementById('ref-toc');
    var contentEl = document.getElementById('ref-content');
    if (!contentEl) return;

    data.tables.forEach(function (table) {
      if (tocEl) {
        var link = document.createElement('a');
        link.href = '#' + table.id;
        link.textContent = table.title;
        tocEl.appendChild(link);
      }
      contentEl.insertAdjacentHTML('beforeend', renderTable(table));
    });
    applyColumns(data);

    var search = document.getElementById('ref-search');
    if (search) {
      search.addEventListener('input', function () {
        filterTables(search.value);
      });
    }

    document.getElementById('cmp-groups').addEventListener('change', function () {
      readSelection();
      applyColumns(data);
    });
    document.getElementById('btn-contracts-all').addEventListener('click', function () {
      setGroup(data, null);
    });
    document.getElementById('btn-contracts-building').addEventListener('click', function () {
      setGroup(data, 'Building');
    });
    document.getElementById('btn-contracts-engineer').addEventListener('click', function () {
      setGroup(data, 'Engineer');
    });
    document.getElementById('btn-print-pdf').addEventListener('click', function () {
      try {
        exportPdf(data);
      } catch (err) {
        window.alert('Could not build the PDF. ' + (err && err.message ? err.message : err));
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
