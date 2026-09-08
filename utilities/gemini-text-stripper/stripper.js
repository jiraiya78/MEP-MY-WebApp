/**
 * Gemini / LaTeX clipboard text stripper
 * Converts math markup like $12\text{ W/m}^2$ into readable text.
 */

const SUPERSCRIPT_MAP = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  n: 'ⁿ', i: 'ⁱ',
};

const SUBSCRIPT_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ',
  l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ',
  s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

const LATEX_SYMBOLS = {
  '\\times': '×',
  '\\cdot': '·',
  '\\div': '÷',
  '\\pm': '±',
  '\\mp': '∓',
  '\\leq': '≤',
  '\\le': '≤',
  '\\geq': '≥',
  '\\ge': '≥',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\approx': '≈',
  '\\sim': '∼',
  '\\equiv': '≡',
  '\\infty': '∞',
  '\\degree': '°',
  '\\circ': '°',
  '\\textdegree': '°',
  '\\percent': '%',
  '\\%': '%',
  '\\rightarrow': '→',
  '\\leftarrow': '←',
  '\\Rightarrow': '⇒',
  '\\Leftarrow': '⇐',
  '\\leftrightarrow': '↔',
  '\\to': ' to ',
  '\\ldots': '…',
  '\\dots': '…',
  '\\cdots': '⋯',
  '\\quad': ' ',
  '\\qquad': '  ',
  '\\,': ' ',
  '\\;': ' ',
  '\\:': ' ',
  '\\!': '',
  '\\ ': ' ',
  '\\newline': '\n',
  '\\linebreak': '\n',
  '\\sqrt': '√',
  '\\sum': '∑',
  '\\prod': '∏',
  '\\int': '∫',
  '\\partial': '∂',
  '\\Delta': 'Δ',
  '\\delta': 'δ',
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\Gamma': 'Γ',
  '\\theta': 'θ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\pi': 'π',
  '\\sigma': 'σ',
  '\\omega': 'ω',
  '\\Omega': 'Ω',
  '\\phi': 'φ',
  '\\Phi': 'Φ',
  '\\epsilon': 'ε',
  '\\rho': 'ρ',
  '\\tau': 'τ',
  '\\eta': 'η',
  '\\nu': 'ν',
  '\\xi': 'ξ',
  '\\psi': 'ψ',
  '\\chi': 'χ',
  '\\kappa': 'κ',
  '\\zeta': 'ζ',
  '\\ell': 'ℓ',
  '\\hbar': 'ℏ',
  '\\celsius': '°C',
  '\\textcelsius': '°C',
  '\\fahrenheit': '°F',
  '\\textfahrenheit': '°F',
  '\\ohm': 'Ω',
  '\\micro': 'μ',
  '\\textmu': 'μ',
  '\\square': '²',
  '\\squared': '²',
  '\\cubic': '³',
  '\\textasciicircum': '^',
  '\\textbackslash': '\\',
  '\\textunderscore': '_',
  '\\textbar': '|',
  '\\textless': '<',
  '\\textgreater': '>',
  '\\textasciitilde': '~',
  '\\textdollar': '$',
  '\\textendash': '–',
  '\\textemdash': '—',
  '\\textquotesingle': "'",
  '\\textquotedblleft': '"',
  '\\textquotedblright': '"',
  '\\textregistered': '®',
  '\\textcopyright': '©',
  '\\texttrademark': '™',
  '\\checkmark': '✓',
  '\\bullet': '•',
};

function extractBraced(text, openBrace) {
  if (text[openBrace] !== '{') return null;
  let depth = 0;
  for (let i = openBrace; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: text.slice(openBrace + 1, i), endIndex: i + 1 };
      }
    }
  }
  return null;
}

function toSuperscript(str, mode) {
  if (mode === 'basic') return str;
  if (mode === 'md') {
    if (str.length === 1 && SUPERSCRIPT_MAP[str]) return SUPERSCRIPT_MAP[str];
    return `^${str}`;
  }
  return [...str].map((c) => SUPERSCRIPT_MAP[c] ?? c).join('');
}

function toSubscript(str, mode) {
  if (mode === 'basic') return str;
  if (mode === 'md') {
    if (str.length === 1 && SUBSCRIPT_MAP[str]) return SUBSCRIPT_MAP[str];
    return `_${str}`;
  }
  return [...str].map((c) => SUBSCRIPT_MAP[c] ?? c).join('');
}

function expandTextCommands(text) {
  const commands = [
    'text', 'mathrm', 'mathbf', 'mathit', 'mathsf', 'mathtt',
    'operatorname', 'textbf', 'textit', 'emph',
  ];
  let result = text;
  let changed = true;

  while (changed) {
    changed = false;
    for (const cmd of commands) {
      const pattern = new RegExp(`\\\\${cmd}\\s*\\{`);
      const match = pattern.exec(result);
      if (!match) continue;

      const braceStart = match.index + match[0].length - 1;
      const extracted = extractBraced(result, braceStart);
      if (!extracted) continue;

      result =
        result.slice(0, match.index) +
        extracted.content +
        result.slice(extracted.endIndex);
      changed = true;
      break;
    }
  }

  return result;
}

function expandFractions(text) {
  let result = text;
  let prev;
  do {
    prev = result;
    const fracMatch = /\\frac\s*\{/.exec(result);
    if (!fracMatch) break;
    const numStart = fracMatch.index + fracMatch[0].length - 1;
    const num = extractBraced(result, numStart);
    if (!num) break;
    const denStart = num.endIndex;
    const den = extractBraced(result, denStart);
    if (!den) break;
    const replacement = `(${num.content})/(${den.content})`;
    result = result.slice(0, fracMatch.index) + replacement + result.slice(den.endIndex);
  } while (result !== prev);
  return result;
}

function expandScripts(text, mode) {
  let result = text;
  let prev;
  do {
    prev = result;
    result = result.replace(/\^\{([^}]*)\}/g, (_, inner) => toSuperscript(inner, mode));
    result = result.replace(/\^([0-9a-zA-Z+\-=()])/g, (_, c) => toSuperscript(c, mode));
    result = result.replace(/_\{([^}]*)\}/g, (_, inner) => toSubscript(inner, mode));
    result = result.replace(/_([0-9a-zA-Z+\-=()])/g, (_, c) => toSubscript(c, mode));
  } while (result !== prev);
  return result;
}

function replaceLatexSymbols(text) {
  let result = text;
  const sorted = Object.keys(LATEX_SYMBOLS).sort((a, b) => b.length - a.length);
  for (const cmd of sorted) {
    const escaped = cmd.replace(/\\/g, '\\\\');
    // Require command boundary so \to does not match inside \text
    result = result.replace(new RegExp(`${escaped}(?![a-zA-Z])`, 'g'), LATEX_SYMBOLS[cmd]);
  }
  return result;
}

function removeMathDelimiters(text) {
  return text
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$]*)\$/g, '$1')
    .replace(/\\\(|\\\)/g, '')
    .replace(/\\\[|\\\]/g, '');
}

function cleanBackslashes(text) {
  return text
    .replace(/\\([,;:!])/g, ' ')
    .replace(/\\(?![a-zA-Z])/g, '')
    .replace(/\\left\s*/g, '')
    .replace(/\\right\s*/g, '')
    .replace(/\\bigl?|\\bigr?|\\Bigl?|\\Bigr?/g, '');
}

function normalizeUnits(text, mode) {
  let result = text;
  if (mode === 'basic') {
    result = result.replace(/(\d+)\s*W\s*\/\s*m²/gi, '$1W/m2');
    result = result.replace(/(\d+)\s*W\s*\/\s*m2/gi, '$1W/m2');
    result = result.replace(/(\d+)\s*W\s*\/\s*sqm/gi, '$1W/sqm');
    result = result.replace(/W\s*\/\s*m²/gi, 'W/m2');
    result = result.replace(/W\s*\/\s*m2/gi, 'W/m2');
    result = result.replace(/(\d)\s+(W\/)/gi, '$1$2');
    result = result.replace(/(\d)\s+(kW\/)/gi, '$1$2');
    result = result.replace(/(\d)\s+(Lux|lux|lm|cd)\b/gi, '$1 $2');
  } else {
    result = result.replace(/(\d+)\s*W\s*\/\s*m2/gi, '$1 W/m²');
    result = result.replace(/(\d+)\s*W\s*\/\s*m²/gi, '$1 W/m²');
    result = result.replace(/(\d+)\s*W\s*\/\s*sqm/gi, '$1 W/sqm');
    result = result.replace(/W\s*\/\s*m2/gi, 'W/m²');
  }
  return result;
}

function collapseWhitespace(text) {
  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^ +| +$/gm, '')
    .trim();
}

function stripRemainingLatex(text) {
  return text
    .replace(/\\[a-zA-Z]+\*?(\{[^}]*\})?/g, (match) => {
      const brace = match.match(/\{([^}]*)\}/);
      return brace ? brace[1] : '';
    })
    .replace(/[{}]/g, '');
}

function processCore(input, mode) {
  if (!input || !input.trim()) return '';

  let text = input;

  text = removeMathDelimiters(text);
  text = expandTextCommands(text);
  text = expandFractions(text);
  text = replaceLatexSymbols(text);
  text = expandScripts(text, mode);
  text = cleanBackslashes(text);
  text = stripRemainingLatex(text);
  text = normalizeUnits(text, mode);

  if (mode === 'basic') {
    text = text.replace(/²/g, '2');
    text = text.replace(/³/g, '3');
    text = text.replace(/¹/g, '1');
    text = text.replace(/⁰/g, '0');
    text = text.replace(/⁴/g, '4');
    text = text.replace(/⁵/g, '5');
    text = text.replace(/⁶/g, '6');
    text = text.replace(/⁷/g, '7');
    text = text.replace(/⁸/g, '8');
    text = text.replace(/⁹/g, '9');
    text = text.replace(/[^\x00-\x7F]/g, (ch) => {
      const asciiMap = {
        '×': 'x', '·': '.', '÷': '/', '±': '+/-', '≤': '<=', '≥': '>=',
        '≠': '!=', '≈': '~', '°': ' deg', '→': '->', '←': '<-',
        '…': '...', '–': '-', '—': '-', '•': '*', 'μ': 'u', 'Ω': 'Ohm',
        'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta',
        'π': 'pi', 'λ': 'lambda', 'θ': 'theta', 'σ': 'sigma',
      };
      return asciiMap[ch] ?? '';
    });
    text = text.replace(/(\d)\s+(W\/|kW\/)/gi, '$1$2');
  }

  text = collapseWhitespace(text);
  return text;
}

function toMarkdown(input) {
  const core = processCore(input, 'md');
  if (!core) return '';

  let md = core.replace(/^([A-Z][A-Za-z0-9\s\-]+):/gm, '**$1:**');
  md = md.replace(/(\d+)\s*W\/m²/g, '$1 W/m²');
  md = md.replace(/(\d+)\s*to\s*(\d+)\s*W\/m²/g, '$1 to $2 W/m²');

  return md;
}

function toRich(input) {
  const core = processCore(input, 'rich');
  if (!core) return '';

  let rich = core;
  rich = rich.replace(/(\d)\s*-\s*(\d)/g, '$1–$2');
  rich = rich.replace(/\s-\s/g, ' – ');
  rich = rich.replace(/(\d)(W\/m²)/g, '$1 $2');
  rich = rich.replace(/(\d)(Lux)/gi, '$1 $2');
  rich = rich.replace(/(\d)(lm)\b/gi, '$1 $2');
  rich = rich.replace(/(\d+\s*W\/m²)\s+to\s+(\d+\s*W\/m²)/gi, '$1 to $2');

  return collapseWhitespace(rich);
}

function toBasic(input) {
  return processCore(input, 'basic');
}

function convertAll(input) {
  return {
    basic: toBasic(input),
    markdown: toMarkdown(input),
    rich: toRich(input),
  };
}

if (typeof window !== 'undefined') {
  window.GeminiStripper = { convertAll, toBasic, toMarkdown, toRich };
}
