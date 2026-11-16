/**
 * Rephraser — client-side text rephrasing via Transformers.js (FLAN-T5).
 * Lazy-loads model on first use; singleton pipeline instance.
 */

const TRANSFORMERS_CDN =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0';

const MODEL_PRIMARY = 'Xenova/flan-t5-base';
const MODEL_FALLBACK = 'Xenova/flan-t5-small';

/** @type {number} Rough char cap — FLAN-T5 context ~512 tokens */
const MAX_INPUT_CHARS = 2000;

/** Shared grammar pass — runs before tone modes (except Grammar Check-only). */
const GRAMMAR_INSTRUCTION =
  'Fix all grammar, spelling, punctuation, and missing words in this text. ' +
  'Add missing articles such as a, an, and the. ' +
  'Do not remove any information. Do not shorten. ' +
  'Output only the corrected text: ';

export const TONE_MODES = [
  {
    id: 'polite',
    label: 'Polite',
    instruction:
      'Rewrite the text below to sound courteous and polite in a professional email. ' +
      'Keep every detail and the full meaning. Do not shorten. ' +
      'Use correct articles (the/a). Output only the rewritten text: ',
    sample: true,
  },
  {
    id: 'professional',
    label: 'Professional',
    instruction:
      'Rewrite the text below into clear, professional business English. ' +
      'Keep every detail and the full meaning. Do not shorten. ' +
      'Fix any grammar issues. Output only the rewritten text: ',
    sample: false,
  },
  {
    id: 'grammar',
    label: 'Grammar Check',
    instruction: GRAMMAR_INSTRUCTION,
    sample: false,
    grammarOnly: true,
  },
  {
    id: 'casual',
    label: 'Casual',
    instruction:
      'Rewrite the text below in casual, informal English, like a quick message to a friend at work. ' +
      'Keep every detail. Do not shorten. You may use contractions. ' +
      'Output only the rewritten text: ',
    sample: true,
    temperature: 0.65,
  },
  {
    id: 'semi-casual',
    label: 'Semi-Casual',
    instruction:
      'Rewrite the text below in warm, conversational, natural English suitable for a friendly work email. ' +
      'Keep every detail. Do not shorten. Stay professional but approachable. ' +
      'Output only the rewritten text: ',
    sample: true,
    temperature: 0.45,
  },
  {
    id: 'legal',
    label: 'Legal',
    instruction:
      'Rewrite the text below using formal, precise legal terminology. ' +
      'Keep every detail and the full meaning. Do not shorten. ' +
      'Output only the rewritten text: ',
    sample: false,
  },
];

/** @type {{ pipe: object, modelId: string } | null} */
let generatorRef = null;

/** @type {Promise<{ pipe: object, modelId: string }> | null} */
let loadPromise = null;

/**
 * @param {(info: object) => void} [onProgress]
 */
async function createGenerator(onProgress) {
  const { pipeline, env } = await import(TRANSFORMERS_CDN);
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const models = [MODEL_PRIMARY, MODEL_FALLBACK];
  let lastError = null;

  for (let i = 0; i < models.length; i++) {
    const modelId = models[i];
    if (i > 0) {
      onProgress?.({
        status: 'fallback',
        message: 'Loading smaller model (flan-t5-small)…',
        progress: 0,
      });
    }

    try {
      const pipe = await pipeline('text2text-generation', modelId, {
        device: 'auto',
        progress_callback: onProgress,
      });
      return { pipe, modelId };
    } catch (err) {
      lastError = err;
      console.warn(`Rephraser: failed to load ${modelId}`, err);
    }
  }

  throw lastError || new Error('Could not load rephrasing model.');
}

/**
 * Lazy singleton — loads on first call only.
 * @param {(info: object) => void} [onProgress]
 */
export function getGenerator(onProgress) {
  if (generatorRef) {
    return Promise.resolve(generatorRef);
  }

  if (!loadPromise) {
    loadPromise = createGenerator(onProgress)
      .then((ref) => {
        generatorRef = ref;
        return ref;
      })
      .catch((err) => {
        loadPromise = null;
        throw err;
      });
  }

  return loadPromise;
}

/**
 * Rule-based fixes for common email/document phrases before model inference.
 * @param {string} text
 */
function preprocessCommonGrammar(text) {
  let out = text;

  const docNoun =
    '(?:document|file|report|letter|copy|version|drawing|plan|schedule|invoice|quotation)s?';
  const docAdj =
    '(?:revised|updated|amended|signed|final|draft|enclosed|requested|approved)';

  out = out.replace(
    new RegExp(
      `\\b(find|see|refer to)\\s+attached\\s+(?!(?:the|a|an)\\s+)(${docAdj}\\s+${docNoun}|${docNoun})\\b`,
      'gi'
    ),
    '$1 attached the $2'
  );

  out = out.replace(
    new RegExp(
      `\\battached\\s+(?!(?:the|a|an)\\s+)(${docAdj}\\s+${docNoun})\\b`,
      'gi'
    ),
    'attached the $1'
  );

  out = out.replace(
    /\b(a|an|the)\s+an\b/gi,
    'an'
  );

  return out;
}

/**
 * Split into processable units without merging sentences.
 * @param {string} text
 */
function splitUnits(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];

  if (trimmed.includes('\n')) {
    return trimmed
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  const sentences = trimmed.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g);
  if (sentences && sentences.length > 1) {
    return sentences.map((s) => s.trim()).filter(Boolean);
  }

  return [trimmed];
}

/**
 * @param {object} result
 */
function extractGeneratedText(result) {
  return (
    result?.[0]?.generated_text?.trim() ||
    result?.generated_text?.trim() ||
    ''
  );
}

/**
 * @param {string} text
 */
function tokenBudget(text) {
  return Math.min(512, Math.max(128, Math.ceil(text.length * 1.8) + 48));
}

/**
 * @param {object} pipe
 * @param {string} instruction
 * @param {string} text
 * @param {{ sample?: boolean, temperature?: number }} [toneOpts]
 */
async function runGeneration(pipe, instruction, text, toneOpts = {}) {
  const prompt = instruction + text;
  const maxNew = tokenBudget(text);

  const opts = {
    max_new_tokens: maxNew,
    num_beams: toneOpts.sample ? 1 : 4,
    do_sample: Boolean(toneOpts.sample),
    early_stopping: true,
  };

  if (toneOpts.sample && toneOpts.temperature != null) {
    opts.temperature = toneOpts.temperature;
  }

  const result = await pipe(prompt, opts);
  return extractGeneratedText(result);
}

/**
 * Retry when FLAN-T5 over-summarizes.
 * @param {object} pipe
 * @param {string} instruction
 * @param {string} text
 * @param {{ sample?: boolean, temperature?: number }} [toneOpts]
 */
async function generateWithGuard(pipe, instruction, text, toneOpts = {}) {
  let output = await runGeneration(pipe, instruction, text, toneOpts);

  const minLen = Math.max(12, Math.floor(text.length * 0.55));
  if (text.length > 24 && output.length < minLen) {
    const strict =
      'Keep the same length and every detail. Do not summarize. ' + instruction;
    const retry = await runGeneration(pipe, strict, text, {
      ...toneOpts,
      sample: false,
    });
    if (retry.length > output.length) {
      output = retry;
    }
  }

  return output;
}

/**
 * @param {object} pipe
 * @param {string} instruction
 * @param {string} text
 * @param {{ sample?: boolean, temperature?: number, grammarOnly?: boolean }} tone
 * @param {(msg: string) => void} [onPhase]
 */
async function processText(pipe, instruction, text, tone, onPhase) {
  const units = splitUnits(text);
  const outputs = [];

  for (let i = 0; i < units.length; i++) {
    const unit = preprocessCommonGrammar(units[i]);
    const label =
      units.length > 1 ? ` (${i + 1}/${units.length})` : '';

    if (!tone.grammarOnly) {
      onPhase?.(`Correcting grammar${label}…`);
      const corrected = await generateWithGuard(
        pipe,
        GRAMMAR_INSTRUCTION,
        unit,
        { sample: false }
      );
      const grammarBase = corrected || unit;

      onPhase?.(`Applying ${tone.label.toLowerCase()} tone${label}…`);
      const rewritten = await generateWithGuard(pipe, instruction, grammarBase, {
        sample: tone.sample,
        temperature: tone.temperature,
      });
      outputs.push(rewritten || grammarBase);
    } else {
      onPhase?.(
        units.length > 1
          ? `Checking grammar${label}…`
          : 'Checking grammar…'
      );
      const corrected = await generateWithGuard(pipe, instruction, unit, {
        sample: false,
      });
      outputs.push(corrected || unit);
    }
  }

  const joined = text.includes('\n')
    ? outputs.join('\n')
    : outputs.join(' ');

  return joined.trim();
}

/**
 * @param {string} text
 * @param {string} toneId
 * @param {(info: object) => void} [onProgress]
 * @param {(msg: string) => void} [onPhase]
 */
export async function rephraseText(text, toneId, onProgress, onPhase) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    throw new Error('Enter some text to rephrase.');
  }
  if (trimmed.length > MAX_INPUT_CHARS) {
    throw new Error(
      `Text is too long (${trimmed.length} chars). Please limit to ${MAX_INPUT_CHARS} characters.`
    );
  }

  const tone =
    TONE_MODES.find((t) => t.id === toneId) ||
    TONE_MODES.find((t) => t.id === 'professional');

  const run = async (pipe, modelId) => {
    const output = await processText(
      pipe,
      tone.instruction,
      trimmed,
      tone,
      onPhase
    );

    if (!output) {
      throw new Error(
        'Model returned empty output. Try shorter text or another tone.'
      );
    }

    return { output, modelId, tone: tone.label };
  };

  try {
    const { pipe, modelId } = await getGenerator(onProgress);
    return await run(pipe, modelId);
  } catch (err) {
    if (generatorRef?.modelId === MODEL_PRIMARY) {
      generatorRef = null;
      loadPromise = null;
      const { pipe: smallPipe, modelId: smallId } =
        await getGenerator(onProgress);
      return await run(smallPipe, smallId);
    }
    throw err;
  }
}

export function formatProgressMessage(info) {
  if (!info) return '';
  if (info.status === 'fallback') return info.message || 'Trying smaller model…';
  if (info.status === 'ready') return 'Model ready.';
  if (info.status === 'progress_total' && typeof info.progress === 'number') {
    return `Downloading model weights (first time only)… ${Math.round(info.progress)}%`;
  }
  if (info.status === 'progress' && typeof info.progress === 'number') {
    const file = info.file ? ` — ${info.file}` : '';
    return `Downloading${file}… ${Math.round(info.progress)}%`;
  }
  if (info.status === 'initiate') return 'Preparing model…';
  if (info.status === 'done') return 'Finalizing model…';
  return 'Loading AI model…';
}
