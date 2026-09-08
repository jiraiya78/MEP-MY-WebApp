/* eslint-disable no-undef */
(function () {
  'use strict';

  var lastResult = null;

  function api() {
    return window.PFCalc;
  }

  function num(id) {
    return parseFloat(document.getElementById(id).value);
  }

  function getEnabledFlags() {
    var flags = [];
    document.querySelectorAll('#steps-body input[type="checkbox"]').forEach(function (cb) {
      flags.push(cb.checked);
    });
    return flags;
  }

  function getInput() {
    return {
      kW: num('load-kw'),
      pfKick: num('pf-kick'),
      pfTarget: num('pf-target'),
      schemeId: document.getElementById('cap-scheme').value,
      customRatios: document.getElementById('custom-ratios').value,
      baseKvar: num('base-kvar'),
      enabledFlags: getEnabledFlags(),
    };
  }

  function isCustomScheme() {
    return document.getElementById('cap-scheme').value === 'custom';
  }

  function updateCustomRatiosVisibility() {
    var wrap = document.getElementById('custom-ratios-wrap');
    if (wrap) wrap.hidden = !isCustomScheme();
  }

  function getResolvedRatios(input) {
    return api().resolveScheme(input.schemeId, input.customRatios);
  }

  function renderSchemeOptions() {
    var sel = document.getElementById('cap-scheme');
    sel.innerHTML = api().CAP_BANK_SCHEMES.map(function (s) {
      return '<option value="' + s.id + '">' + s.label + '</option>';
    }).join('');
  }

  function renderStepsTable(steps) {
    var tbody = document.getElementById('steps-body');
    tbody.innerHTML = steps.map(function (step, idx) {
      return (
        '<tr>' +
          '<td>' + step.step + '</td>' +
          '<td>' + step.ratio + '</td>' +
          '<td>' + api().formatNum(step.kvar, 1) + '</td>' +
          '<td><input type="checkbox" data-step-idx="' + idx + '"' + (step.enabled ? ' checked' : '') + ' /></td>' +
        '</tr>'
      );
    }).join('');

    tbody.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', runAnalysis);
    });
  }

  function setStatus(result) {
    var el = document.getElementById('pf-status');
    if (!result || result.status === 'error') {
      el.className = 'pf-status pf-status--error';
      el.textContent = result && result.lines[0] ? result.lines[0] : 'Invalid input.';
      return;
    }
    if (result.status === 'warn') {
      el.className = 'pf-status pf-status--warn';
      el.textContent = 'Review bank sizing — designed kVAr may not meet target PF or is oversized.';
      return;
    }
    el.className = 'pf-status pf-status--ok';
    el.textContent = 'Calculation complete — verify PFR settings and manufacturer capacitor ratings on site.';
  }

  function runAnalysis() {
    var input = getInput();
    var scheme = getResolvedRatios(input);
    if (getEnabledFlags().length !== scheme.ratios.length && scheme.ratios.length) {
      input.enabledFlags = scheme.ratios.map(function () { return true; });
    }
    var result = api().buildAnalysis(input);
    lastResult = { input: input, result: result };

    if (result.steps.length) {
      renderStepsTable(result.steps);
    } else {
      document.getElementById('steps-body').innerHTML =
        '<tr><td colspan="4" class="pf-empty" style="padding:1rem;">' +
        escapeHtml(scheme.error || 'No steps defined.') + '</td></tr>';
      document.getElementById('steps-total').textContent = '—';
    }

    document.getElementById('res-required').textContent =
      api().formatNum(result.requiredKvar, 1) + ' kVAr';
    document.getElementById('res-designed').textContent =
      api().formatNum(result.designedKvar, 1) + ' kVAr';

    var marginEl = document.getElementById('res-margin');
    if (Number.isFinite(result.marginKvar)) {
      var sign = result.marginKvar >= 0 ? '+' : '';
      marginEl.textContent = sign + api().formatNum(result.marginKvar, 1) + ' kVAr';
      marginEl.className = 'pf-result__value' +
        (result.marginKvar < -0.5 ? ' pf-result__value--warn' : ' pf-result__value--ok');
    } else {
      marginEl.textContent = '—';
      marginEl.className = 'pf-result__value';
    }

    document.getElementById('res-pf-achieved').textContent = api().formatPf(result.pfAchieved);
    if (result.steps.length) {
      document.getElementById('steps-total').textContent = api().formatNum(result.designedKvar, 1) + ' kVAr';
    }

    document.getElementById('analysis-list').innerHTML = result.lines.map(function (line) {
      return '<li>' + escapeHtml(line) + '</li>';
    }).join('');

    setStatus(result);
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function onSchemeChange() {
    updateCustomRatiosVisibility();
    var input = getInput();
    var scheme = getResolvedRatios(input);
    if (scheme.ratios.length) {
      input.enabledFlags = scheme.ratios.map(function () { return true; });
    }
    runAnalysis();
  }

  function selectAllSteps(checked) {
    document.querySelectorAll('#steps-body input[type="checkbox"]').forEach(function (cb) {
      cb.checked = checked;
    });
    runAnalysis();
  }

  function getJsPDF() {
    return window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : window.jsPDF || null;
  }

  function sanitizePdf(text) {
    return String(text).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/φ/g, 'phi').replace(/₂/g, '2').replace(/₁/g, '1');
  }

  function exportPdf() {
    try {
      var JsPDF = getJsPDF();
      if (!JsPDF) {
        alert('PDF library failed to load. Please refresh the page.');
        return;
      }
      if (!lastResult) runAnalysis();

      var doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var a = lastResult;
      var r = a.result;
      var fmt = api().formatNum;
      var date = new Date().toLocaleString();
      var margin = 14;
      var y = 14;
      var pageW = 210;
      var maxW = pageW - margin * 2;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Power Factor Correction Report', margin, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(sanitizePdf('Generated ' + date + ' | A4 portrait'), margin, y);
      y += 8;
      doc.setTextColor(0);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Inputs', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(sanitizePdf('Active load P: ' + fmt(a.input.kW, 1) + ' kW'), margin + 2, y);
      y += 5;
      doc.text(sanitizePdf('PFR kick-in PF: ' + api().formatPf(a.input.pfKick)), margin + 2, y);
      y += 5;
      doc.text(sanitizePdf('Target PF: ' + api().formatPf(a.input.pfTarget)), margin + 2, y);
      y += 5;
      doc.text(sanitizePdf('Step scheme: ' + (r.schemeLabel || api().getScheme(a.input.schemeId).label)), margin + 2, y);
      y += 5;
      if (a.input.schemeId === 'custom') {
        doc.text(sanitizePdf('Custom ratios: ' + a.input.customRatios), margin + 2, y);
        y += 5;
      }
      doc.text(sanitizePdf('Base kVAr (ratio x1): ' + fmt(a.input.baseKvar, 1) + ' kVAr'), margin + 2, y);
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Results', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(sanitizePdf('Required kVAr: ' + fmt(r.requiredKvar, 1) + ' kVAr'), margin + 2, y);
      y += 5;
      doc.text(sanitizePdf('Designed kVAr (selected steps): ' + fmt(r.designedKvar, 1) + ' kVAr'), margin + 2, y);
      y += 5;
      if (Number.isFinite(r.marginKvar)) {
        doc.text(sanitizePdf('Margin: ' + fmt(r.marginKvar, 1) + ' kVAr'), margin + 2, y);
        y += 5;
      }
      doc.text(sanitizePdf('Achievable PF: ' + api().formatPf(r.pfAchieved)), margin + 2, y);
      y += 8;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Capacitor bank steps', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      r.steps.forEach(function (step) {
        if (y > 270) { doc.addPage(); y = 14; }
        var inc = step.enabled ? 'Yes' : 'No';
        doc.text(
          sanitizePdf('Step ' + step.step + ' | Ratio ' + step.ratio + ' | ' + fmt(step.kvar, 1) + ' kVAr | Included: ' + inc),
          margin + 2,
          y,
        );
        y += 4.5;
      });
      y += 4;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Analysis', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      r.lines.forEach(function (line) {
        var wrapped = doc.splitTextToSize(sanitizePdf(line), maxW - 4);
        wrapped.forEach(function (wline) {
          if (y > 275) { doc.addPage(); y = 14; }
          doc.text(wline, margin + 2, y);
          y += 4.5;
        });
      });

      doc.save('power-factor-correction-' + Date.now() + '.pdf');
    } catch (err) {
      console.error(err);
      alert('PDF export failed: ' + err.message);
    }
  }

  function init() {
    if (!window.PFCalc) {
      document.getElementById('pf-status').textContent = 'Calculation module failed to load.';
      return;
    }
    renderSchemeOptions();
    updateCustomRatiosVisibility();
    document.querySelectorAll('#pf-form input, #pf-form select').forEach(function (el) {
      el.addEventListener('input', runAnalysis);
      el.addEventListener('change', runAnalysis);
    });
    document.getElementById('custom-ratios').addEventListener('input', runAnalysis);
    document.getElementById('cap-scheme').addEventListener('change', onSchemeChange);
    document.getElementById('btn-select-all').addEventListener('click', function () { selectAllSteps(true); });
    document.getElementById('btn-clear-steps').addEventListener('click', function () { selectAllSteps(false); });
    document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);
    runAnalysis();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
