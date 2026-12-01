/**
 * Power Factor Correction PDF — LPS-style chrome (header bar, numbered sections, footer).
 */
(function () {
  'use strict';

  var MARGIN = 14;
  var CONTENT_W = 182;
  var LABEL_COL = 78;
  var VALUE_COL = MARGIN + LABEL_COL + 4;
  var VALUE_W = CONTENT_W - LABEL_COL - 4;
  var PAGE_W = 210;
  var FOOTER_Y = 287;
  var HEADER_H = 11;
  var BODY_TOP = 22;
  var TOTAL_PAGES_PLACEHOLDER = '%%TP%%';

  var INK = { r: 28, g: 36, b: 48 };
  var MUTED = { r: 90, g: 98, b: 110 };
  var LINE = { r: 200, g: 206, b: 214 };
  var PASS = { r: 22, g: 120, b: 72 };
  var FAIL = { r: 180, g: 48, b: 40 };
  var WARN = { r: 160, g: 100, b: 30 };

  function getJsPDF() {
    return window.jspdf && window.jspdf.jsPDF ? window.jspdf.jsPDF : window.jsPDF || null;
  }

  function pdfText(text) {
    return String(text)
      .replace(/\u2014/g, '-')
      .replace(/\u2013/g, '-')
      .replace(/\u2212/g, '-')
      .replace(/\u00D7/g, 'x')
      .replace(/×/g, 'x')
      .replace(/φ/g, 'phi')
      .replace(/₁/g, '1')
      .replace(/₂/g, '2')
      .replace(/≤/g, '<=')
      .replace(/≥/g, '>=')
      .replace(/²/g, '2')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function reportDate() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function drawPageChrome(doc, reportTitle, pageNum) {
    doc.setFillColor(INK.r, INK.g, INK.b);
    doc.rect(0, 0, PAGE_W, HEADER_H, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(pdfText(reportTitle).slice(0, 72), MARGIN, 7.2);
    doc.setFont('helvetica', 'normal');
    doc.text('APFC / PFR', PAGE_W - MARGIN, 7.2, { align: 'right' });
    doc.setTextColor(INK.r, INK.g, INK.b);

    doc.setDrawColor(LINE.r, LINE.g, LINE.b);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, FOOTER_Y - 4, PAGE_W - MARGIN, FOOTER_Y - 4);
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
    doc.text('Report Date: ' + reportDate(), MARGIN, FOOTER_Y);
    doc.text(
      pdfText('Page ' + pageNum + ' of ' + TOTAL_PAGES_PLACEHOLDER),
      PAGE_W - MARGIN,
      FOOTER_Y,
      { align: 'right' }
    );
    doc.setTextColor(0);
  }

  function ensureSpace(doc, y, need, reportTitle) {
    if (y + need > FOOTER_Y - 10) {
      var page = doc.internal.getCurrentPageInfo().pageNumber;
      drawPageChrome(doc, reportTitle, page);
      doc.addPage();
      drawPageChrome(doc, reportTitle, doc.internal.getCurrentPageInfo().pageNumber);
      return BODY_TOP;
    }
    return y;
  }

  function sectionTitle(doc, y, title, reportTitle) {
    y = ensureSpace(doc, y, 14, reportTitle);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.text(pdfText(title).toUpperCase(), MARGIN, y);
    y += 2.5;
    doc.setDrawColor(INK.r, INK.g, INK.b);
    doc.setLineWidth(0.35);
    doc.line(MARGIN, y, MARGIN + CONTENT_W, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);
    return y + 5;
  }

  function kvRow(doc, y, label, value, reportTitle, indent) {
    indent = indent || 0;
    y = ensureSpace(doc, y, 7, reportTitle);
    var lx = MARGIN + indent;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
    doc.text(pdfText(label), lx, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);
    var lines = doc.splitTextToSize(pdfText(value), VALUE_W - indent);
    if (lines.length === 1) {
      doc.text(lines[0], VALUE_COL, y);
      return y + 5.5;
    }
    var cy = y;
    lines.forEach(function (line, i) {
      cy = ensureSpace(doc, cy, 5, reportTitle);
      doc.text(line, i === 0 ? VALUE_COL : lx + 4, cy);
      cy += 4.5;
    });
    return cy + 1;
  }

  function formulaLine(doc, y, text, reportTitle, indent) {
    indent = indent == null ? 6 : indent;
    y = ensureSpace(doc, y, 6, reportTitle);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(40, 44, 52);
    var lines = doc.splitTextToSize(pdfText(text), CONTENT_W - indent);
    doc.text(lines, MARGIN + indent, y);
    doc.setTextColor(0);
    return y + lines.length * 4.2 + 1.5;
  }

  function summaryBox(doc, y, reportTitle, text) {
    y = ensureSpace(doc, y, 28, reportTitle);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(LINE.r, LINE.g, LINE.b);
    doc.roundedRect(MARGIN, y, CONTENT_W, 24, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Design Basis', MARGIN + 4, y + 7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
    var note = doc.splitTextToSize(pdfText(text), CONTENT_W - 8);
    doc.text(note, MARGIN + 4, y + 12);
    doc.setTextColor(0);
    return y + 30;
  }

  function drawStepsTable(doc, y, steps, reportTitle) {
    y = ensureSpace(doc, y, 20, reportTitle);
    var cols = [28, 28, 48, 40, 38];
    var headers = ['Step', 'Ratio', 'kVAr', 'Included', 'Role'];
    var rowH = 6.5;
    var x = MARGIN;

    doc.setFillColor(240, 243, 247);
    doc.rect(MARGIN, y - 4.5, CONTENT_W, rowH + 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    headers.forEach(function (h, i) {
      doc.text(pdfText(h), x + 2, y);
      x += cols[i];
    });
    y += rowH;
    doc.setDrawColor(LINE.r, LINE.g, LINE.b);
    doc.setLineWidth(0.15);

    (steps || []).forEach(function (step) {
      y = ensureSpace(doc, y, rowH + 2, reportTitle);
      x = MARGIN;
      doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(0);
      var cells = [
        String(step.step),
        String(step.ratio),
        window.PFCalc.formatNum(step.kvar, 1),
        step.enabled ? 'Yes' : 'No',
        step.enabled ? 'Available' : 'Excluded',
      ];
      cells.forEach(function (c, i) {
        doc.text(pdfText(c), x + 2, y);
        x += cols[i];
      });
      y += rowH;
    });
    doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
    return y + 4;
  }

  function motorStatusColor(motor) {
    if (!motor || !motor.valid) return MUTED;
    if (!motor.belowThreshold) return PASS;
    if (motor.selection && motor.selection.meetsTarget) return PASS;
    if (motor.selection && motor.selection.leading) return WARN;
    return FAIL;
  }

  function motorStatusLabel(motor) {
    if (!motor || !motor.valid) return 'Not analysed';
    if (!motor.belowThreshold) return 'No step-in (PF above kick-in)';
    if (motor.selection && motor.selection.meetsTarget) return 'Steps in - target met';
    if (motor.selection && motor.selection.leading) return 'Steps in - leading risk';
    return 'Steps in - target not met';
  }

  function drawMotorSection(doc, y, sectionLabel, motor, pfKick, pfTarget, reportTitle) {
    y = sectionTitle(doc, y, sectionLabel, reportTitle);
    if (!motor || !motor.valid) {
      y = formulaLine(doc, y, (motor && motor.lines && motor.lines[0]) || 'Motor data not entered.', reportTitle, 0);
      return y + 2;
    }

    var sel = motor.selection || {};
    var status = motorStatusLabel(motor);
    var color = motorStatusColor(motor);

    y = kvRow(doc, y, 'Motor rating', window.PFCalc.formatNum(motor.motorKw, 1) + ' kW', reportTitle);
    y = kvRow(doc, y, 'Motor PF (alone)', window.PFCalc.formatPf(motor.motorPf), reportTitle);
    y = kvRow(doc, y, 'Reactive draw Q', window.PFCalc.formatNum(motor.qMotor, 1) + ' kVAr', reportTitle);
    y = kvRow(doc, y, 'Below kick-in ' + window.PFCalc.formatPf(pfKick) + '?', motor.belowThreshold ? 'Yes' : 'No', reportTitle);

    y = ensureSpace(doc, y, 8, reportTitle);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(color.r, color.g, color.b);
    doc.text(pdfText('Outcome: ' + status), MARGIN, y);
    doc.setTextColor(0);
    y += 6;

    if (motor.belowThreshold) {
      y = kvRow(
        doc,
        y,
        'Steps applied',
        sel.stepNumbers && sel.stepNumbers.length ? sel.stepNumbers.join(' + ') : 'None',
        reportTitle
      );
      y = kvRow(doc, y, 'Applied capacitance', window.PFCalc.formatNum(sel.appliedKvar || 0, 1) + ' kVAr', reportTitle);
      y = kvRow(doc, y, 'Required for target', window.PFCalc.formatNum(sel.requiredKvar || 0, 1) + ' kVAr', reportTitle);
      y = kvRow(doc, y, 'PF after correction', window.PFCalc.formatPf(sel.pfAfter), reportTitle);
      y = kvRow(doc, y, 'Meets target ' + window.PFCalc.formatPf(pfTarget) + '?', sel.meetsTarget ? 'Yes' : 'No', reportTitle);
    }

    (motor.lines || []).forEach(function (line) {
      y = formulaLine(doc, y, line, reportTitle, 0);
    });
    return y + 2;
  }

  /**
   * @param {{ input: object, result: object, reportTitle?: string }} payload
   */
  function generatePfReportPdf(payload) {
    var JsPDF = getJsPDF();
    if (!JsPDF) throw new Error('PDF library failed to load. Please refresh the page.');
    if (!window.PFCalc) throw new Error('Calculation module failed to load.');

    var input = payload.input;
    var r = payload.result;
    var reportTitle = pdfText((payload.reportTitle || '').trim() || 'Power Factor Correction Report');
    var fmt = window.PFCalc.formatNum;
    var fmtPf = window.PFCalc.formatPf;

    var doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    drawPageChrome(doc, reportTitle, 1);

    var y = 28;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    var titleLines = doc.splitTextToSize(reportTitle, CONTENT_W);
    doc.text(titleLines, MARGIN, y);
    y += titleLines.length * 6.5 + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
    doc.text('Automatic Power Factor Correction (APFC) Bank Sizing', MARGIN, y);
    y += 8;
    doc.setTextColor(0);

    y = sectionTitle(doc, y, '1.0 Input Data', reportTitle);
    y = kvRow(doc, y, 'Active load P', fmt(input.kW, 1) + ' kW', reportTitle);
    y = kvRow(doc, y, 'PFR kick-in PF', fmtPf(input.pfKick), reportTitle);
    y = kvRow(doc, y, 'Target PF', fmtPf(input.pfTarget), reportTitle);
    y = kvRow(doc, y, 'Step scheme', r.schemeLabel || '', reportTitle);
    if (input.schemeId === 'custom') {
      y = kvRow(doc, y, 'Custom ratios', input.customRatios || '', reportTitle);
    }
    y = kvRow(doc, y, 'Base kVAr (x1)', fmt(input.baseKvar, 1) + ' kVAr', reportTitle);
    y = kvRow(doc, y, 'Smallest motor', fmt(input.motorSmallKw, 1) + ' kW @ PF ' + fmtPf(input.motorSmallPf), reportTitle);
    y = kvRow(doc, y, 'Largest motor', fmt(input.motorLargeKw, 1) + ' kW @ PF ' + fmtPf(input.motorLargePf), reportTitle);
    y += 2;

    y = sectionTitle(doc, y, '2.0 Bank Sizing Summary', reportTitle);
    y = kvRow(doc, y, 'Required kVAr', fmt(r.requiredKvar, 1) + ' kVAr', reportTitle);
    y = kvRow(doc, y, 'Designed kVAr', fmt(r.designedKvar, 1) + ' kVAr', reportTitle);
    if (Number.isFinite(r.marginKvar)) {
      y = kvRow(doc, y, 'Margin', fmt(r.marginKvar, 1) + ' kVAr', reportTitle);
    }
    y = kvRow(doc, y, 'Achievable PF (full bank)', fmtPf(r.pfAchieved), reportTitle);
    y = summaryBox(
      doc,
      y,
      reportTitle,
      'Qc = P x (tan phi1 - tan phi2). Motor kick-in cases are analysed as the motor alone (not added to plant load P). Step selection uses the smallest enabled combination that reaches target PF without leading.'
    );

    y = sectionTitle(doc, y, '3.0 Capacitor Bank Steps', reportTitle);
    y = drawStepsTable(doc, y, r.steps, reportTitle);
    y = kvRow(doc, y, 'Total selected', fmt(r.designedKvar, 1) + ' kVAr', reportTitle);
    y += 2;

    y = drawMotorSection(doc, y, '4.0 Smallest Motor Kick-In', r.motorSmall, input.pfKick, input.pfTarget, reportTitle);
    y = drawMotorSection(doc, y, '5.0 Largest Motor Kick-In', r.motorLarge, input.pfKick, input.pfTarget, reportTitle);

    y = sectionTitle(doc, y, '6.0 Notes', reportTitle);
    (r.lines || []).forEach(function (line) {
      y = formulaLine(doc, y, '- ' + line, reportTitle, 0);
    });
    y = formulaLine(
      doc,
      y,
      'Verify PFR C/kVAr setting, CT ratio, and manufacturer capacitor ratings on site before energising.',
      reportTitle,
      0
    );

    var totalPages = doc.internal.getNumberOfPages();
    for (var p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      drawPageChrome(doc, reportTitle, p);
    }
    if (typeof doc.putTotalPages === 'function') {
      doc.putTotalPages(TOTAL_PAGES_PLACEHOLDER);
    }

    var safeName = reportTitle
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'power-factor-correction';
    doc.save(safeName + '-' + Date.now() + '.pdf');
  }

  window.PFReportPdf = {
    generatePfReportPdf: generatePfReportPdf,
  };
})();
