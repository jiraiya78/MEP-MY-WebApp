/**
 * AutoCAD-compatible DXF R12 (AC1009).
 * Matches ezdxf/AutoCAD conventions: CRLF, 3-wide group codes, handles on tables.
 * Entities: LINE, CIRCLE, ARC, POLYLINE (+ VERTEX + SEQEND).
 * Image Y-down → CAD Y-up.
 */
(function (global) {
  'use strict';

  var handleSeq = 0;

  function nextHandle() {
    handleSeq += 1;
    return handleSeq.toString(16).toUpperCase();
  }

  function resetHandles() {
    handleSeq = 0x20; // leave low handles free (AutoCAD convention)
  }

  /** Group code right-aligned in 3 columns + CRLF (AutoCAD DXF ASCII). */
  function pair(code, value) {
    var c = String(code);
    while (c.length < 3) c = ' ' + c;
    return c + '\r\n' + String(value) + '\r\n';
  }

  function flipY(y, h) {
    return h - y;
  }

  function imageAngleToCad(deg) {
    var a = (360 - Number(deg)) % 360;
    if (a < 0) a += 360;
    return Number(a.toFixed(6));
  }

  function num(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '0.0';
    var v = Number(n.toFixed(6));
    if (Object.is(v, -0)) v = 0;
    return String(v);
  }

  function writeLine(out, h, ln) {
    out.s += pair(0, 'LINE');
    out.s += pair(8, 'TRACE');
    out.s += pair(10, num(ln.x1));
    out.s += pair(20, num(flipY(ln.y1, h)));
    out.s += pair(30, '0.0');
    out.s += pair(11, num(ln.x2));
    out.s += pair(21, num(flipY(ln.y2, h)));
    out.s += pair(31, '0.0');
  }

  function writePolyline(out, h, pl) {
    var pts = pl.points || [];
    if (pts.length < 2) return;
    var closed = !!pl.closed;
    if (
      closed &&
      pts.length > 2 &&
      Math.abs(pts[0][0] - pts[pts.length - 1][0]) < 0.01 &&
      Math.abs(pts[0][1] - pts[pts.length - 1][1]) < 0.01
    ) {
      pts = pts.slice(0, -1);
    }
    out.s += pair(0, 'POLYLINE');
    out.s += pair(8, 'TRACE');
    out.s += pair(66, 1);
    out.s += pair(70, closed ? 1 : 0);
    out.s += pair(10, '0.0');
    out.s += pair(20, '0.0');
    out.s += pair(30, '0.0');
    for (var i = 0; i < pts.length; i++) {
      out.s += pair(0, 'VERTEX');
      out.s += pair(8, 'TRACE');
      out.s += pair(10, num(pts[i][0]));
      out.s += pair(20, num(flipY(pts[i][1], h)));
      out.s += pair(30, '0.0');
    }
    out.s += pair(0, 'SEQEND');
    out.s += pair(8, 'TRACE');
  }

  function writeCircle(out, h, c) {
    out.s += pair(0, 'CIRCLE');
    out.s += pair(8, 'TRACE');
    out.s += pair(10, num(c.cx));
    out.s += pair(20, num(flipY(c.cy, h)));
    out.s += pair(30, '0.0');
    out.s += pair(40, num(c.r));
  }

  function writeArc(out, h, a) {
    var s = imageAngleToCad(a.end_deg);
    var e = imageAngleToCad(a.start_deg);
    out.s += pair(0, 'ARC');
    out.s += pair(8, 'TRACE');
    out.s += pair(10, num(a.cx));
    out.s += pair(20, num(flipY(a.cy, h)));
    out.s += pair(30, '0.0');
    out.s += pair(40, num(a.r));
    out.s += pair(50, num(s));
    out.s += pair(51, num(e));
  }

  function normalizeEntities(data) {
    if (data.entities && data.entities.length) return data.entities;
    var lines = data.lines || [];
    return lines.map(function (ln) {
      return { type: 'LINE', x1: ln.x1, y1: ln.y1, x2: ln.x2, y2: ln.y2 };
    });
  }

  function writeTables(out) {
    out.s += pair(0, 'SECTION');
    out.s += pair(2, 'TABLES');

    // VPORT
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'VPORT');
    out.s += pair(70, 1);
    out.s += pair(0, 'VPORT');
    out.s += pair(5, nextHandle());
    out.s += pair(2, '*Active');
    out.s += pair(70, 0);
    out.s += pair(10, '0.0');
    out.s += pair(20, '0.0');
    out.s += pair(11, '1.0');
    out.s += pair(21, '1.0');
    out.s += pair(12, '0.0');
    out.s += pair(22, '0.0');
    out.s += pair(13, '0.0');
    out.s += pair(23, '0.0');
    out.s += pair(14, '0.5');
    out.s += pair(24, '0.5');
    out.s += pair(15, '0.5');
    out.s += pair(25, '0.5');
    out.s += pair(16, '0.0');
    out.s += pair(26, '0.0');
    out.s += pair(36, '1.0');
    out.s += pair(17, '0.0');
    out.s += pair(27, '0.0');
    out.s += pair(37, '0.0');
    out.s += pair(40, '100.0');
    out.s += pair(41, '1.0');
    out.s += pair(42, '50.0');
    out.s += pair(43, '0.0');
    out.s += pair(44, '0.0');
    out.s += pair(50, '0.0');
    out.s += pair(51, '0.0');
    out.s += pair(71, 0);
    out.s += pair(72, 100);
    out.s += pair(73, 1);
    out.s += pair(74, 3);
    out.s += pair(75, 0);
    out.s += pair(76, 0);
    out.s += pair(77, 0);
    out.s += pair(78, 0);
    out.s += pair(0, 'ENDTAB');

    // LTYPE
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'LTYPE');
    out.s += pair(70, 1);
    out.s += pair(0, 'LTYPE');
    out.s += pair(5, nextHandle());
    out.s += pair(2, 'CONTINUOUS');
    out.s += pair(70, 0);
    out.s += pair(3, 'Solid line');
    out.s += pair(72, 65);
    out.s += pair(73, 0);
    out.s += pair(40, '0.0');
    out.s += pair(0, 'ENDTAB');

    // LAYER
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'LAYER');
    out.s += pair(70, 2);
    out.s += pair(0, 'LAYER');
    out.s += pair(5, nextHandle());
    out.s += pair(2, '0');
    out.s += pair(70, 0);
    out.s += pair(62, 7);
    out.s += pair(6, 'CONTINUOUS');
    out.s += pair(0, 'LAYER');
    out.s += pair(5, nextHandle());
    out.s += pair(2, 'TRACE');
    out.s += pair(70, 0);
    out.s += pair(62, 3);
    out.s += pair(6, 'CONTINUOUS');
    out.s += pair(0, 'ENDTAB');

    // STYLE
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'STYLE');
    out.s += pair(70, 1);
    out.s += pair(0, 'STYLE');
    out.s += pair(5, nextHandle());
    out.s += pair(2, 'STANDARD');
    out.s += pair(70, 0);
    out.s += pair(40, '0.0');
    out.s += pair(41, '1.0');
    out.s += pair(50, '0.0');
    out.s += pair(71, 0);
    out.s += pair(42, '1.0');
    out.s += pair(3, 'txt');
    out.s += pair(4, '');
    out.s += pair(0, 'ENDTAB');

    // VIEW (empty)
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'VIEW');
    out.s += pair(70, 0);
    out.s += pair(0, 'ENDTAB');

    // UCS (empty)
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'UCS');
    out.s += pair(70, 0);
    out.s += pair(0, 'ENDTAB');

    // APPID — unique non-zero handles (fixes "Bad handle 0 / Error in APPID Table")
    out.s += pair(0, 'TABLE');
    out.s += pair(2, 'APPID');
    out.s += pair(70, 1);
    out.s += pair(0, 'APPID');
    out.s += pair(5, nextHandle());
    out.s += pair(2, 'ACAD');
    out.s += pair(70, 0);
    out.s += pair(0, 'ENDTAB');

    out.s += pair(0, 'ENDSEC');
  }

  function buildDxf(data) {
    resetHandles();
    var h = data.height || 0;
    var w = data.width || 0;
    var entities = normalizeEntities(data);
    var out = { s: '' };

    out.s += pair(0, 'SECTION');
    out.s += pair(2, 'HEADER');
    out.s += pair(9, '$ACADVER');
    out.s += pair(1, 'AC1009');
    out.s += pair(9, '$DWGCODEPAGE');
    out.s += pair(3, 'ANSI_1252');
    out.s += pair(9, '$INSBASE');
    out.s += pair(10, '0.0');
    out.s += pair(20, '0.0');
    out.s += pair(30, '0.0');
    out.s += pair(9, '$EXTMIN');
    out.s += pair(10, '0.0');
    out.s += pair(20, '0.0');
    out.s += pair(30, '0.0');
    out.s += pair(9, '$EXTMAX');
    out.s += pair(10, num(w));
    out.s += pair(20, num(h));
    out.s += pair(30, '0.0');
    out.s += pair(9, '$LIMMIN');
    out.s += pair(10, '0.0');
    out.s += pair(20, '0.0');
    out.s += pair(9, '$LIMMAX');
    out.s += pair(10, num(w));
    out.s += pair(20, num(h));
    out.s += pair(0, 'ENDSEC');

    writeTables(out);

    out.s += pair(0, 'SECTION');
    out.s += pair(2, 'BLOCKS');
    out.s += pair(0, 'ENDSEC');

    out.s += pair(0, 'SECTION');
    out.s += pair(2, 'ENTITIES');

    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      switch (ent.type) {
        case 'LWPOLYLINE':
          writePolyline(out, h, ent);
          break;
        case 'CIRCLE':
          writeCircle(out, h, ent);
          break;
        case 'ARC':
          writeArc(out, h, ent);
          break;
        case 'LINE':
        default:
          if (ent.x1 != null) writeLine(out, h, ent);
          break;
      }
    }

    out.s += pair(0, 'ENDSEC');
    out.s += pair(0, 'EOF');
    return out.s;
  }

  function downloadDxf(data, filename) {
    var text = buildDxf(data);
    // UTF-8 without BOM; CRLF already in text
    var blob = new Blob([text], { type: 'image/vnd.dxf' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename || 'cad-trace.dxf';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }

  global.CadDxf = {
    buildDxf: buildDxf,
    downloadDxf: downloadDxf,
    version: 'r12-handles-v2',
  };
})(window);
