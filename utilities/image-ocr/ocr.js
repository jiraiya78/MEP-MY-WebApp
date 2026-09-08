/**
 * Image OCR — smart text extraction from pasted / uploaded images.
 * Uses Tesseract.js line & word bounding boxes for paragraph breaks, table columns,
 * justified spacing, and wrapped-line stitching.
 */

const ImageOcr = (() => {
  /**
   * Words belonging to a Tesseract line (nested words preferred).
   * @param {object} line
   * @param {Array} allWords
   */
  function wordsForLine(line, allWords) {
    if (Array.isArray(line.words) && line.words.length) {
      return [...line.words].sort((a, b) => a.bbox.x0 - b.bbox.x0);
    }

    const bbox = line.bbox;
    if (!bbox || !allWords.length) return [];

    const y0 = bbox.y0;
    const y1 = bbox.y1;
    const pad = Math.max(4, (y1 - y0) * 0.35);

    return allWords
      .filter((w) => {
        const mid = (w.bbox.y0 + w.bbox.y1) / 2;
        return mid >= y0 - pad && mid <= y1 + pad;
      })
      .sort((a, b) => a.bbox.x0 - b.bbox.x0);
  }

  function median(values) {
    if (!values.length) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  /**
   * Typical space width from character size, ignoring column-sized gaps.
   * @param {Array<Array>} wordsByLine
   */
  function estimateSpaceWidth(wordsByLine) {
    const charWidths = [];
    const gaps = [];

    for (const lineWords of wordsByLine) {
      for (const w of lineWords) {
        const t = String(w.text || '').trim();
        const bw = w.bbox.x1 - w.bbox.x0;
        if (t.length && bw > 0) charWidths.push(bw / t.length);
      }
      for (let i = 1; i < lineWords.length; i++) {
        const g = lineWords[i].bbox.x0 - lineWords[i - 1].bbox.x1;
        if (g > 1) gaps.push(g);
      }
    }

    const charW = charWidths.length ? median(charWidths) : 8;
    const tight = gaps.filter((g) => g <= charW * 3.2);
    if (tight.length) return Math.max(4, median(tight));
    return Math.max(4, charW * 0.35);
  }

  function measureTextBlock(lines, wordsByLine) {
    const x0s = [];
    const x1s = [];

    lines.forEach((line, i) => {
      const lw = wordsByLine[i];
      if (lw.length) {
        x0s.push(lw[0].bbox.x0);
        x1s.push(lw[lw.length - 1].bbox.x1);
      } else if (line.bbox) {
        x0s.push(line.bbox.x0);
        x1s.push(line.bbox.x1);
      }
    });

    if (!x0s.length) return { left: 0, right: 0, width: 0 };
    const left = Math.min(...x0s);
    const right = Math.max(...x1s);
    return { left, right, width: Math.max(1, right - left) };
  }

  function lineGaps(lineWords) {
    const gaps = [];
    for (let i = 1; i < lineWords.length; i++) {
      gaps.push(lineWords[i].bbox.x0 - lineWords[i - 1].bbox.x1);
    }
    return gaps;
  }

  /**
   * Justified prose: many words, several moderately expanded gaps, line reaches the right edge.
   */
  function isJustifiedLine(lineWords, spaceWidth, block) {
    if (lineWords.length < 4 || block.width <= 0) return false;

    const gaps = lineGaps(lineWords);
    const lastEnd = lineWords[lineWords.length - 1].bbox.x1;
    const reachesRight = lastEnd >= block.right - block.width * 0.12;

    const expanded = gaps.filter((g) => g > spaceWidth * 1.6);
    const huge = gaps.filter((g) => g > spaceWidth * 6);

    return reachesRight && expanded.length >= 2 && huge.length === 0;
  }

  /**
   * Table-like row: few cells separated by very large gaps (not distributed justification).
   */
  function isTableLikeLine(lineWords, spaceWidth) {
    if (lineWords.length < 2 || lineWords.length > 12) return false;
    const gaps = lineGaps(lineWords);
    const huge = gaps.filter((g) => g > spaceWidth * 6);
    if (huge.length === 0) return false;
    const wordCount = lineWords.length;
    return huge.length >= 1 && wordCount / (huge.length + 1) <= 4;
  }

  /**
   * Column starts from large gaps that repeat on multiple rows.
   */
  function detectColumnBoundaries(wordsByLine, spaceWidth) {
    const buckets = [];

    for (const lineWords of wordsByLine) {
      if (!isTableLikeLine(lineWords, spaceWidth)) continue;
      for (let i = 1; i < lineWords.length; i++) {
        const gap = lineWords[i].bbox.x0 - lineWords[i - 1].bbox.x1;
        if (gap <= spaceWidth * 6) continue;
        const x = lineWords[i].bbox.x0;
        const hit = buckets.find((b) => Math.abs(b.x - x) <= 18);
        if (hit) {
          hit.count += 1;
          hit.x = (hit.x * (hit.count - 1) + x) / hit.count;
        } else {
          buckets.push({ x, count: 1 });
        }
      }
    }

    return buckets.filter((b) => b.count >= 2).map((b) => b.x);
  }

  function alignsWithColumn(x0, columnBoundaries) {
    return columnBoundaries.some((colX) => Math.abs(x0 - colX) <= 18);
  }

  /**
   * Join words: spaces for prose / justified; tabs only for aligned table columns.
   */
  function joinLineWords(lineWords, columnBoundaries, spaceWidth, block, tableMode) {
    if (!lineWords.length) return '';
    if (lineWords.length === 1) return String(lineWords[0].text || '').trim();

    if (!tableMode || isJustifiedLine(lineWords, spaceWidth, block)) {
      return lineWords.map((w) => String(w.text || '').trim()).join(' ');
    }

    if (!isTableLikeLine(lineWords, spaceWidth) || !columnBoundaries.length) {
      return lineWords.map((w) => String(w.text || '').trim()).join(' ');
    }

    let result = String(lineWords[0].text || '').trim();
    for (let i = 1; i < lineWords.length; i++) {
      const gap = lineWords[i].bbox.x0 - lineWords[i - 1].bbox.x1;
      const atColumn = alignsWithColumn(lineWords[i].bbox.x0, columnBoundaries);
      const sep = atColumn && gap > spaceWidth * 6 ? '\t' : ' ';
      result += sep + String(lineWords[i].text || '').trim();
    }
    return result;
  }

  function looksLikeTable(rows) {
    const tabbed = rows.filter((r) => r.includes('\t'));
    if (tabbed.length < 2) return false;
    if (tabbed.length < rows.length * 0.5) return false;
    const colCounts = tabbed.map((r) => r.split('\t').length);
    const maxCols = Math.max(...colCounts);
    if (maxCols < 2) return false;
    return colCounts.filter((c) => c === maxCols).length >= tabbed.length * 0.5;
  }

  function endsSentence(text) {
    return /[.!?]["'\u2019\u201d)]*\s*$/.test(text);
  }

  function isListOrHeading(text) {
    return /^(\d+[\.)]|[A-Za-z][\.)]|[-*•])\s/.test(text);
  }

  function isMostlyUppercase(text) {
    const letters = String(text || '').replace(/[^A-Za-z]/g, '');
    if (letters.length < 4) return false;
    const upper = (letters.match(/[A-Z]/g) || []).length;
    return upper / letters.length >= 0.75;
  }

  function reachesRightEdge(lineWords, block) {
    if (!lineWords.length || block.width <= 0) return false;
    const lastEnd = lineWords[lineWords.length - 1].bbox.x1;
    return lastEnd >= block.right - block.width * 0.18;
  }

  /**
   * Wrapped continuation of the same sentence / paragraph.
   * All-caps justified titles wrap as one block; mixed-case wraps use margin + punctuation.
   */
  function shouldStitchLines(prevText, nextText, prevWords, block, extras = {}) {
    if (!prevText || !nextText) return false;
    if (isListOrHeading(nextText)) return false;

    if (/[-\u2010\u2011]$/.test(prevText)) return true;

    // Letter titles / headings in ALL CAPS: keep wrapping until a list or mixed-case body.
    if (isMostlyUppercase(prevText) && isMostlyUppercase(nextText)) return true;

    const nextContinues =
      /^[a-z(,;:\u2018\u201c]/.test(nextText) ||
      /^(and|or|of|to|the|in|for|with|from|that|which|as|by|at|on|into|than)\b/i.test(
        nextText
      );

    if (nextContinues) return true;
    if (/[,;:]$/.test(prevText)) return true;

    if (endsSentence(prevText) && /^[A-Z]/.test(nextText)) return false;

    const prevJustified = Boolean(extras.prevJustified);
    if (
      (reachesRightEdge(prevWords, block) || prevJustified) &&
      !endsSentence(prevText)
    ) {
      return true;
    }

    if (/[A-Za-z0-9)]$/.test(prevText) && /^[A-Za-z0-9(]/.test(nextText)) {
      return reachesRightEdge(prevWords, block) || prevJustified || nextContinues;
    }

    return false;
  }

  function stitchTexts(prevText, nextText) {
    if (/[-\u2010\u2011]$/.test(prevText)) {
      return prevText.replace(/[-\u2010\u2011]$/, '') + nextText;
    }
    return prevText.replace(/\s+$/, '') + ' ' + nextText.replace(/^\s+/, '');
  }

  function stitchRowGroup(rows, block) {
    if (!rows.length) return [];
    const out = [];
    let current = rows[0].text;

    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const row = rows[i];
      const skipTableRows = prev.tableLike && row.tableLike;
      if (
        !skipTableRows &&
        shouldStitchLines(prev.text, row.text, prev.words, block, {
          prevJustified: prev.justified,
        })
      ) {
        current = stitchTexts(current, row.text);
      } else {
        out.push(current);
        current = row.text;
      }
    }

    out.push(current);
    return out;
  }

  function formatOcrData(data, options = {}) {
    const tableMode = Boolean(options.tableMode);
    const lines = (data.lines || []).filter((l) => String(l.text || '').trim());
    const words = data.words || [];

    if (!lines.length) {
      return collapseWhitespace(String(data.text || '').trim());
    }

    const wordsByLine = lines.map((line) => wordsForLine(line, words));
    const spaceWidth = estimateSpaceWidth(wordsByLine);
    const block = measureTextBlock(lines, wordsByLine);
    const columnBoundaries = tableMode
      ? detectColumnBoundaries(wordsByLine, spaceWidth)
      : [];

    const lineHeights = lines
      .map((l) => (l.bbox ? l.bbox.y1 - l.bbox.y0 : 0))
      .filter((h) => h > 0);
    const avgLineHeight = lineHeights.length ? median(lineHeights) : 20;
    // Paragraphs, not wrapped lines: need a clearly extra blank band.
    const paragraphGap = avgLineHeight * 1.85;

    const rowTexts = lines.map((line, i) => {
      const lineWords = wordsByLine[i];
      const fallback = String(line.text || '').trim();
      const tableLike = isTableLikeLine(lineWords, spaceWidth);
      const rowText =
        lineWords.length > 1
          ? joinLineWords(lineWords, columnBoundaries, spaceWidth, block, tableMode)
          : fallback;
      return {
        text: rowText.replace(/ {2,}/g, ' ').trim(),
        bbox: line.bbox,
        words: lineWords,
        tableLike,
        justified: isJustifiedLine(lineWords, spaceWidth, block),
      };
    });

    const plainRows = rowTexts.map((r) => r.text);
    if (tableMode && looksLikeTable(plainRows)) {
      return collapseWhitespace(formatAsAlignedTable(plainRows));
    }

    const parts = [];
    let group = [];

    for (let i = 0; i < rowTexts.length; i++) {
      group.push(rowTexts[i]);
      const isLast = i === rowTexts.length - 1;
      const gap = isLast ? 0 : rowTexts[i + 1].bbox.y0 - rowTexts[i].bbox.y1;
      const next = isLast ? null : rowTexts[i + 1];
      const wouldStitch =
        next &&
        shouldStitchLines(rowTexts[i].text, next.text, rowTexts[i].words, block, {
          prevJustified: rowTexts[i].justified,
        });
      const isParagraphBreak = !isLast && gap > paragraphGap && !wouldStitch;

      if (isParagraphBreak || isLast) {
        parts.push(...stitchRowGroup(group, block));
        if (isParagraphBreak) parts.push('');
        group = [];
      }
    }

    return collapseWhitespace(parts.join('\n'));
  }

  function formatAsAlignedTable(rows) {
    const matrix = rows.map((r) => r.split('\t').map((c) => c.trim()));
    const colCount = Math.max(...matrix.map((r) => r.length));
    const widths = Array(colCount).fill(0);

    for (const row of matrix) {
      for (let c = 0; c < colCount; c++) {
        widths[c] = Math.max(widths[c], (row[c] || '').length);
      }
    }

    return matrix
      .map((row) =>
        row
          .map((cell, c) => (cell || '').padEnd(widths[c]))
          .join('  ')
          .trimEnd()
      )
      .join('\n');
  }

  function collapseWhitespace(text) {
    return text
      .replace(/[ \t]+/g, (match) => (match.includes('\t') ? match : ' '))
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^ +| +$/gm, '')
      .trim();
  }

  function preprocessImage(source) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const w = source.naturalWidth || source.width;
    const h = source.naturalHeight || source.height;

    canvas.width = w;
    canvas.height = h;
    ctx.drawImage(source, 0, 0, w, h);

    const imageData = ctx.getImageData(0, 0, w, h);
    const d = imageData.data;

    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const boosted = Math.min(255, Math.max(0, (gray - 128) * 1.15 + 128));
      d[i] = boosted;
      d[i + 1] = boosted;
      d[i + 2] = boosted;
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  return {
    formatOcrData,
    preprocessImage,
    estimateSpaceWidth,
    shouldStitchLines,
    joinLineWords,
    isJustifiedLine,
  };
})();

if (typeof window !== 'undefined') {
  window.ImageOcr = ImageOcr;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ImageOcr;
}
