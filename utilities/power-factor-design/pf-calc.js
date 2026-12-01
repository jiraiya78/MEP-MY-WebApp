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

  /**
   * Pick the smallest combination of enabled steps that reaches target PF
   * without going leading. Falls back to best lagging / least overshoot.
   */
  function selectStepCombination(steps, kW, pfFrom, pfTarget) {
    var enabled = [];
    steps.forEach(function (s) {
      if (s.enabled && s.kvar > 0) enabled.push(s);
    });

    var empty = {
      steps: [],
      stepNumbers: [],
      appliedKvar: 0,
      pfAfter: clampPf(pfFrom),
      meetsTarget: clampPf(pfFrom) + 1e-9 >= clampPf(pfTarget),
      leading: false,
      requiredKvar: 0,
    };

    if (!kW || kW <= 0 || !Number.isFinite(pfFrom)) {
      return Object.assign({}, empty, { pfAfter: NaN, meetsTarget: false });
    }

    var req = requiredKvar(kW, pfFrom, pfTarget);
    empty.requiredKvar = req.valid ? req.kvar : 0;

    if (clampPf(pfFrom) + 1e-9 >= clampPf(pfTarget)) {
      return empty;
    }

    var qBefore = kW * tanFromPf(pfFrom);
    var n = enabled.length;
    var best = null;

    function scoreCandidate(cand) {
      // Lower is better
      var pfGap = clampPf(pfTarget) - cand.pfAfter;
      if (!cand.leading && cand.meetsTarget) {
        return { tier: 0, kvar: cand.appliedKvar, steps: cand.steps.length, gap: 0 };
      }
      if (!cand.leading) {
        return { tier: 1, kvar: cand.appliedKvar, steps: cand.steps.length, gap: Math.max(0, pfGap) };
      }
      return {
        tier: 2,
        kvar: cand.appliedKvar - qBefore,
        steps: cand.steps.length,
        gap: Math.abs(pfGap),
      };
    }

    function better(a, b) {
      var sa = scoreCandidate(a);
      var sb = scoreCandidate(b);
      if (sa.tier !== sb.tier) return sa.tier < sb.tier;
      if (sa.tier === 0 || sa.tier === 2) {
        if (Math.abs(sa.kvar - sb.kvar) > 0.05) return sa.kvar < sb.kvar;
      } else if (Math.abs(sa.gap - sb.gap) > 1e-4) {
        return sa.gap < sb.gap;
      }
      if (sa.steps !== sb.steps) return sa.steps < sb.steps;
      return sa.kvar < sb.kvar;
    }

    var limit = 1 << n;
    for (var mask = 0; mask < limit; mask++) {
      var chosen = [];
      var kvar = 0;
      for (var i = 0; i < n; i++) {
        if (mask & (1 << i)) {
          chosen.push(enabled[i]);
          kvar += enabled[i].kvar;
        }
      }
      var pfAfter = achievablePf(kW, pfFrom, kvar);
      var leading = kvar > qBefore + 1e-9;
      var cand = {
        steps: chosen,
        stepNumbers: chosen.map(function (s) { return s.step; }),
        appliedKvar: kvar,
        pfAfter: pfAfter,
        meetsTarget: Number.isFinite(pfAfter) && pfAfter + 1e-9 >= clampPf(pfTarget) && !leading,
        leading: leading,
        requiredKvar: empty.requiredKvar,
      };
      if (!best || better(cand, best)) best = cand;
    }

    return best || empty;
  }

  /**
   * Motor-alone kick-in scenario (not combined with plant load P).
   */
  function analyzeMotorKickIn(label, motorKw, motorPf, pfKick, pfTarget, steps) {
    var lines = [];
    var kw = Number(motorKw);
    var pf = clampPf(Number(motorPf));

    if (!Number.isFinite(kw) || kw <= 0) {
      return {
        label: label,
        valid: false,
        motorKw: kw,
        motorPf: pf,
        belowThreshold: false,
        selection: null,
        lines: [label + ': enter motor kW greater than zero to analyse.'],
      };
    }
    if (!Number.isFinite(pf)) {
      return {
        label: label,
        valid: false,
        motorKw: kw,
        motorPf: pf,
        belowThreshold: false,
        selection: null,
        lines: [label + ': motor PF must be between 0 and 1.'],
      };
    }

    var qMotor = kw * tanFromPf(pf);
    var below = pf + 1e-9 < clampPf(pfKick);
    var selection = selectStepCombination(steps || [], kw, pf, pfTarget);

    lines.push(
      label + ': ' + formatNum(kw, 1) + ' kW at PF ' + formatPf(pf) +
      ' draws ' + formatNum(qMotor, 1) + ' kVAr (motor alone).'
    );

    if (!below) {
      lines.push(
        'PF is at or above PFR kick-in (' + formatPf(pfKick) +
        ') — controller should not step capacitors for this motor start.'
      );
      return {
        label: label,
        valid: true,
        motorKw: kw,
        motorPf: pf,
        qMotor: qMotor,
        belowThreshold: false,
        selection: {
          steps: [],
          stepNumbers: [],
          appliedKvar: 0,
          pfAfter: pf,
          meetsTarget: pf + 1e-9 >= clampPf(pfTarget),
          leading: false,
          requiredKvar: 0,
        },
        lines: lines,
      };
    }

    lines.push(
      'PF drops below kick-in threshold ' + formatPf(pfKick) +
      ' — PFR should switch capacitors.'
    );

    var enabledCount = 0;
    (steps || []).forEach(function (s) {
      if (s.enabled && s.kvar > 0) enabledCount += 1;
    });

    if (!selection.stepNumbers.length) {
      if (enabledCount === 0) {
        lines.push(
          'No enabled capacitor steps available. Required correction to reach target PF ' +
          formatPf(pfTarget) + ': ' + formatNum(selection.requiredKvar, 1) + ' kVAr.'
        );
      } else {
        lines.push(
          'Required correction to reach target PF ' + formatPf(pfTarget) + ': ' +
          formatNum(selection.requiredKvar, 1) + ' kVAr. Smallest enabled step would over-compensate ' +
          '(leading PF) on this motor alone — no step recommended; consider a finer base kVAr or leave uncorrected for this start.'
        );
        lines.push(
          'Resulting PF with no capacitance applied: ' + formatPf(selection.pfAfter) +
          ' — does not meet target ' + formatPf(pfTarget) + '.'
        );
      }
    } else {
      lines.push(
        'Selected steps: ' + selection.stepNumbers.join(' + ') +
        ' (' + formatNum(selection.appliedKvar, 1) + ' kVAr applied). ' +
        'Required for target: ' + formatNum(selection.requiredKvar, 1) + ' kVAr.'
      );
      lines.push(
        'Resulting PF after applied capacitance: ' + formatPf(selection.pfAfter) +
        (selection.leading ? ' (leading — capacitive surplus)' : '') +
        (selection.meetsTarget
          ? ' — meets target ' + formatPf(pfTarget) + '.'
          : ' — does not fully meet target ' + formatPf(pfTarget) + '.')
      );
    }

    return {
      label: label,
      valid: true,
      motorKw: kw,
      motorPf: pf,
      qMotor: qMotor,
      belowThreshold: true,
      selection: selection,
      lines: lines,
    };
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

    function withMotors(payload) {
      var motorSmall = analyzeMotorKickIn(
        'Smallest motor',
        input.motorSmallKw,
        input.motorSmallPf,
        pfKick,
        pfTarget,
        steps
      );
      var motorLarge = analyzeMotorKickIn(
        'Largest motor',
        input.motorLargeKw,
        input.motorLargePf,
        pfKick,
        pfTarget,
        steps
      );
      payload.motorSmall = motorSmall;
      payload.motorLarge = motorLarge;
      if (
        payload.status !== 'error' &&
        ((motorSmall.valid && motorSmall.belowThreshold && motorSmall.selection && !motorSmall.selection.meetsTarget) ||
          (motorLarge.valid && motorLarge.belowThreshold && motorLarge.selection && !motorLarge.selection.meetsTarget))
      ) {
        payload.status = 'warn';
      }
      return payload;
    }

    if (!req.valid) {
      lines.push(req.reason);
      return withMotors({
        requiredKvar: NaN,
        designedKvar: designed,
        pfAchieved: pfAchieved,
        steps: steps,
        schemeLabel: scheme.label,
        lines: lines,
        status: 'error',
      });
    }

    if (req.reason && req.kvar === 0) {
      lines.push(req.reason);
      return withMotors({
        requiredKvar: 0,
        designedKvar: designed,
        pfAchieved: pfKick,
        qBefore: req.qBefore,
        qAfterTarget: req.qAfterTarget,
        steps: steps,
        schemeLabel: scheme.label,
        lines: lines,
        status: 'ok',
      });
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

    return withMotors({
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
    });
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
    selectStepCombination: selectStepCombination,
    analyzeMotorKickIn: analyzeMotorKickIn,
    buildAnalysis: buildAnalysis,
    formatNum: formatNum,
    formatPf: formatPf,
    formatRatioList: formatRatioList,
  };
})();
