/**
 * DeepSeek Vision — watermark / stamp ignore boxes for CAD photos.
 * Model: deepseek-v4-flash-vision-exp (OpenAI-compatible chat completions).
 */
(function (global) {
  'use strict';

  var API_URL = 'https://api.deepseek.com/chat/completions';
  var MODEL = 'deepseek-v4-flash-vision-exp';

  var SYSTEM =
    'You analyse photos of printed CAD drawings. Find watermarks, company stamps, ' +
    'diagonal stamp text, logos that are NOT drawing linework, and large translucent overlays. ' +
    'Return ONLY valid JSON (no markdown) with this shape: ' +
    '{"ignore_boxes":[{"x":0,"y":0,"w":0,"h":0,"label":"watermark"}]}. ' +
    'Coordinates are normalized 0–1 relative to image width/height (x,y = top-left). ' +
    'If none, return {"ignore_boxes":[]}. Do not include title blocks or drawing content.';

  function extractJson(text) {
    if (!text) return null;
    var t = String(text).trim();
    var fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1].trim();
    var start = t.indexOf('{');
    var end = t.lastIndexOf('}');
    if (start >= 0 && end > start) t = t.slice(start, end + 1);
    try {
      return JSON.parse(t);
    } catch (e) {
      return null;
    }
  }

  function normalizeBoxes(parsed) {
    var boxes = (parsed && parsed.ignore_boxes) || [];
    if (!Array.isArray(boxes)) return [];
    var out = [];
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i] || {};
      var x = Number(b.x);
      var y = Number(b.y);
      var w = Number(b.w);
      var h = Number(b.h);
      if (![x, y, w, h].every(function (n) { return isFinite(n); })) continue;
      x = Math.max(0, Math.min(1, x));
      y = Math.max(0, Math.min(1, y));
      w = Math.max(0, Math.min(1 - x, w));
      h = Math.max(0, Math.min(1 - y, h));
      if (w < 0.01 || h < 0.01) continue;
      out.push({
        x: x,
        y: y,
        w: w,
        h: h,
        label: b.label ? String(b.label) : 'watermark',
      });
    }
    return out;
  }

  /**
   * @param {string} dataUrl JPEG/PNG data URL (prefer downscaled)
   * @param {string} apiKey
   * @returns {Promise<{ignore_boxes: Array, raw?: string, warning?: string}>}
   */
  async function detectIgnoreBoxes(dataUrl, apiKey) {
    if (!apiKey) {
      return { ignore_boxes: [], warning: 'No DeepSeek API key' };
    }

    var body = {
      model: MODEL,
      temperature: 0.1,
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Identify watermark / stamp regions to ignore when vectorizing this CAD print photo.',
            },
            {
              type: 'image_url',
              image_url: { url: dataUrl, detail: 'low' },
            },
          ],
        },
      ],
    };

    var res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify(body),
    });

    var text = await res.text();
    var json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new Error('DeepSeek response was not JSON (' + res.status + ')');
    }

    if (!res.ok) {
      var msg =
        (json.error && (json.error.message || json.error)) ||
        text.slice(0, 200) ||
        'HTTP ' + res.status;
      throw new Error(String(msg));
    }

    var content =
      json.choices &&
      json.choices[0] &&
      json.choices[0].message &&
      json.choices[0].message.content;

    var parsed = extractJson(content);
    if (!parsed) {
      return {
        ignore_boxes: [],
        raw: content,
        warning: 'Could not parse DeepSeek JSON — continuing without ignore boxes',
      };
    }
    return { ignore_boxes: normalizeBoxes(parsed), raw: content };
  }

  global.CadDeepSeek = {
    MODEL: MODEL,
    detectIgnoreBoxes: detectIgnoreBoxes,
  };
})(window);
