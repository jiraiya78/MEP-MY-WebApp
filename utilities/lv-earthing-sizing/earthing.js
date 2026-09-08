/* eslint-disable no-undef */
function api() {
  return window.LVEarthing;
}

const HELP_CONTENT = {
  'gen-earth': {
    title: 'Genset earthing — design basis',
    html: `
      <h3>Short-circuit current at generator terminals</h3>
      <p>When the generator is running, a bolted 3-phase fault at its terminals produces a very high current limited mainly by the sub-transient reactance Xd″.</p>
      <p class="lve-formula">In = kVA × 1000 ÷ (√3 × V)</p>
      <p class="lve-formula">Isc = In ÷ (Xd″% ÷ 100)</p>
      <p>Typical diesel alternators have Xd″ ≈ 10–15% (default 7% here is optimistic — verify with manufacturer data sheet).</p>
      <ul>
        <li><strong>In</strong> — rated full-load current of the generator.</li>
        <li><strong>Isc</strong> — initial symmetrical 3-phase short-circuit current used to size the main earth bar / tape for a bolted fault at the genset output.</li>
      </ul>
      <h3>Earthing conductor sizing</h3>
      <p>The genset earth bar or Cu tape must withstand this fault current for the protection disconnection time without exceeding the allowable temperature rise.</p>
      <p class="lve-formula">S = I × √t ÷ k &nbsp;(mm²)</p>
      <ul>
        <li><strong>I</strong> — fault current (A) — use 3-phase bolted Isc from above.</li>
        <li><strong>t</strong> — time (s) the fault can flow before the breaker opens.</li>
        <li><strong>k</strong> — material constant from BS 7671 Table 54.6 (bare Cu tape in visible/restricted area: k = 228).</li>
      </ul>
      <h3>Copper tape selection</h3>
      <p>Standard earth tape is <strong>25 × 3 mm</strong> or <strong>25 × 6 mm</strong>. Multiple parallel runs (1, 2 or 3 sets) are added together — total area = width × thickness × number of sets.</p>
    `,
  },
  'gen-neutral': {
    title: 'Genset neutral earthing — design basis',
    html: `
      <h3>Why is neutral fault current different from Isc?</h3>
      <p>The <strong>3-phase bolted fault current (Isc)</strong> applies when all three phases are shorted together — this is used for sizing the main genset earth bar.</p>
      <p>A <strong>neutral earthing conductor</strong> carries current during a <em>line-to-earth</em> fault (one phase faulted to earth via the neutral path). This is a different fault type:</p>
      <ul>
        <li>On a <strong>solidly grounded</strong> neutral system, line-to-earth fault current ≈ <strong>Isc ÷ √3</strong> (about 58% of the 3-phase bolted value).</li>
        <li>With a <strong>neutral earthing resistor (NER)</strong>, current is deliberately limited — use the NER study value instead.</li>
        <li>On an <strong>isolated neutral</strong>, earth fault current is very small (capacitive) — separate study required.</li>
      </ul>
      <p class="lve-formula">Ineutral ≈ Isc ÷ √3 &nbsp;(solidly grounded, line-to-earth fault)</p>
      <p>This app defaults neutral fault current to <strong>Isc ÷ √3</strong>. Override the field if your protection study gives a different value.</p>
      <h3>Neutral cable sizing</h3>
      <p>The neutral earth cable is sized with the same adiabatic equation but using the line-to-earth fault current and k from BS 7671 Table 54.2 (insulated cable).</p>
      <p class="lve-formula">S = I × √t ÷ k &nbsp;(mm²)</p>
      <p>Verify the neutral connection arrangement (4-pole ATS, solid link, NER, etc.) with your single-line diagram before finalising.</p>
    `,
  },
};

function buildMaterialOptions(selectedId, filter) {
  const materials = api().EARTHING_MATERIALS.filter((m) => {
    if (filter === 'bare') return m.table === '54.6';
    if (filter === 'cable') return m.table === '54.2';
    return true;
  });

  const groups = filter === 'bare'
    ? [{ label: 'Table 54.6 — Bare conductors', items: materials }]
    : filter === 'cable'
      ? [{ label: 'Table 54.2 — Insulated conductors', items: materials }]
      : [
          { label: 'Table 54.6 — Bare conductors', items: materials.filter((m) => m.table === '54.6') },
          { label: 'Table 54.2 — Insulated conductors', items: materials.filter((m) => m.table === '54.2') },
        ];

  return groups
    .filter((g) => g.items.length)
    .map((g) => {
      const opts = g.items.map(
        (m) => `<option value="${m.id}" ${m.id === selectedId ? 'selected' : ''}>${m.label}</option>`,
      ).join('');
      return `<optgroup label="${g.label}">${opts}</optgroup>`;
    })
    .join('');
}

function buildTapeOptions(selectedValue) {
  const { CU_TAPE_SIZES, TAPE_SET_COUNTS, formatTapeSelection } = api();
  const opts = ['<option value="">— Select tape —</option>'];
  CU_TAPE_SIZES.forEach((tape) => {
    TAPE_SET_COUNTS.forEach((sets) => {
      const value = `${tape.id}:${sets}`;
      const label = formatTapeSelection(tape, sets);
      opts.push(`<option value="${value}" ${value === selectedValue ? 'selected' : ''}>${label}</option>`);
    });
  });
  return opts.join('');
}

function formatKDisplay(material, crossSectionMm2) {
  const { getEffectiveK } = api();
  if (!material) return '—';
  if (material.kAbove300) {
    if (crossSectionMm2 > api().CABLE_K_THRESHOLD_MM2) {
      return `${getEffectiveK(material, crossSectionMm2)} (>300 mm²)`;
    }
    return `${material.k} (≤300 mm²) / ${material.kAbove300} (>300 mm²)`;
  }
  return String(getEffectiveK(material, crossSectionMm2 || 0));
}

function buildBusbarOptions(selectedLabel) {
  const opts = ['<option value="">— Select busbar —</option>'];
  api().BUSBAR_SIZES.forEach((s) => {
    const area = api().busbarArea(s);
    opts.push(
      `<option value="${s.label}" ${s.label === selectedLabel ? 'selected' : ''}>${s.label} (${area} mm²)</option>`,
    );
  });
  return opts.join('');
}

function buildCableOptions(selected) {
  const opts = ['<option value="">— Select cable —</option>'];
  api().CABLE_SIZES_MM2.forEach((s) => {
    opts.push(`<option value="${s}" ${String(s) === String(selected) ? 'selected' : ''}>${s} mm²</option>`);
  });
  return opts.join('');
}

function calcMinMm2(faultA, timeS, material) {
  const { minCrossSectionMm2, getEffectiveK, CABLE_K_THRESHOLD_MM2 } = api();
  let k = getEffectiveK(material, 0);
  let minMm2 = minCrossSectionMm2(faultA, timeS, k);
  if (material.kAbove300 && minMm2 > CABLE_K_THRESHOLD_MM2) {
    k = material.kAbove300;
    minMm2 = minCrossSectionMm2(faultA, timeS, k);
  }
  return { minMm2, kUsed: k };
}

function toggleConductorPanels(prefix, material) {
  const isTape = material?.kind === 'tape';
  const busbarPanel = document.getElementById(`${prefix}-select-busbar`);
  const tapePanel = document.getElementById(`${prefix}-select-tape`);
  if (busbarPanel) busbarPanel.hidden = isTape;
  if (tapePanel) tapePanel.hidden = !isTape;
  return isTape ? 'tape' : 'busbar';
}

function renderSizingBlock({
  prefix,
  faultKaValue,
  timeId,
  materialId,
  conductorKind,
}) {
  const {
    getMaterial,
    getEffectiveK,
    busbarArea,
    withstandTimeS,
    suggestBusbar,
    suggestTape,
    suggestCable,
    formatMm2,
    formatTapeSelection,
    parseTapeSelection,
    BUSBAR_SIZES,
  } = api();

  const material = getMaterial(document.getElementById(materialId)?.value);
  const mode = conductorKind || toggleConductorPanels(prefix, material);
  const faultA = (parseFloat(faultKaValue) || 0) * 1000;
  const timeS = parseFloat(document.getElementById(timeId)?.value) || 0;

  const { minMm2 } = calcMinMm2(faultA, timeS, material);

  let suggestion;
  let suggestionText = '— (exceeds standard table)';
  if (mode === 'cable') {
    const s = suggestCable(minMm2);
    suggestion = s;
    if (s) suggestionText = `${s} mm²`;
  } else if (mode === 'tape') {
    const s = suggestTape(minMm2);
    suggestion = s;
    if (s) suggestionText = formatTapeSelection(s.tape, s.sets);
  } else {
    const s = suggestBusbar(minMm2);
    suggestion = s;
    if (s) suggestionText = `${s.label} (${busbarArea(s)} mm²)`;
  }

  let selectedArea = 0;
  let selectedLabel = '—';

  if (mode === 'cable') {
    const val = document.getElementById(`${prefix}-cable`)?.value || '';
    selectedArea = parseFloat(val) || 0;
    selectedLabel = val ? `${val} mm²` : '—';
  } else if (mode === 'tape') {
    const parsed = parseTapeSelection(document.getElementById(`${prefix}-tape`)?.value);
    if (parsed) {
      selectedArea = parsed.totalArea;
      selectedLabel = formatTapeSelection(parsed.tape, parsed.sets);
    }
  } else {
    const val = document.getElementById(`${prefix}-busbar`)?.value || '';
    const bar = BUSBAR_SIZES.find((s) => s.label === val);
    if (bar) {
      selectedArea = busbarArea(bar);
      selectedLabel = bar.label;
    }
  }

  const kSelected = getEffectiveK(material, selectedArea);
  const tWithstand = selectedArea ? withstandTimeS(faultA, selectedArea, kSelected) : 0;
  const pass = selectedArea > 0 && selectedArea >= minMm2;

  const minEl = document.getElementById(`${prefix}-min`);
  const kEl = document.getElementById(`${prefix}-k`);
  const twEl = document.getElementById(`${prefix}-t-withstand`);
  const suggestEl = document.getElementById(`${prefix}-suggest`);
  const checkEl = document.getElementById(`${prefix}-check`);

  const conductorWord = mode === 'cable' ? 'cable' : mode === 'tape' ? 'tape' : 'busbar';

  if (minEl) minEl.textContent = formatMm2(minMm2);
  if (kEl) kEl.textContent = formatKDisplay(material, selectedArea);
  if (twEl) twEl.textContent = selectedArea ? `${tWithstand.toFixed(3)} s` : '—';
  if (suggestEl) suggestEl.textContent = suggestionText;
  if (checkEl) {
    if (!selectedArea) {
      checkEl.className = 'lve-check';
      checkEl.textContent = `Select a ${conductorWord} size to verify against minimum ${formatMm2(minMm2)}.`;
    } else if (pass) {
      checkEl.className = 'lve-check lve-check--pass';
      checkEl.innerHTML = `<strong>✓ PASS</strong> — ${selectedLabel} ≥ required ${formatMm2(minMm2)}. k = ${kSelected}. Thermal withstand ${tWithstand.toFixed(3)} s ≥ ${timeS} s.`;
    } else {
      checkEl.className = 'lve-check lve-check--fail';
      checkEl.innerHTML = `<strong>✗ FAIL</strong> — ${selectedLabel} &lt; required ${formatMm2(minMm2)}. Increase size, add tape sets, or reduce fault level / time.`;
    }
  }

  return { minMm2, k: kSelected, pass, suggestion };
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  modal.hidden = true;
  modal.setAttribute('aria-hidden', 'true');
  if (document.querySelector('.lve-modal:not([hidden])')) return;
  document.body.style.overflow = '';
}

function renderKReferenceModal() {
  const { K_REFERENCE_TABLES } = api();
  const body = document.getElementById('k-modal-body');

  const renderTable = (key) => {
    const t = K_REFERENCE_TABLES[key];
    const head = t.headers.map((h) => `<th>${h}</th>`).join('');
    const rows = t.rows.map(
      (r) => `<tr><td>${r.material}</td>${r.cols.map((c) => `<td>${c}</td>`).join('')}</tr>`,
    ).join('');
    const note = t.note ? `<p class="lve-k-table__note">${t.note}</p>` : '';
    return `
      <div class="lve-k-table-wrap">
        <div class="lve-k-table__title">${t.title}</div>
        ${note}
        <table class="lve-k-table">
          <thead><tr>${head}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  };

  body.innerHTML = renderTable('insulated') + renderTable('bare');
}

function openHelpModal(key) {
  const content = HELP_CONTENT[key];
  if (!content) return;
  document.getElementById('help-modal-title').textContent = content.title;
  document.getElementById('help-modal-body').innerHTML = content.html;
  openModal('help-modal');
}

function bindModals() {
  document.querySelectorAll('.btn-k-ref').forEach((btn) => {
    btn.addEventListener('click', () => openModal('k-modal'));
  });
  document.getElementById('k-modal-close').addEventListener('click', () => closeModal('k-modal'));
  document.getElementById('k-modal-backdrop').addEventListener('click', () => closeModal('k-modal'));

  document.getElementById('btn-help-gen-earth').addEventListener('click', () => openHelpModal('gen-earth'));
  document.getElementById('btn-help-gen-neutral').addEventListener('click', () => openHelpModal('gen-neutral'));
  document.getElementById('help-modal-close').addEventListener('click', () => closeModal('help-modal'));
  document.getElementById('help-modal-backdrop').addEventListener('click', () => closeModal('help-modal'));

  document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('help-modal').hidden) closeModal('help-modal');
    if (!document.getElementById('k-modal').hidden) closeModal('k-modal');
  });
}

function val(id) {
  return document.getElementById(id)?.value ?? '';
}

function text(id) {
  return document.getElementById(id)?.textContent?.trim() ?? '—';
}

function selectLabel(id) {
  const el = document.getElementById(id);
  if (!el || el.selectedIndex < 0) return '—';
  return el.options[el.selectedIndex].text;
}

function getSelectedConductor(prefix, material) {
  const isTape = material?.kind === 'tape';
  if (isTape) {
    const parsed = api().parseTapeSelection(val(`${prefix}-tape`));
    return parsed ? api().formatTapeSelection(parsed.tape, parsed.sets) : '—';
  }
  if (material?.kind === 'cable' || prefix === 'gen-neutral') {
    const c = val(`${prefix}-cable`);
    return c ? `${c} mm²` : '—';
  }
  return val(`${prefix}-busbar`) || '—';
}

function sanitizePdfText(s) {
  if (s == null) return '';
  return String(s)
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/÷/g, '/')
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/√/g, 'sqrt')
    .replace(/″/g, '"')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/·/g, ' / ')
    .replace(/✓\s*/g, '')
    .replace(/✗\s*/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const PDF_MARGIN = 14;
const PDF_CONTENT_W = 182;
const PDF_LABEL_W = 46;

function pdfEnsureSpace(doc, y, needed = 12) {
  if (y + needed > 285) {
    doc.addPage();
    return 14;
  }
  return y;
}

function pdfSection(doc, y, title, isFirst = false) {
  if (!isFirst) y += 8;
  y = pdfEnsureSpace(doc, y, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.text(sanitizePdfText(title).toUpperCase(), PDF_MARGIN, y);
  y += 2;
  doc.setDrawColor(190, 190, 190);
  doc.setLineWidth(0.25);
  doc.line(PDF_MARGIN, y, PDF_MARGIN + PDF_CONTENT_W, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  return y + 5;
}

function pdfLine(doc, y, label, value) {
  y = pdfEnsureSpace(doc, y, 8);
  const safeLabel = sanitizePdfText(label);
  const safeValue = sanitizePdfText(value);
  const valueX = PDF_MARGIN + PDF_LABEL_W;
  const maxValueW = PDF_CONTENT_W - PDF_LABEL_W;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`${safeLabel}:`, PDF_MARGIN, y);
  doc.setFont('helvetica', 'normal');

  const lines = doc.splitTextToSize(safeValue || '-', maxValueW);
  if (lines.length === 1) {
    doc.text(lines[0], valueX, y);
    return y + 5.5;
  }

  let cy = y;
  lines.forEach((line, i) => {
    cy = pdfEnsureSpace(doc, cy, 5);
    doc.text(line, i === 0 ? valueX : PDF_MARGIN + 4, cy);
    cy += 4.5;
  });
  return cy + 1;
}

function pdfCheckResult(doc, y, checkId) {
  const el = document.getElementById(checkId);
  if (!el) return y;

  const msg = sanitizePdfText(el.textContent);
  if (!msg) return y;

  y = pdfEnsureSpace(doc, y, 12);
  doc.setFontSize(8.5);
  const lines = doc.splitTextToSize(msg, PDF_CONTENT_W - 10);
  const boxH = lines.length * 4.5 + 5;

  y = pdfEnsureSpace(doc, y, boxH);

  const isPass = el.classList.contains('lve-check--pass');
  const isFail = el.classList.contains('lve-check--fail');
  if (isPass) doc.setFillColor(232, 248, 236);
  else if (isFail) doc.setFillColor(255, 236, 236);
  else doc.setFillColor(244, 244, 244);

  doc.roundedRect(PDF_MARGIN, y - 3.5, PDF_CONTENT_W, boxH, 1.5, 1.5, 'F');

  doc.setFont('helvetica', isPass || isFail ? 'bold' : 'normal');
  doc.setTextColor(isPass ? 20 : isFail ? 120 : 0, isPass ? 100 : isFail ? 20 : 0, isPass ? 40 : isFail ? 20 : 0);

  let cy = y + 1;
  lines.forEach((line) => {
    cy = pdfEnsureSpace(doc, cy, 5);
    doc.text(line, PDF_MARGIN + 4, cy);
    cy += 4.5;
  });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  return cy + 4;
}

function pdfText(id) {
  return sanitizePdfText(text(id));
}

function selectLabelPdf(id) {
  return sanitizePdfText(selectLabel(id));
}

function getJsPDF() {
  return window.jspdf?.jsPDF ?? window.jsPDF ?? null;
}

function exportPdf() {
  try {
    const JsPDF = getJsPDF();
    if (!JsPDF) {
      alert('PDF library failed to load. Please refresh the page.');
      return;
    }

    const { getMaterial } = api();
    const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const date = new Date().toLocaleString();
    let y = 14;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('LV Earthing Sizing Report', PDF_MARGIN, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100);
    doc.text(sanitizePdfText(`Generated ${date} | BS 7671 adiabatic study | A4`), PDF_MARGIN, y);
    y += 10;
    doc.setTextColor(0);

    let firstSection = true;
    const section = (title) => {
      y = pdfSection(doc, y, title, firstSection);
      firstSection = false;
    };

    section('TNB Transformer - Short Circuit');
    y = pdfLine(doc, y, 'Transformer', `${val('tnb-kva')} kVA @ ${val('tnb-voltage')} V, Z = ${val('tnb-z')} %`);
    y = pdfLine(doc, y, 'Rated current In', pdfText('tnb-in'));
    y = pdfLine(doc, y, 'Short-circuit Isc', pdfText('tnb-isc'));

    const msbMat = getMaterial(val('msb-material'));
    section('MSB Earthing');
    y = pdfLine(doc, y, 'Fault current', `${val('msb-fault-ka')} kA`);
    y = pdfLine(doc, y, 'Withstand time', `${val('msb-time')} s`);
    y = pdfLine(doc, y, 'Material', selectLabelPdf('msb-material'));
    y = pdfLine(doc, y, 'k constant', pdfText('msb-k'));
    y = pdfLine(doc, y, 'Min cross-section', pdfText('msb-min'));
    y = pdfLine(doc, y, 'Suggested', pdfText('msb-suggest'));
    y = pdfLine(doc, y, 'Selected conductor', sanitizePdfText(getSelectedConductor('msb', msbMat)));
    y = pdfCheckResult(doc, y, 'msb-check');

    section('Genset - Short Circuit');
    y = pdfLine(doc, y, 'Generator', `${val('gen-kva')} kVA @ ${val('gen-voltage')} V, PF ${val('gen-pf')}, Xd" ${val('gen-xd')} %`);
    y = pdfLine(doc, y, 'Rated current In', pdfText('gen-in'));
    y = pdfLine(doc, y, 'Active power', pdfText('gen-kw'));
    y = pdfLine(doc, y, 'Short-circuit Isc', pdfText('gen-isc'));

    const genEarthMat = getMaterial(val('gen-earth-material'));
    section('Genset Earthing');
    y = pdfLine(doc, y, 'Fault current', `${val('gen-fault-ka')} kA`);
    y = pdfLine(doc, y, 'Withstand time', `${val('gen-earth-time')} s`);
    y = pdfLine(doc, y, 'Material', selectLabelPdf('gen-earth-material'));
    y = pdfLine(doc, y, 'k constant', pdfText('gen-earth-k'));
    y = pdfLine(doc, y, 'Min cross-section', pdfText('gen-earth-min'));
    y = pdfLine(doc, y, 'Suggested', pdfText('gen-earth-suggest'));
    y = pdfLine(doc, y, 'Selected conductor', sanitizePdfText(getSelectedConductor('gen-earth', genEarthMat)));
    y = pdfCheckResult(doc, y, 'gen-earth-check');

    const genNeutralMat = getMaterial(val('gen-neutral-material'));
    section('Genset Neutral Earthing');
    y = pdfLine(doc, y, 'Neutral fault current', `${val('gen-neutral-fault-ka')} kA`);
    y = pdfLine(doc, y, 'Withstand time', `${val('gen-neutral-time')} s`);
    y = pdfLine(doc, y, 'Material', selectLabelPdf('gen-neutral-material'));
    y = pdfLine(doc, y, 'k constant', pdfText('gen-neutral-k'));
    y = pdfLine(doc, y, 'Min cable', pdfText('gen-neutral-min'));
    y = pdfLine(doc, y, 'Suggested', pdfText('gen-neutral-suggest'));
    y = pdfLine(doc, y, 'Selected cable', sanitizePdfText(getSelectedConductor('gen-neutral', genNeutralMat)));
    y = pdfCheckResult(doc, y, 'gen-neutral-check');

    y = pdfEnsureSpace(doc, y + 4, 8);
    doc.setFontSize(7.5);
    doc.setTextColor(120);
    doc.text(
      sanitizePdfText('Formula: S = I x sqrt(t) / k (mm2). Verify with utility / manufacturer data before final design.'),
      PDF_MARGIN,
      y,
    );

    doc.save(`lv-earthing-sizing-${Date.now()}.pdf`);
  } catch (err) {
    console.error(err);
    alert(`PDF export failed: ${err.message}`);
  }
}

function updateTnbSection() {
  const { transformerFaultCurrentA, formatKa } = api();
  const kva = parseFloat(document.getElementById('tnb-kva').value) || 0;
  const voltage = parseFloat(document.getElementById('tnb-voltage').value) || 415;
  const zPct = parseFloat(document.getElementById('tnb-z').value) || 0;

  const iscA = transformerFaultCurrentA(kva, voltage, zPct);
  const inA = kva ? (kva * 1000) / (Math.sqrt(3) * voltage) : 0;

  document.getElementById('tnb-in').textContent = inA ? `${inA.toFixed(0)} A` : '—';
  document.getElementById('tnb-isc').textContent = formatKa(iscA);

  const msbKaInput = document.getElementById('msb-fault-ka');
  if (msbKaInput && !msbKaInput.dataset.userEdited) {
    msbKaInput.value = iscA ? (iscA / 1000).toFixed(2) : '';
  }

  updateMsbSection();
}

function updateMsbSection() {
  renderSizingBlock({
    prefix: 'msb',
    faultKaValue: document.getElementById('msb-fault-ka').value,
    timeId: 'msb-time',
    materialId: 'msb-material',
  });
}

function updateGensetSection() {
  const { generatorFaultCurrentA, formatKa, SQRT3 } = api();
  const kva = parseFloat(document.getElementById('gen-kva').value) || 0;
  const voltage = parseFloat(document.getElementById('gen-voltage').value) || 400;
  const pf = parseFloat(document.getElementById('gen-pf').value) || 0.8;
  const xd = parseFloat(document.getElementById('gen-xd').value) || 7;

  const inA = kva ? (kva * 1000) / (Math.sqrt(3) * voltage) : 0;
  const kw = kva * pf;
  const iscA = generatorFaultCurrentA(kva, voltage, xd);

  document.getElementById('gen-in').textContent = inA ? `${inA.toFixed(0)} A` : '—';
  document.getElementById('gen-kw').textContent = kw ? `${kw.toFixed(1)} kW` : '—';
  document.getElementById('gen-isc').textContent = formatKa(iscA);

  const genKaInput = document.getElementById('gen-fault-ka');
  if (genKaInput && !genKaInput.dataset.userEdited) {
    genKaInput.value = iscA ? (iscA / 1000).toFixed(2) : '';
  }

  const neutralKaEl = document.getElementById('gen-neutral-fault-ka');
  if (neutralKaEl && !neutralKaEl.dataset.userEdited) {
    neutralKaEl.value = iscA ? (iscA / 1000 / SQRT3).toFixed(2) : '';
  }

  updateGensetEarthSection();
  updateGensetNeutralSection();
}

function updateGensetEarthSection() {
  renderSizingBlock({
    prefix: 'gen-earth',
    faultKaValue: document.getElementById('gen-fault-ka').value,
    timeId: 'gen-earth-time',
    materialId: 'gen-earth-material',
  });
}

function updateGensetNeutralSection() {
  renderSizingBlock({
    prefix: 'gen-neutral',
    faultKaValue: document.getElementById('gen-neutral-fault-ka').value,
    timeId: 'gen-neutral-time',
    materialId: 'gen-neutral-material',
    conductorKind: 'cable',
  });
}

function bindEvents() {
  document.querySelectorAll('#tnb-kva, #tnb-voltage, #tnb-z').forEach((el) => {
    el.addEventListener('input', updateTnbSection);
  });

  const msbKa = document.getElementById('msb-fault-ka');
  msbKa.addEventListener('input', () => {
    msbKa.dataset.userEdited = '1';
    updateMsbSection();
  });
  document.getElementById('msb-reset-isc').addEventListener('click', () => {
    delete msbKa.dataset.userEdited;
    updateTnbSection();
  });

  ['msb-time', 'msb-material', 'msb-busbar', 'msb-tape'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateMsbSection);
    el.addEventListener('change', updateMsbSection);
  });

  document.querySelectorAll('#gen-kva, #gen-voltage, #gen-pf, #gen-xd').forEach((el) => {
    el.addEventListener('input', updateGensetSection);
  });

  const genKa = document.getElementById('gen-fault-ka');
  genKa.addEventListener('input', () => {
    genKa.dataset.userEdited = '1';
    updateGensetEarthSection();
  });
  document.getElementById('gen-reset-isc').addEventListener('click', () => {
    delete genKa.dataset.userEdited;
    updateGensetSection();
  });

  ['gen-earth-time', 'gen-earth-material', 'gen-earth-busbar', 'gen-earth-tape'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateGensetEarthSection);
    el.addEventListener('change', updateGensetEarthSection);
  });

  const genNeutralKa = document.getElementById('gen-neutral-fault-ka');
  genNeutralKa.addEventListener('input', () => {
    genNeutralKa.dataset.userEdited = '1';
    updateGensetNeutralSection();
  });
  document.getElementById('gen-reset-neutral-isc').addEventListener('click', () => {
    delete genNeutralKa.dataset.userEdited;
    updateGensetSection();
  });

  ['gen-neutral-time', 'gen-neutral-material', 'gen-neutral-cable'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateGensetNeutralSection);
    el.addEventListener('change', updateGensetNeutralSection);
  });
}

function init() {
  try {
    if (!window.LVEarthing) {
      throw new Error('constants.js failed to load');
    }

    document.getElementById('msb-material').innerHTML = buildMaterialOptions('cu-tape-restricted', 'bare');
    document.getElementById('gen-earth-material').innerHTML = buildMaterialOptions('cu-tape-restricted', 'bare');
    document.getElementById('gen-neutral-material').innerHTML = buildMaterialOptions('cu-xlpe-90', 'cable');

    document.getElementById('msb-busbar').innerHTML = buildBusbarOptions('');
    document.getElementById('gen-earth-busbar').innerHTML = buildBusbarOptions('');
    document.getElementById('msb-tape').innerHTML = buildTapeOptions('');
    document.getElementById('gen-earth-tape').innerHTML = buildTapeOptions('');
    document.getElementById('gen-neutral-cable').innerHTML = buildCableOptions('');

    renderKReferenceModal();
    bindModals();
    bindEvents();
    updateTnbSection();
    updateGensetSection();
  } catch (err) {
    console.error(err);
    const banner = document.createElement('div');
    banner.className = 'lve-check lve-check--fail';
    banner.style.marginBottom = '1rem';
    banner.textContent = `Error loading app: ${err.message}`;
    document.querySelector('.lve-page')?.prepend(banner);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
