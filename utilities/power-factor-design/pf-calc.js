/**
 * Power factor correction — kVAR sizing and cap-bank stepping.
 */
(function () {
  'use strict';

  var MAX_PFR_STEPS = 12;

  var CAP_BANK_SCHEMES = [
    { id: 'pfr-6-112244', label: '6 steps — 1 : 1 : 2 : 2 : 4 : 4', ratios: [1, 1, 2, 2, 4, 4], steps: 6 },
    { id: 'pfr-6-122444', label: '6 steps — 1 : 2 : 2 : 4 : 4 : 4', ratios: [1, 2, 2, 4, 4, 4], steps: 6 },
    { id: 'pfr-6-binary', label: '6 steps — 1 : 2 : 4 : 8 : 16 : 32 (binary)', ratios: [1, 2, 4, 8, 16, 32], steps: 6 },
    { id: 'pfr-6-111224', label: '6 steps — 1 : 1 : 1 : 2 : 2 : 4', ratios: [1, 1, 1, 2, 2, 4], steps: 6 },
    { id: 'pfr-12-quad', label: '12 steps — 1 : 1 : 1 : 1 : 2 : 2 : 2 : 2 : 4 : 4 : 4 : 4', ratios: [1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4], steps: 12 },
    { id: 'pfr-12-progressive', label: '12 steps — 1 : 1 : 2 : 2 : 3 : 3 : 4 : 4 : 6 : 6 : 8 : 8', ratios: [1, 1, 2, 2, 3, 3, 4, 4, 6, 6, 8, 8], steps: 12 },
    { id: 'pfr-12-paired', label: '12 steps — 1 : 1 : 2 : 2 : 4 : 4 : 8 : 8 : 16 : 16 : 32 : 32', ratios: [1, 1, 2, 2, 4, 4, 8, 8, 16, 16, 32, 32], steps: 12 },
    { id: 'pfr-12-112244x2', label: '12 steps — 1:1:2:2:4:4 × 2 banks', ratios: [1, 1, 2, 2, 4, 4, 1, 1, 2, 2, 4, 4], steps: 12 },
    { id: 'custom', label: 'Custom ratios…', ratios: [], steps: 0, custom: true },
  ];

  function formatRatioList(ratios) {
    return ratios.join(' : ');
  }

  /** Parse user string e.g. "1:1:2:2:4:4" or "1, 2, 4, 8". */
  function parseRatioString(str) {
    if (!str || !String(str).trim()) {
      return { valid: false, ratios: [], error: 'Enter custom ratios separated by colons (e.g. 1:1:2:2:4:4).' };
    }
    var parts = String(str).trim().split(/[\s:,/]+/).filter(Boolean);
    var ratios = [];
    for (var i = 0; i < parts.length; i++) {
      var n = parseInt(parts[i], 10);
      if (!Number.isFinite(n) || n <= 0) {
        return { valid: false, ratios: [], error: 'Invalid ratio "' + parts[i] + '" — use positive whole numbers only.' };
      }
      ratios.push(n);
    }
    if (ratios.length < 1) {
      return { valid: false, ratios: [], error: 'At least one capacitor step is required.' };
    }
    if (ratios.length > MAX_PFR_STEPS) {
      return {
        valid: false,
        ratios: [],
        error: 'Maximum ' + MAX_PFR_STEPS + ' steps — standard PFR controllers support 6 or 12 outputs.',
      };
    }
    return { valid: true, ratios: ratios, error: null };
  }

  function resolveScheme(schemeId, customRatioStr) {
    if (schemeId === 'custom') {
      var parsed = parseRatioString(customRatioStr);
      if (!parsed.valid) {
        return {
          id: 'custom',
          label: 'Custom (invalid)',
          ratios: [],
          valid: false,
          error: parsed.error,
        };
      }
      return {
        id: 'custom',
        label: 'Custom — ' + formatRatioList(parsed.ratios) + ' (' + parsed.ratios.length + ' steps)',
        ratios: parsed.ratios,
        valid: true,
        error: null,
      };
    }
    for (var i = 0; i < CAP_BANK_SCHEMES.length; i++) {
      if (CAP_BANK_SCHEMES[i].id === schemeId) {
        return {
          id: CAP_BANK_SCHEMES[i].id,
          label: CAP_BANK_SCHEMES[i].label,
          ratios: CAP_BANK_SCHEMES[i].ratios.slice(),
          valid: true,
          error: null,
        };
      }
    }
    var fallback = CAP_BANK_SCHEMES[0];
    return {
      id: fallback.id,
      label: fallback.label,
      ratios: fallback.ratios.slice(),
      valid: true,
      error: null,
    };
  }

  function getScheme(schemeId) {
    return resolveScheme(schemeId, '');
  }

  function clampPf(pf) {
    if (!Number.isFinite(pf)) return NaN;
    return Math.max(0.01, Math.min(1, pf));
  }

  function tanFromPf(pf) {
    pf = clampPf(pf);
    if (!Number.isFinite(pf)) return NaN;
    return Math.tan(Math.acos(pf));
  }

  function pfFromTan(tanPhi) {
    if (!Number.isFinite(tanPhi)) return NaN;
    return 1 / Math.sqrt(1 + tanPhi * tanPhi);
  }

  /** Required capacitive kVAR to improve PF from pfFrom to pfTo at active load kW. */
  function requiredKvar(kW, pfFrom, pfTo) {
    if (!kW || kW <= 0) return { kvar: 0, valid: false, reason: 'Enter active load kW greater than zero.' };
    if (!Number.isFinite(pfFrom) || !Number.isFinite(pfTo)) {
      return { kvar: NaN, valid: false, reason: 'Power factor values must be valid numbers.' };
    }
    if (pfFrom <= 0 || pfFrom > 1 || pfTo <= 0 || pfTo > 1) {
      return { kvar: NaN, valid: false, reason: 'Power factor must be between 0 and 1 (e.g. 0.85).' };
    }
    if (pfFrom >= pfTo) {
      return {
        kvar: 0,
        valid: true,
        reason: 'Kick-in PF is already at or better than the target — no capacitive correction required.',
        qBefore: kW * tanFromPf(pfFrom),
        qAfterTarget: kW * tanFromPf(pfTo),
      };
    }
    var tan1 = tanFromPf(pfFrom);
    var tan2 = tanFromPf(pfTo);
    var kvar = kW * (tan1 - tan2);
    return {
      kvar: kvar,
      valid: true,
      qBefore: kW * tan1,
      qAfterTarget: kW * tan2,
      tanFrom: tan1,
      tanTo: tan2,
    };
  }

  function buildSteps(schemeId, baseKvar, enabledFlags, customRatioStr) {
    var scheme = resolveScheme(schemeId, customRatioStr);
    if (!scheme.valid || !scheme.ratios.length) {
      return { steps: [], scheme: scheme };
    }
    var base = Number(baseKvar) || 0;
    var steps = scheme.ratios.map(function (ratio, idx) {
      var kvar = base * ratio;
      var enabled = enabledFlags ? !!enabledFlags[idx] : true;
      return {
        step: idx + 1,
        ratio: ratio,
        kvar: kvar,
        enabled: enabled,
      };
    });
    return { steps: steps, scheme: scheme };
  }

  function totalDesignedKvar(steps) {
    var sum = 0;
    steps.forEach(function (s) {
      if (s.enabled) sum += s.kvar;
    });
    return sum;
  }

  function achievablePf(kW, pfFrom, designedKvar) {
    if (!kW || kW <= 0) return NaN;
    var qBefore = kW * tanFromPf(pfFrom);
    var qNet = qBefore - designedKvar;
    return pfFromTan(qNet / kW);
  }

  function isLeading(kW, pfFrom, designedKvar) {
    if (!kW || kW <= 0) return false;
    var qBefore = kW * tanFromPf(pfFrom);
    return designedKvar > qBefore;
  }

  function buildAnalysis(input) {
    var kW = input.kW;
    var pfKick = input.pfKick;
    var pfTarget = input.pfTarget;
    var req = requiredKvar(kW, pfKick, pfTarget);
    var built = buildSteps(input.schemeId, input.baseKvar, input.enabledFlags, input.customRatios);
    var scheme = built.scheme;
    var steps = built.steps;

    if (!scheme.valid) {
      return {
        requiredKvar: NaN,
        designedKvar: 0,
        pfAchieved: NaN,
        steps: [],
        schemeLabel: scheme.label,
        lines: [scheme.error],
        status: 'error',
      };
    }

    var designed = totalDesignedKvar(steps);
    var pfAchieved = achievablePf(kW, pfKick, designed);
    var leading = isLeading(kW, pfKick, designed);
    var lines = [];

    if (!req.valid) {
      lines.push(req.reason);
      return {
        requiredKvar: NaN,
        designedKvar: designed,
        pfAchieved: pfAchieved,
        steps: steps,
        schemeLabel: scheme.label,
        lines: lines,
        status: 'error',
      };
    }

    if (req.reason && req.kvar === 0) {
      lines.push(req.reason);
      return {
        requiredKvar: 0,
        designedKvar: designed,
        pfAchieved: pfKick,
        qBefore: req.qBefore,
        qAfterTarget: req.qAfterTarget,
        steps: steps,
        schemeLabel: scheme.label,
        lines: lines,
        status: 'ok',
      };
    }

    var required = req.kvar;
    var margin = designed - required;
    var marginPct = required > 0 ? (margin / required) * 100 : 0;

    lines.push(
      'Load ' + formatNum(kW, 1) + ' kW at kick-in PF ' + formatPf(pfKick) +
      ' draws ' + formatNum(req.qBefore, 1) + ' kVAr. Target PF ' + formatPf(pfTarget) +
      ' needs net reactive reduced to ' + formatNum(req.qAfterTarget, 1) + ' kVAr.'
    );
    lines.push('Required capacitive correction: ' + formatNum(required, 1) + ' kVAr.');

    if (designed <= 0) {
      lines.push('No capacitor steps selected — designed bank is 0 kVAr.');
    } else {
      lines.push(
        'Designed bank (selected steps): ' + formatNum(designed, 1) + ' kVAr. ' +
        'Achievable PF with full selected bank: ' + formatPf(pfAchieved) +
        (leading ? ' (leading — capacitive surplus)' : '') + '.'
      );
      if (margin < -0.5) {
        lines.push(
          'Undersized by ' + formatNum(Math.abs(margin), 1) + ' kVAr (' +
          formatNum(Math.abs(marginPct), 1) + '%). Target PF may not be reached — add steps or increase base kVAr.'
        );
      } else if (leading) {
        lines.push(
          'Oversized by ' + formatNum(margin, 1) + ' kVAr (' + formatNum(marginPct, 1) +
          '%). Net reactive becomes leading (capacitive) — use PFR staging to avoid over-compensation at light load.'
        );
      } else if (margin > required * 0.05) {
        lines.push(
          'Oversized by ' + formatNum(margin, 1) + ' kVAr (' + formatNum(marginPct, 1) +
          '%). Risk of leading power factor at light load — review PFR step switching and C/kVAr ratio.'
        );
      } else {
        lines.push('Designed kVAr is within ~5% of required — suitable for staged APFC operation.');
      }
    }

    var status = 'ok';
    if (designed < required - 0.5) status = 'warn';
    if (leading || (pfAchieved < pfTarget - 0.005 && designed > 0 && !leading)) status = 'warn';

    return {
      requiredKvar: required,
      designedKvar: designed,
      pfAchieved: pfAchieved,
      qBefore: req.qBefore,
      qAfterTarget: req.qAfterTarget,
      marginKvar: margin,
      marginPct: marginPct,
      steps: steps,
      schemeLabel: scheme.label,
      lines: lines,
      status: status,
    };
  }

  function formatNum(n, dec) {
    if (!Number.isFinite(n)) return '—';
    return n.toFixed(dec == null ? 1 : dec);
  }

  function formatPf(pf) {
    if (!Number.isFinite(pf)) return '—';
    return pf.toFixed(3) + ' (' + (pf * 100).toFixed(1) + '%)';
  }

  window.PFCalc = {
    CAP_BANK_SCHEMES: CAP_BANK_SCHEMES,
    MAX_PFR_STEPS: MAX_PFR_STEPS,
    parseRatioString: parseRatioString,
    resolveScheme: resolveScheme,
    requiredKvar: requiredKvar,
    getScheme: getScheme,
    buildSteps: buildSteps,
    totalDesignedKvar: totalDesignedKvar,
    achievablePf: achievablePf,
    buildAnalysis: buildAnalysis,
    formatNum: formatNum,
    formatPf: formatPf,
    formatRatioList: formatRatioList,
  };
})();
