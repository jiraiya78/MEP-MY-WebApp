(function () {
  'use strict';

  var HELPER = 'http://127.0.0.1:8766';
  var BAT_REL = 'tools\\mail-merge\\start-mail-merge.bat';

  var state = {
    helperOk: false,
    wordAvailable: false,
    wordFile: null,
    excelFile: null,
    fields: [],
    selectedFieldIndex: -1,
    columns: [],
    rows: [],
    selected: {}
  };

  var el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg, isError) {
    el.toast.textContent = msg;
    el.toast.classList.toggle('toast--error', !!isError);
    el.toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2800);
  }

  function setStatus(text) {
    el.statusText.textContent = text;
  }

  function setHelperStatus(ok, text) {
    state.helperOk = !!ok;
    el.helperStatus.textContent = text;
    el.helperStatus.classList.toggle('is-ok', ok === true);
    el.helperStatus.classList.toggle('is-bad', ok === false);
    updateGenerateButtons();
  }

  function updateGenerateButtons() {
    var ready = state.helperOk && state.wordFile && state.rows.length > 0 && selectedIndexes().length > 0;
    el.btnDocx.disabled = !ready;
    el.btnPdf.disabled = !ready || !state.wordAvailable;
  }

  function selectedIndexes() {
    var out = [];
    for (var i = 0; i < state.rows.length; i++) {
      if (state.selected[i]) out.push(i);
    }
    return out;
  }

  function normalizeField(raw) {
    var clean = String(raw || '').trim();
    if (!clean) return '';
    if (clean.charAt(0) !== '[') clean = '[' + clean;
    if (clean.charAt(clean.length - 1) !== ']') clean += ']';
    return clean;
  }

  function renderFields() {
    el.fieldList.innerHTML = '';
    state.fields.forEach(function (field, index) {
      var li = document.createElement('li');
      li.textContent = field;
      if (index === state.selectedFieldIndex) li.classList.add('is-selected');
      li.addEventListener('click', function () {
        state.selectedFieldIndex = index;
        renderFields();
      });
      el.fieldList.appendChild(li);
    });
  }

  function renderGrid() {
    el.excelHead.innerHTML = '';
    el.excelBody.innerHTML = '';
    if (!state.columns.length) return;

    var trh = document.createElement('tr');
    var thSelect = document.createElement('th');
    thSelect.textContent = 'Select';
    trh.appendChild(thSelect);
    state.columns.forEach(function (col) {
      var th = document.createElement('th');
      th.textContent = col;
      trh.appendChild(th);
    });
    el.excelHead.appendChild(trh);

    state.rows.forEach(function (row, index) {
      var tr = document.createElement('tr');
      var tdCheck = document.createElement('td');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!state.selected[index];
      cb.addEventListener('change', function () {
        state.selected[index] = cb.checked;
        updateGenerateButtons();
      });
      tdCheck.appendChild(cb);
      tr.appendChild(tdCheck);

      state.columns.forEach(function (col) {
        var td = document.createElement('td');
        td.textContent = row[col] == null ? '' : String(row[col]);
        td.title = td.textContent;
        tr.appendChild(td);
      });
      el.excelBody.appendChild(tr);
    });
  }

  function toggleAll(select) {
    for (var i = 0; i < state.rows.length; i++) state.selected[i] = select;
    renderGrid();
    updateGenerateButtons();
  }

  async function checkHelper() {
    try {
      var res = await fetch(HELPER + '/health', { method: 'GET' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      state.wordAvailable = !!data.wordAvailable;
      var wordNote = state.wordAvailable ? 'Word OK' : 'Word missing (PDF disabled)';
      setHelperStatus(true, 'Online · ' + wordNote + ' · v' + (data.version || '?'));
      el.helperHint.hidden = true;
      return true;
    } catch (err) {
      state.wordAvailable = false;
      setHelperStatus(false, 'Helper offline — run start-mail-merge.bat');
      return false;
    }
  }

  async function startHelperFlow() {
    el.helperHint.hidden = false;
    el.helperHint.innerHTML =
      'Browsers cannot launch programs. Double-click <code>' +
      BAT_REL +
      '</code>, then click Recheck. Path copied to clipboard when possible.';

    try {
      await navigator.clipboard.writeText(BAT_REL);
      showToast('Copied: ' + BAT_REL);
    } catch (err) {
      showToast('Copy failed — use ' + BAT_REL, true);
    }

    var attempts = 0;
    var timer = setInterval(async function () {
      attempts++;
      var ok = await checkHelper();
      if (ok || attempts >= 20) clearInterval(timer);
    }, 1500);
  }

  async function loadWordFile(file) {
    if (!file) return;
    if (!/\.docx?$/i.test(file.name)) {
      showToast('Please choose a .doc or .docx template', true);
      return;
    }
    if (!state.helperOk && !(await checkHelper())) {
      showToast('Start the helper first', true);
      return;
    }

    var form = new FormData();
    form.append('template', file);

    setStatus('Parsing Word template…');
    try {
      var res = await fetch(HELPER + '/parse/template', { method: 'POST', body: form });
      var data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Parse failed');

      state.wordFile = file;
      state.fields = Array.isArray(data.fields) ? data.fields.slice() : [];
      state.selectedFieldIndex = -1;
      el.wordPath.textContent = file.name;
      renderFields();
      var note = data.convertedFromDoc
        ? ' (.doc converted via Word)'
        : '';
      setStatus(
        'Detected ' + state.fields.length + ' replacement fields from Word template' + note + '.'
      );
      showToast(data.convertedFromDoc ? 'Template loaded (.doc → .docx)' : 'Template loaded');
      updateGenerateButtons();
    } catch (err) {
      showToast(err.message || 'Failed to parse Word', true);
      setStatus('Word parse failed.');
    }
  }

  async function loadExcelFile(file) {
    if (!file) return;
    if (!/\.xlsx?$/i.test(file.name)) {
      showToast('Please choose .xlsx or .xls', true);
      return;
    }
    if (!state.helperOk && !(await checkHelper())) {
      showToast('Start the helper first', true);
      return;
    }

    var form = new FormData();
    form.append('data', file);

    setStatus('Loading Excel…');
    try {
      var res = await fetch(HELPER + '/parse/data', { method: 'POST', body: form });
      var data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Parse failed');

      state.excelFile = file;
      state.columns = data.columns || [];
      state.rows = data.rows || [];
      state.selected = {};
      for (var i = 0; i < state.rows.length; i++) state.selected[i] = true;
      el.excelPath.textContent = file.name;
      renderGrid();
      setStatus('Loaded ' + state.rows.length + ' layout records from Excel.');
      showToast('Excel loaded');
      updateGenerateButtons();
    } catch (err) {
      showToast(err.message || 'Failed to parse Excel', true);
      setStatus('Excel parse failed.');
    }
  }

  function wireDropzone(zone, onFile) {
    zone.addEventListener('click', function () {
      /* file input opened by sibling buttons */
    });
    zone.addEventListener('dragenter', function (e) {
      e.preventDefault();
      zone.classList.add('is-drag');
    });
    zone.addEventListener('dragover', function (e) {
      e.preventDefault();
      zone.classList.add('is-drag');
    });
    zone.addEventListener('dragleave', function () {
      zone.classList.remove('is-drag');
    });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      zone.classList.remove('is-drag');
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) onFile(file);
    });
  }

  function syncNamingEnabled() {
    var combined = el.modeCombined.checked;
    el.naming.disabled = combined;
    el.namingWrap.style.opacity = combined ? '0.5' : '1';
  }

  async function generate(kind) {
    if (!state.helperOk) {
      showToast('Helper is offline', true);
      return;
    }
    if (!state.wordFile || !state.excelFile) {
      showToast('Please load valid Word template and Excel data sources first.', true);
      return;
    }
    var indexes = selectedIndexes();
    if (!indexes.length) {
      showToast('No target data records were highlighted for printing.', true);
      return;
    }
    if (kind === 'pdf' && !state.wordAvailable) {
      showToast('Microsoft Word must be installed for PDF.', true);
      return;
    }

    var form = new FormData();
    form.append('template', state.wordFile);
    form.append('data', state.excelFile);
    form.append('fields', JSON.stringify(state.fields));
    form.append('selectedRows', JSON.stringify(indexes));
    form.append('combined', el.modeCombined.checked ? 'true' : 'false');
    form.append('namingIndex', el.naming.value);

    el.btnDocx.disabled = true;
    el.btnPdf.disabled = true;
    el.progressWrap.hidden = false;
    setStatus('Processing document merge…');

    try {
      var res = await fetch(HELPER + '/merge/' + kind, { method: 'POST', body: form });
      var contentType = res.headers.get('content-type') || '';

      if (!res.ok) {
        var errBody = contentType.indexOf('json') >= 0 ? await res.json() : { error: await res.text() };
        throw new Error(errBody.error || 'Merge failed');
      }

      var blob = await res.blob();
      var disposition = res.headers.get('content-disposition') || '';
      var match = /filename="?([^"]+)"?/i.exec(disposition);
      var filename = match ? match[1] : 'mail-merge-' + kind + '.zip';

      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setStatus('Processing completed successfully.');
      showToast('Download started');
    } catch (err) {
      setStatus('Merge failed.');
      showToast(err.message || 'Merge failed', true);
    } finally {
      el.progressWrap.hidden = true;
      updateGenerateButtons();
    }
  }

  function init() {
    el.toast = $('toast');
    el.helperStatus = $('helper-status');
    el.helperHint = $('helper-hint');
    el.btnStartHelper = $('btn-start-helper');
    el.btnCheckHelper = $('btn-check-helper');
    el.btnLoadWord = $('btn-load-word');
    el.btnLoadExcel = $('btn-load-excel');
    el.wordInput = $('word-input');
    el.excelInput = $('excel-input');
    el.wordDrop = $('word-drop');
    el.excelDrop = $('excel-drop');
    el.wordPath = $('word-path');
    el.excelPath = $('excel-path');
    el.fieldList = $('field-list');
    el.newField = $('new-field');
    el.btnAddField = $('btn-add-field');
    el.btnRemoveField = $('btn-remove-field');
    el.excelHead = $('excel-head');
    el.excelBody = $('excel-body');
    el.btnSelectAll = $('btn-select-all');
    el.btnDeselectAll = $('btn-deselect-all');
    el.modeSplit = $('mode-split');
    el.modeCombined = $('mode-combined');
    el.naming = $('naming');
    el.namingWrap = $('naming-wrap');
    el.btnDocx = $('btn-docx');
    el.btnPdf = $('btn-pdf');
    el.progressWrap = $('progress-wrap');
    el.statusText = $('status-text');

    el.btnStartHelper.addEventListener('click', startHelperFlow);
    el.btnCheckHelper.addEventListener('click', checkHelper);

    el.btnLoadWord.addEventListener('click', function () { el.wordInput.click(); });
    el.btnLoadExcel.addEventListener('click', function () { el.excelInput.click(); });
    el.wordDrop.addEventListener('click', function () { el.wordInput.click(); });
    el.excelDrop.addEventListener('click', function () { el.excelInput.click(); });

    el.wordInput.addEventListener('change', function () {
      if (el.wordInput.files[0]) loadWordFile(el.wordInput.files[0]);
    });
    el.excelInput.addEventListener('change', function () {
      if (el.excelInput.files[0]) loadExcelFile(el.excelInput.files[0]);
    });

    wireDropzone(el.wordDrop, loadWordFile);
    wireDropzone(el.excelDrop, loadExcelFile);

    el.btnAddField.addEventListener('click', function () {
      var formatted = normalizeField(el.newField.value);
      if (!formatted) return;
      if (state.fields.indexOf(formatted) === -1) {
        state.fields.push(formatted);
        renderFields();
      }
      el.newField.value = '';
    });

    el.btnRemoveField.addEventListener('click', function () {
      if (state.selectedFieldIndex < 0) return;
      state.fields.splice(state.selectedFieldIndex, 1);
      state.selectedFieldIndex = -1;
      renderFields();
    });

    el.btnSelectAll.addEventListener('click', function () { toggleAll(true); });
    el.btnDeselectAll.addEventListener('click', function () { toggleAll(false); });

    el.modeSplit.addEventListener('change', syncNamingEnabled);
    el.modeCombined.addEventListener('change', syncNamingEnabled);

    el.btnDocx.addEventListener('click', function () { generate('docx'); });
    el.btnPdf.addEventListener('click', function () { generate('pdf'); });

    syncNamingEnabled();
    checkHelper();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
