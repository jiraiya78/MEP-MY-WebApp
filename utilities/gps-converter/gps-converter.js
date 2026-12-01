/**
 * Decimal ↔ DMS ↔ DDM GPS conversion + paste parsing.
 */
(function (global) {
  'use strict';

  var LAT_MIN = -90;
  var LAT_MAX = 90;
  var LON_MIN = -180;
  var LON_MAX = 180;

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function round(n, places) {
    var f = Math.pow(10, places);
    return Math.round(n * f) / f;
  }

  function toComponents(decimal) {
    var sign = decimal < 0 ? -1 : 1;
    var abs = Math.abs(decimal);
    var deg = Math.floor(abs);
    var minFloat = (abs - deg) * 60;
    var min = Math.floor(minFloat);
    var sec = (minFloat - min) * 60;
    // Normalize float noise at 60"
    if (sec >= 59.9995) {
      sec = 0;
      min += 1;
    }
    if (min >= 60) {
      min = 0;
      deg += 1;
    }
    return { sign: sign, deg: deg, min: min, sec: sec, minFloat: minFloat };
  }

  function fromDms(deg, min, sec, sign) {
    var d = Math.abs(Number(deg) || 0);
    var m = Math.abs(Number(min) || 0);
    var s = Math.abs(Number(sec) || 0);
    return sign * (d + m / 60 + s / 3600);
  }

  function fromDdm(deg, minFloat, sign) {
    var d = Math.abs(Number(deg) || 0);
    var m = Math.abs(Number(minFloat) || 0);
    return sign * (d + m / 60);
  }

  function formatDecimal(n, places) {
    if (!isFinite(n)) return '';
    return round(n, places).toFixed(places);
  }

  function formatDms(decimal, hemiPos, hemiNeg, places) {
    if (!isFinite(decimal)) return '';
    var c = toComponents(decimal);
    var hemi = c.sign < 0 ? hemiNeg : hemiPos;
    return (
      c.deg +
      '° ' +
      String(c.min).padStart(2, '0') +
      "' " +
      round(c.sec, places).toFixed(places).padStart(places + 3, '0') +
      '" ' +
      hemi
    );
  }

  function formatDdm(decimal, hemiPos, hemiNeg, places) {
    if (!isFinite(decimal)) return '';
    var c = toComponents(decimal);
    var hemi = c.sign < 0 ? hemiNeg : hemiPos;
    return (
      c.deg +
      '° ' +
      round(c.minFloat, places).toFixed(places).padStart(places + 3, '0') +
      "' " +
      hemi
    );
  }

  function formatPairDecimal(lat, lon, places) {
    return formatDecimal(lat, places) + ', ' + formatDecimal(lon, places);
  }

  function formatPairDms(lat, lon, places) {
    return (
      formatDms(lat, 'N', 'S', places) +
      ', ' +
      formatDms(lon, 'E', 'W', places)
    );
  }

  function formatPairDdm(lat, lon, places) {
    return (
      formatDdm(lat, 'N', 'S', places) +
      ', ' +
      formatDdm(lon, 'E', 'W', places)
    );
  }

  /**
   * Parse a single coordinate token into signed decimal.
   * @param {string} text
   * @param {'lat'|'lon'} axis
   * @returns {number|null}
   */
  function parseOne(text, axis) {
    if (text == null) return null;
    var raw = String(text).trim();
    if (!raw) return null;

    var hemi = null;
    var hemiMatch = raw.match(/\b([NnSsEeWw])\b/);
    if (hemiMatch) {
      hemi = hemiMatch[1].toUpperCase();
      raw = raw.replace(/\b[NnSsEeWw]\b/g, ' ').trim();
    }

    // Strip trailing hemisphere glued without space: 3.1N
    var glued = raw.match(/^([+\-]?[\d.°'"\s]+)\s*([NnSsEeWw])\s*$/);
    if (glued) {
      hemi = glued[2].toUpperCase();
      raw = glued[1].trim();
    }

    raw = raw
      .replace(/[°º]/g, ' ')
      .replace(/['′]/g, ' ')
      .replace(/["″]/g, ' ')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    var nums = raw.match(/[+\-]?\d+(?:\.\d+)?/g);
    if (!nums || !nums.length) return null;

    var vals = nums.map(Number);
    var abs;
    if (vals.length === 1) {
      abs = Math.abs(vals[0]);
      if (vals[0] < 0) hemi = hemi || (axis === 'lat' ? 'S' : 'W');
    } else if (vals.length === 2) {
      // DDM: deg min.mmm
      abs = Math.abs(vals[0]) + Math.abs(vals[1]) / 60;
      if (vals[0] < 0) hemi = hemi || (axis === 'lat' ? 'S' : 'W');
    } else {
      // DMS: deg min sec
      abs =
        Math.abs(vals[0]) +
        Math.abs(vals[1]) / 60 +
        Math.abs(vals[2]) / 3600;
      if (vals[0] < 0) hemi = hemi || (axis === 'lat' ? 'S' : 'W');
    }

    var sign = 1;
    if (hemi === 'S' || hemi === 'W') sign = -1;
    else if (hemi === 'N' || hemi === 'E') sign = 1;
    else if (vals[0] < 0) sign = -1;

    var decimal = sign * abs;
    var lo = axis === 'lat' ? LAT_MIN : LON_MIN;
    var hi = axis === 'lat' ? LAT_MAX : LON_MAX;
    if (decimal < lo || decimal > hi) return null;
    return decimal;
  }

  /**
   * Parse a pair string into { lat, lon } or null.
   */
  function parsePair(text) {
    if (text == null) return null;
    var s = String(text).trim();
    if (!s) return null;

    // Prefer explicit hemisphere-aware split
    var hemiPair = s.match(
      /^(.*?[NnSs].*?)\s*[,;\s]\s*(.*?[EeWw].*?)$/i
    );
    if (hemiPair) {
      var latH = parseOne(hemiPair[1], 'lat');
      var lonH = parseOne(hemiPair[2], 'lon');
      if (latH != null && lonH != null) return { lat: latH, lon: lonH };
    }

    // Two decimal numbers: lat, lon
    var decPair = s.match(
      /^\s*([+\-]?\d+(?:\.\d+)?)\s*[,;\s]\s*([+\-]?\d+(?:\.\d+)?)\s*$/
    );
    if (decPair) {
      var lat = Number(decPair[1]);
      var lon = Number(decPair[2]);
      if (
        lat >= LAT_MIN &&
        lat <= LAT_MAX &&
        lon >= LON_MIN &&
        lon <= LON_MAX
      ) {
        return { lat: lat, lon: lon };
      }
    }

    // Split on comma / semicolon / " / "
    var parts = s.split(/\s*[,;]\s*|\s+\/\s+/);
    if (parts.length === 2) {
      var a = parseOne(parts[0], 'lat');
      var b = parseOne(parts[1], 'lon');
      if (a != null && b != null) return { lat: a, lon: b };
    }

    return null;
  }

  function isValidLat(n) {
    return isFinite(n) && n >= LAT_MIN && n <= LAT_MAX;
  }

  function isValidLon(n) {
    return isFinite(n) && n >= LON_MIN && n <= LON_MAX;
  }

  global.GpsConverter = {
    toComponents: toComponents,
    fromDms: fromDms,
    fromDdm: fromDdm,
    formatDecimal: formatDecimal,
    formatDms: formatDms,
    formatDdm: formatDdm,
    formatPairDecimal: formatPairDecimal,
    formatPairDms: formatPairDms,
    formatPairDdm: formatPairDdm,
    parseOne: parseOne,
    parsePair: parsePair,
    isValidLat: isValidLat,
    isValidLon: isValidLon,
    clamp: clamp,
    round: round,
  };
})(typeof window !== 'undefined' ? window : globalThis);
