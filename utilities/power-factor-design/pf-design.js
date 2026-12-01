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
      motorSmallKw: num('motor-small-kw'),
      motorSmallPf: num('motor-small-pf'),
      motorLargeKw: num('motor-large-kw'),
      motorLargePf: num('motor-large-pf'),
      reportTitle: document.getElementById('report-title').value,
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
      el.textContent = 'Review bank sizing or motor kick-in — target PF may not be met, or bank is oversized.';
      return;
    }
    el.className = 'pf-status pf-status--ok';
    el.textContent = 'Calculation complete — verify PFR settings and manufacturer capacitor ratings on site.';
  }

  function motorBadge(motor) {
    if (!motor || !motor.valid) {
      return { cls: 'pf-motor-badge--muted', text: 'Not analysed' };
    }
    if (!motor.belowThreshold) {
      return { cls: 'pf-motor-badge--ok', text: 'No step-in needed' };
    }
    if (motor.selection && motor.selection.meetsTarget) {
      return { cls: 'pf-motor-badge--ok', text: 'Steps in · target met' };
    }
    if (motor.selection && motor.selection.leading) {
      return { cls: 'pf-motor-badge--warn', text: 'Steps in · leading risk' };
    }
    return { cls: 'pf-motor-badge--bad', text: 'Steps in · target not met' };
  }

  function renderMotorCard(bodyId, motor) {
    var el = document.getElementById(bodyId);
    if (!el) return;
    if (!motor || !motor.valid) {
      el.innerHTML = '<p>' + escapeHtml((motor && motor.lines && motor.lines[0]) || 'Enter motor kW to analyse.') + '</p>';
      return;
    }

    var badge = motorBadge(motor);
    var sel = motor.selection || {};
    var stepsText =
      sel.stepNumbers && sel.stepNumbers.length ? sel.stepNumbers.join(' + ') : '—';

    var kv =
      '<dl class="pf-motor-kv">' +
      '<dt>Motor</dt><dd>' + escapeHtml(api().formatNum(motor.motorKw, 1) + ' kW') + '</dd>' +
      '<dt>PF (alone)</dt><dd>' + escapeHtml(api().formatPf(motor.motorPf)) + '</dd>' +
      '<dt>Q draw</dt><dd>' + escapeHtml(api().formatNum(motor.qMotor, 1) + ' kVAr') + '</dd>' +
      '<dt>Below kick-in?</dt><dd>' + (motor.belowThreshold ? 'Yes' : 'No') + '</dd>';

    if (motor.belowThreshold) {
      kv +=
        '<dt>Steps applied</dt><dd>' + escapeHtml(stepsText) + '</dd>' +
        '<dt>Applied kVAr</dt><dd>' + escapeHtml(api().formatNum(sel.appliedKvar || 0, 1)) + '</dd>' +
        '<dt>PF after</dt><dd>' + escapeHtml(api().formatPf(sel.pfAfter)) + '</dd>';
    }
    kv += '</dl>';

    var notes = '<ul class="pf-motor-notes">' +
      (motor.lines || []).map(function (line) {
        return '<li>' + escapeHtml(line) + '</li>';
      }).join('') +
      '</ul>';

    el.innerHTML =
      '<span class="pf-motor-badge ' + badge.cls + '">' + escapeHtml(badge.text) + '</span>' +
      kv +
      notes;
  }

  function runAnalysis() {
    var input = getInput();
    var scheme = getResolvedRatios(input);
    if (getEnabledFlags().length !== scheme.ratios.length && scheme.ratios.length) {
      input.enabledFlags = scheme.ratios.map(function () { return true; });
    }
    var result = api().buildAnalysis(input);
    lastResult = { input: input, result: result, reportTitle: input.reportTitle };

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

    renderMotorCard('motor-small-body', result.motorSmall);
    renderMotorCard('motor-large-body', result.motorLarge);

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

  function exportPdf() {
    try {
      if (!lastResult) runAnalysis();
      if (!window.PFReportPdf || !window.PFReportPdf.generatePfReportPdf) {
        alert('PDF report module failed to load. Please refresh the page.');
        return;
      }
      window.PFReportPdf.generatePfReportPdf(lastResult);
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
