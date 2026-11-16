(function () {
  'use strict';

  var HELPER = 'http://127.0.0.1:8765';
  var KEY_STORE = 'cad-jpeg-dxf-deepseek-key';
  var TESS_STORE = 'cad-jpeg-dxf-tesseract-cmd';
  var MAX_BYTES = 18 * 1024 * 1024;
  var VISION_MAX_SIDE = 1280;

  var state = {
    file: null,
    dataUrl: null,
    result: null,
  };

  var el = {};

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(text, meta) {
    el.statusText.textContent = text;
    el.statusMeta.textContent = meta || '';
  }

  function setHelperStatus(ok, text) {
    el.helperStatus.textContent = text;
    el.helperStatus.classList.toggle('is-ok', !!ok);
    el.helperStatus.classList.toggle('is-bad', ok === false);
  }

  async function checkHelper() {
    try {
      var res = await fetch(HELPER + '/health', { method: 'GET' });
      var data = await res.json();
      if (res.ok && data.ok) {
        var ver = data.version ? ' v' + data.version : '';
        var pipe = data.pipeline ? ' · ' + data.pipeline : '';
        setHelperStatus(true, 'Helper online' + ver + pipe);
        return true;
      }
      setHelperStatus(false, 'Helper responded oddly');
      return false;
    } catch (e) {
      setHelperStatus(false, 'Helper offline — run start-cad-trace.bat');
      return false;
    }
  }

  function entityCount(result) {
    if (!result) return 0;
    if (result.entities && result.entities.length) return result.entities.length;
    return (result.lines && result.lines.length) || 0;
  }

  function enableConvert() {
    el.btnConvert.disabled = !state.dataUrl;
    el.btnDxf.disabled = entityCount(state.result) === 0;
  }

  function strokeAttrs(elNode, w, h, opacity, color) {
    elNode.setAttribute('fill', 'none');
    elNode.setAttribute('stroke', color || '#50fa7b');
    elNode.setAttribute('stroke-width', String(Math.max(1, Math.min(w, h) / 900)));
    elNode.setAttribute('stroke-opacity', String(opacity));
  }

  function entityColor(ent) {
    if (ent.layer === 'DIM' || ent.role === 'dim' || ent.role === 'arrow' || ent.type === 'TEXT') {
      return '#ff6b6b';
    }
    return '#50fa7b';
  }

  function appendEntitySvg(frag, ent, w, h, opacity) {
    var ns = 'http://www.w3.org/2000/svg';
    var color = entityColor(ent);
    if (ent.type === 'CIRCLE') {
      var c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', ent.cx);
      c.setAttribute('cy', ent.cy);
      c.setAttribute('r', ent.r);
      strokeAttrs(c, w, h, opacity, color);
      frag.appendChild(c);
      return;
    }
    if (ent.type === 'ARC') {
      var path = document.createElementNS(ns, 'path');
      path.setAttribute('d', svgArcPath(ent));
      strokeAttrs(path, w, h, opacity, color);
      frag.appendChild(path);
      return;
    }
    if (ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') {
      var pts = ent.points || [];
      if (pts.length < 2) return;
      var poly = document.createElementNS(ns, ent.closed ? 'polygon' : 'polyline');
      poly.setAttribute(
        'points',
        pts
          .map(function (p) {
            return p[0] + ',' + p[1];
          })
          .join(' ')
      );
      strokeAttrs(poly, w, h, opacity, color);
      frag.appendChild(poly);
      return;
    }
    if (ent.type === 'TEXT') {
      var tnode = document.createElementNS(ns, 'text');
      tnode.setAttribute('x', ent.x);
      tnode.setAttribute('y', ent.y);
      tnode.setAttribute('fill', color);
      tnode.setAttribute('fill-opacity', String(opacity));
      tnode.setAttribute('font-size', String(ent.height || 12));
      tnode.setAttribute('font-family', 'Consolas, monospace');
      tnode.textContent = ent.text || '';
      frag.appendChild(tnode);
      return;
    }
    if (ent.type === 'DIMENSION') {
      var p1 = ent.p1 || [0, 0];
      var p2 = ent.p2 || [0, 0];
      var dline = document.createElementNS(ns, 'line');
      dline.setAttribute('x1', p1[0]);
      dline.setAttribute('y1', p1[1]);
      dline.setAttribute('x2', p2[0]);
      dline.setAttribute('y2', p2[1]);
      strokeAttrs(dline, w, h, opacity, color);
      dline.setAttribute('stroke-width', String(Math.max(1.5, Math.min(w, h) / 600)));
      frag.appendChild(dline);
      if (ent.text) {
        var dtxt = document.createElementNS(ns, 'text');
        dtxt.setAttribute('x', (Number(p1[0]) + Number(p2[0])) / 2);
        dtxt.setAttribute('y', (Number(p1[1]) + Number(p2[1])) / 2 - 4);
        dtxt.setAttribute('fill', color);
        dtxt.setAttribute('fill-opacity', String(opacity));
        dtxt.setAttribute('font-size', '14');
        dtxt.setAttribute('text-anchor', 'middle');
        dtxt.setAttribute('font-family', 'Consolas, monospace');
        dtxt.textContent = ent.text;
        frag.appendChild(dtxt);
      }
      return;
    }
    // LINE (default)
    var line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', ent.x1);
    line.setAttribute('y1', ent.y1);
    line.setAttribute('x2', ent.x2);
    line.setAttribute('y2', ent.y2);
    strokeAttrs(line, w, h, opacity, color);
    frag.appendChild(line);
  }

  /** SVG path for image-space arc (angles from +X, Y-down / atan2). */
  function svgArcPath(a) {
    var r = a.r;
    var start = (Number(a.start_deg) * Math.PI) / 180;
    var end = (Number(a.end_deg) * Math.PI) / 180;
    var x0 = a.cx + r * Math.cos(start);
    var y0 = a.cy + r * Math.sin(start);
    var x1 = a.cx + r * Math.cos(end);
    var y1 = a.cy + r * Math.sin(end);
    var sweep = (end - start + 360) % 360;
    var large = sweep > 180 ? 1 : 0;
    // Image Y-down: atan2 increases clockwise visually → SVG sweep-flag 1
    return (
      'M ' +
      x0 +
      ' ' +
      y0 +
      ' A ' +
      r +
      ' ' +
      r +
      ' 0 ' +
      large +
      ' 1 ' +
      x1 +
      ' ' +
      y1
    );
  }

  function clearAll() {
    state.file = null;
    state.dataUrl = null;
    state.result = null;
    el.sourcePreview.hidden = true;
    el.sourcePreview.removeAttribute('src');
    el.pasteZone.classList.remove('paste-zone--has-image');
    el.stageImage.hidden = true;
    el.stageImage.removeAttribute('src');
    el.stageSvg.innerHTML = '';
    el.stageEmpty.hidden = false;
    enableConvert();
    setStatus('Paste a drawing, start the helper, then Convert.');
  }

  function loadBlob(blob) {
    if (!blob || !String(blob.type || '').startsWith('image/')) {
      setStatus('Clipboard / file is not an image.');
      return;
    }
    if (blob.size > MAX_BYTES) {
      setStatus('Image too large (max ~18 MB). Compress or crop first.');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      state.dataUrl = reader.result;
      state.file = blob;
      state.result = null;
      el.sourcePreview.src = state.dataUrl;
      el.sourcePreview.hidden = false;
      el.pasteZone.classList.add('paste-zone--has-image');
      el.stageImage.src = state.dataUrl;
      el.stageSvg.innerHTML = '';
      el.stageEmpty.hidden = false;
      enableConvert();
      setStatus('Image loaded — click Convert.');
      updateUnderlayVisibility();
    };
    reader.readAsDataURL(blob);
  }

  async function pasteImage() {
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        var items = await navigator.clipboard.read();
        for (var i = 0; i < items.length; i++) {
          var types = items[i].types || [];
          for (var t = 0; t < types.length; t++) {
            if (types[t].startsWith('image/')) {
              loadBlob(await items[i].getType(types[t]));
              return;
            }
          }
        }
      }
      setStatus('No image on clipboard — focus the zone and press Ctrl+V, or Open File.');
    } catch (e) {
      setStatus('Paste blocked — use Ctrl+V on the drop zone, or Open File. (' + e.message + ')');
    }
  }

  function downscaleDataUrl(dataUrl, maxSide) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth;
        var h = img.naturalHeight;
        var m = Math.max(w, h);
        var scale = m > maxSide ? maxSide / m : 1;
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = function () {
        reject(new Error('Could not decode image for DeepSeek'));
      };
      img.src = dataUrl;
    });
  }

  function updateUnderlayVisibility() {
    var show = el.optShowImage.checked && !!state.dataUrl;
    el.stageImage.hidden = !show;
  }

  function renderPreview(result) {
    state.result = result;
    var w = result.width;
    var h = result.height;
    var entities =
      result.entities && result.entities.length
        ? result.entities
        : (result.lines || []).map(function (ln) {
            return {
              type: 'LINE',
              x1: ln.x1,
              y1: ln.y1,
              x2: ln.x2,
              y2: ln.y2,
            };
          });

    el.stageEmpty.hidden = entities.length > 0;
    el.stageSvg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    el.stageSvg.setAttribute('width', w);
    el.stageSvg.setAttribute('height', h);

    if (state.dataUrl) {
      el.stageImage.hidden = !el.optShowImage.checked;
    }

    var opacity = (Number(el.optOpacity.value) || 85) / 100;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < entities.length; i++) {
      appendEntitySvg(frag, entities[i], w, h, opacity);
    }
    el.stageSvg.innerHTML = '';
    el.stageSvg.appendChild(frag);
    enableConvert();
  }

  async function convert() {
    if (!state.dataUrl) return;

    el.btnConvert.disabled = true;
    var warnings = [];
    var ignoreBoxes = [];

    var online = await checkHelper();
    if (!online) {
      setStatus('Helper is offline. Run tools\\cad-trace\\start-cad-trace.bat first.');
      enableConvert();
      return;
    }

    var useDs = el.optDeepseek.checked;
    var apiKey = (el.optApiKey.value || '').trim();
    if (useDs) {
      if (!apiKey) {
        warnings.push('DeepSeek skipped (no API key) — CV only');
      } else {
        setStatus('DeepSeek: detecting watermark regions…');
        try {
          var small = await downscaleDataUrl(state.dataUrl, VISION_MAX_SIDE);
          var ds = await window.CadDeepSeek.detectIgnoreBoxes(small, apiKey);
          ignoreBoxes = ds.ignore_boxes || [];
          if (ds.warning) warnings.push(ds.warning);
          setStatus(
            'DeepSeek done — ' + ignoreBoxes.length + ' ignore region(s). Tracing lines…'
          );
        } catch (e) {
          warnings.push('DeepSeek failed: ' + e.message + ' — CV only');
          setStatus('DeepSeek failed — continuing with CV only…');
        }
      }
    } else {
      setStatus('Tracing (Potrace / CV)…');
    }

    try {
      var mode = (el.optMode && el.optMode.value) || 'outline';
      var simplifyPx = (Number(el.optSimplify.value) || 12) / 10;
      var detectDims = !!(el.optDetectDims && el.optDetectDims.checked);
      var payload = {
        image_base64: state.dataUrl,
        ignore_boxes: ignoreBoxes,
        params: {
          mode: mode,
          threshold: Number(el.optThreshold.value),
          min_line_length: Number(el.optMinlen.value),
          simplify: simplifyPx,
          min_area: Number(el.optMinarea.value),
          erase_text: !!(el.optEraseText && el.optEraseText.checked),
          keep_text: !!(el.optKeepText && el.optKeepText.checked),
          ocr: !!(el.optKeepText && el.optKeepText.checked),
          detect_dims: detectDims || mode === 'hybrid',
          promote_circles: mode === 'hybrid',
          deskew: !!el.optDeskew.checked,
          max_line_gap: 8,
          tesseract_cmd: (el.optTesseract && el.optTesseract.value.trim()) || '',
        },
      };

      var res = await fetch(HELPER + '/trace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      var data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error((data && data.error) || 'Trace failed HTTP ' + res.status);
      }

      renderPreview(data);
      var meta = data.meta || {};
      var counts = meta.counts || {};
      var n = entityCount(data);
      var dims = meta.dims || {};
      var metaLine =
        (meta.mode || mode) +
        ' · L ' +
        (counts.LINE || 0) +
        ' · PL ' +
        (counts.LWPOLYLINE || 0) +
        ' · C ' +
        (counts.CIRCLE || 0) +
        ' · T ' +
        (counts.TEXT || 0) +
        (dims.arrows != null
          ? ' · arrows ' +
            dims.arrows +
            ' · DIM ' +
            (dims.dimensions || counts.DIMENSION || 0) +
            ' · OCR ' +
            (dims.ocr_ok || 0)
          : '') +
        (meta.tesseract
          ? meta.tesseract.ok
            ? ' · tess OK'
            : ' · tess missing (digit OCR fallback)'
          : '') +
        ' · deskew ' +
        (meta.deskew_deg || 0) +
        '°' +
        (meta.pipeline ? ' · ' + meta.pipeline : '') +
        (ignoreBoxes.length ? ' · DS boxes ' + ignoreBoxes.length : '');
      if (warnings.length) metaLine += ' · ' + warnings.join('; ');
      setStatus(
        n
          ? 'Done — preview updated. Download DXF (ezdxf R12) when ready.'
          : 'No entities found — try lower min area / sensitivity.',
        metaLine
      );
    } catch (e) {
      setStatus('Convert failed: ' + e.message, warnings.join('; '));
    }

    enableConvert();
  }

  async function downloadDxf() {
    if (!state.result) return;

    // ONLY helper ezdxf export — browser writer is blocked (AutoCAD rejects old AC1015).
    setStatus('Building AutoCAD R12 DXF via helper…');
    try {
      var res = await fetch(HELPER + '/dxf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          width: state.result.width,
          height: state.result.height,
          entities: state.result.entities || [],
          lines: state.result.lines || [],
        }),
      });
      if (!res.ok) {
        var errText = '';
        try {
          errText = (await res.json()).error || '';
        } catch (e2) {
          errText = res.statusText;
        }
        setStatus(
          'DXF export failed (HTTP ' + res.status + '). Restart helper v5.0+.',
          errText
        );
        return;
      }
      var blob = await res.blob();
      // Accept ezdxf R12 (AC1009) or R2000 (AC1015) — both valid when helper-written
      var text = await blob.text();
      var okVer =
        text.indexOf('AC1009') !== -1 ||
        text.indexOf('AC1015') !== -1 ||
        text.indexOf('AC1018') !== -1;
      if (!okVer || text.indexOf('EOF') === -1) {
        setStatus('DXF rejected — missing ACADVER/EOF. Restart cad-trace helper v5.2+.');
        return;
      }
      var out = new Blob([text], { type: 'application/dxf' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(out);
      a.download = 'cad-trace-ezdxf-r12.dxf';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 500);
      setStatus('Downloaded cad-trace-ezdxf-r12.dxf (ezdxf R12 — open THIS file).');
    } catch (e) {
      setStatus(
        'DXF download failed — start tools/cad-trace/start-cad-trace.bat (v5.0+).',
        String(e && e.message ? e.message : e)
      );
    }
  }

  function bind() {
    el.pasteZone = $('paste-zone');
    el.sourcePreview = $('source-preview');
    el.fileInput = $('file-input');
    el.btnPaste = $('btn-paste');
    el.btnFile = $('btn-file');
    el.btnClear = $('btn-clear');
    el.btnConvert = $('btn-convert');
    el.btnDxf = $('btn-dxf');
    el.btnCheckHelper = $('btn-check-helper');
    el.helperStatus = $('helper-status');
    el.statusText = $('status-text');
    el.statusMeta = $('status-meta');
    el.optMode = $('opt-mode');
    el.optThreshold = $('opt-threshold');
    el.optThresholdVal = $('opt-threshold-val');
    el.optSimplify = $('opt-simplify');
    el.optSimplifyVal = $('opt-simplify-val');
    el.optMinarea = $('opt-minarea');
    el.optMinareaVal = $('opt-minarea-val');
    el.optMinlen = $('opt-minlen');
    el.optMinlenVal = $('opt-minlen-val');
    el.optOpacity = $('opt-opacity');
    el.optOpacityVal = $('opt-opacity-val');
    el.optDeskew = $('opt-deskew');
    el.optDetectDims = $('opt-detect-dims');
    el.optEraseText = $('opt-erase-text');
    el.optKeepText = $('opt-keep-text');
    el.optDeepseek = $('opt-deepseek');
    el.optTesseract = $('opt-tesseract');
    el.optApiKey = $('opt-api-key');
    el.optShowImage = $('opt-show-image');
    el.stageImage = $('stage-image');
    el.stageSvg = $('stage-svg');
    el.stageEmpty = $('stage-empty');

    el.optApiKey.value = localStorage.getItem(KEY_STORE) || '';
    el.optApiKey.addEventListener('change', function () {
      localStorage.setItem(KEY_STORE, el.optApiKey.value.trim());
    });
    el.optApiKey.addEventListener('blur', function () {
      localStorage.setItem(KEY_STORE, el.optApiKey.value.trim());
    });
    if (el.optTesseract) {
      el.optTesseract.value = localStorage.getItem(TESS_STORE) || '';
      el.optTesseract.addEventListener('change', function () {
        localStorage.setItem(TESS_STORE, el.optTesseract.value.trim());
      });
      el.optTesseract.addEventListener('blur', function () {
        localStorage.setItem(TESS_STORE, el.optTesseract.value.trim());
      });
    }

    function syncSliders() {
      el.optThresholdVal.textContent = el.optThreshold.value;
      el.optSimplifyVal.textContent = ((Number(el.optSimplify.value) || 0) / 10).toFixed(1);
      el.optMinareaVal.textContent = el.optMinarea.value;
      el.optMinlenVal.textContent = el.optMinlen.value;
      el.optOpacityVal.textContent = el.optOpacity.value + '%';
      if (state.result) renderPreview(state.result);
    }
    el.optThreshold.addEventListener('input', syncSliders);
    el.optSimplify.addEventListener('input', syncSliders);
    el.optMinarea.addEventListener('input', syncSliders);
    el.optMinlen.addEventListener('input', syncSliders);
    el.optOpacity.addEventListener('input', syncSliders);
    syncSliders();

    el.optShowImage.addEventListener('change', updateUnderlayVisibility);

    el.btnPaste.addEventListener('click', pasteImage);
    el.btnFile.addEventListener('click', function () {
      el.fileInput.click();
    });
    el.fileInput.addEventListener('change', function () {
      if (el.fileInput.files && el.fileInput.files[0]) {
        loadBlob(el.fileInput.files[0]);
      }
    });
    el.btnClear.addEventListener('click', clearAll);
    el.btnConvert.addEventListener('click', convert);
    el.btnDxf.addEventListener('click', downloadDxf);
    el.btnCheckHelper.addEventListener('click', checkHelper);

    el.pasteZone.addEventListener('click', function () {
      if (!state.dataUrl) el.pasteZone.focus();
    });
    el.pasteZone.addEventListener('paste', function (ev) {
      var items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          ev.preventDefault();
          loadBlob(items[i].getAsFile());
          return;
        }
      }
    });
    el.pasteZone.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      el.pasteZone.classList.add('paste-zone--active');
    });
    el.pasteZone.addEventListener('dragleave', function () {
      el.pasteZone.classList.remove('paste-zone--active');
    });
    el.pasteZone.addEventListener('drop', function (ev) {
      ev.preventDefault();
      el.pasteZone.classList.remove('paste-zone--active');
      var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) loadBlob(f);
    });

    document.addEventListener('paste', function (ev) {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      var items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          ev.preventDefault();
          loadBlob(items[i].getAsFile());
          return;
        }
      }
    });

    checkHelper();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
