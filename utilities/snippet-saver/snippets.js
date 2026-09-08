/**
 * Snippet Saver — localStorage-backed snippet manager with rich text.
 */

const STORAGE_KEY = 'webapp-utility-snippets';

const state = {
  snippets: [],
  search: '',
  activeTags: new Set(),
  editingId: null,
};

// ── Storage ──

function loadSnippets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.snippets = raw ? JSON.parse(raw) : [];
  } catch {
    state.snippets = [];
  }
}

function saveSnippets() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.snippets));
}

function generateId() {
  return crypto.randomUUID?.() ?? `snip-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ── Tags ──

function parseTags(input) {
  if (!input || !input.trim()) return [];
  return [...new Set(
    input.split(',')
      .map((t) => t.trim())
      .filter(Boolean)
  )];
}

function getAllTags() {
  const tags = new Set();
  state.snippets.forEach((s) => s.tags.forEach((t) => tags.add(t)));
  return [...tags].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

function normalizeTag(tag) {
  return tag.toLowerCase();
}

// ── HTML helpers ──

function htmlToPlain(html) {
  const div = document.createElement('div');
  div.innerHTML = html || '';
  return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim();
}

function truncateHtml(html, maxLen = 200) {
  const plain = htmlToPlain(html);
  if (plain.length <= maxLen) return plain;
  return plain.slice(0, maxLen).trimEnd() + '…';
}

function sanitizeHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html || '';
  div.querySelectorAll('script, style, iframe, object, embed').forEach((el) => el.remove());
  return div.innerHTML;
}

/** Strip Outlook/Word spacing so single-spaced lines match email editor. */
function normalizeOutlookSpacing(html) {
  const div = document.createElement('div');
  div.innerHTML = sanitizeHtml(html);

  const spacingProps = [
    'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'line-height', 'mso-margin-top-alt', 'mso-margin-bottom-alt',
  ];

  div.querySelectorAll('[style]').forEach((el) => {
    spacingProps.forEach((prop) => el.style.removeProperty(prop));
    if (!el.getAttribute('style')?.trim()) el.removeAttribute('style');
  });

  div.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6').forEach((el) => {
    el.style.margin = '0';
    el.style.lineHeight = 'normal';
    el.classList.remove('MsoNormal', 'MsoBodyText', 'MsoListParagraph');
  });

  return div.innerHTML;
}

// ── Clipboard ──

async function copyRich(html, plain) {
  const cleanHtml = normalizeOutlookSpacing(html);
  const text = plain ?? htmlToPlain(cleanHtml);

  if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    const htmlBlob = new Blob([cleanHtml], { type: 'text/html' });
    const textBlob = new Blob([text], { type: 'text/plain' });
    await navigator.clipboard.write([
      new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob }),
    ]);
    return;
  }

  await navigator.clipboard.writeText(text);
}

async function pasteIntoEditor(editorEl) {
  if (!navigator.clipboard?.read && !navigator.clipboard?.readText) {
    throw new Error('Clipboard unavailable');
  }

  editorEl.focus();

  if (navigator.clipboard.read) {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        if (item.types.includes('text/html')) {
          const blob = await item.getType('text/html');
          const html = await blob.text();
          document.execCommand('insertHTML', false, normalizeOutlookSpacing(html));
          return;
        }
      }
    } catch {
      /* fall through to plain text */
    }
  }

  const text = await navigator.clipboard.readText();
  document.execCommand('insertText', false, text);
}

// ── Filter / search ──

function getFilteredSnippets() {
  let list = [...state.snippets];

  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter((s) => {
      const inName = s.name.toLowerCase().includes(q);
      const inTags = s.tags.some((t) => t.toLowerCase().includes(q));
      const inContent = htmlToPlain(s.contentHtml).toLowerCase().includes(q);
      return inName || inTags || inContent;
    });
  }

  if (state.activeTags.size > 0) {
    list = list.filter((s) =>
      [...state.activeTags].every((filterTag) =>
        s.tags.some((t) => normalizeTag(t) === normalizeTag(filterTag))
      )
    );
  }

  return list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

// ── CRUD ──

function createSnippet({ name, tags, contentHtml }) {
  const now = new Date().toISOString();
  const snippet = {
    id: generateId(),
    name: name.trim() || 'Untitled Snippet',
    tags,
    contentHtml: normalizeOutlookSpacing(contentHtml),
    createdAt: now,
    updatedAt: now,
  };
  state.snippets.unshift(snippet);
  saveSnippets();
  return snippet;
}

function updateSnippet(id, { name, tags, contentHtml }) {
  const idx = state.snippets.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  state.snippets[idx] = {
    ...state.snippets[idx],
    name: name.trim() || 'Untitled Snippet',
    tags,
    contentHtml: normalizeOutlookSpacing(contentHtml),
    updatedAt: new Date().toISOString(),
  };
  saveSnippets();
  return state.snippets[idx];
}

function deleteSnippet(id) {
  state.snippets = state.snippets.filter((s) => s.id !== id);
  saveSnippets();
}

// ── UI helpers ──

let toastTimer;

function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = 'toast show' + (isError ? ' toast--error' : '');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ── Render ──

function renderTagFilters() {
  const container = document.getElementById('tag-filters');
  const tags = getAllTags();

  if (tags.length === 0) {
    container.innerHTML = '';
    container.style.display = 'none';
    return;
  }

  container.style.display = 'flex';
  const allActive = state.activeTags.size === 0;

  let html = `<button type="button" class="tag-pill${allActive ? ' active' : ''}" data-tag="">All</button>`;
  tags.forEach((tag) => {
    const active = state.activeTags.has(tag);
    html += `<button type="button" class="tag-pill${active ? ' active' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
  });

  container.innerHTML = html;

  container.querySelectorAll('.tag-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const tag = pill.dataset.tag;
      if (!tag) {
        state.activeTags.clear();
      } else if (state.activeTags.has(tag)) {
        state.activeTags.delete(tag);
      } else {
        state.activeTags.add(tag);
      }
      render();
    });
  });
}

function renderSnippetList() {
  const grid = document.getElementById('snippet-grid');
  const stats = document.getElementById('stats-bar');
  const filtered = getFilteredSnippets();
  const total = state.snippets.length;

  stats.textContent = total === 0
    ? 'No snippets saved yet'
    : `Showing ${filtered.length} of ${total} snippet${total !== 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p>${total === 0 ? 'Create your first snippet to get started.' : 'No snippets match your search or filters.'}</p>
        ${total === 0 ? '<button type="button" class="btn btn--primary" id="empty-new-btn">+ New Snippet</button>' : ''}
      </div>
    `;
    document.getElementById('empty-new-btn')?.addEventListener('click', () => openEditor());
    return;
  }

  grid.innerHTML = filtered.map((s) => {
    const tagHtml = s.tags.length
      ? s.tags.map((t) => `<span class="tag-pill tag-pill--snippet">${escapeHtml(t)}</span>`).join('')
      : '<span class="tag-pill tag-pill--snippet" style="opacity:0.5">no tags</span>';

    return `
      <article class="snippet-card" data-id="${s.id}">
        <div class="snippet-card__body" title="Click to copy formatted text">
          <div class="snippet-card__name">${escapeHtml(s.name)}</div>
          <div class="snippet-card__tags">${tagHtml}</div>
          <div class="snippet-card__preview">${s.contentHtml || '<em>Empty snippet</em>'}</div>
        </div>
        <div class="snippet-card__actions">
          <button type="button" class="btn btn--secondary btn-copy-raw" data-id="${s.id}">Copy Raw</button>
          <button type="button" class="btn btn--secondary btn-edit" data-id="${s.id}">Edit</button>
          <button type="button" class="btn btn--secondary btn-delete" data-id="${s.id}">Delete</button>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.snippet-card__body').forEach((body) => {
    body.addEventListener('click', async () => {
      const id = body.closest('.snippet-card').dataset.id;
      const snippet = state.snippets.find((s) => s.id === id);
      if (!snippet) return;
      try {
        await copyRich(snippet.contentHtml);
        showToast(`Copied "${snippet.name}" (formatted)`);
      } catch {
        showToast('Copy failed — check clipboard permissions', true);
      }
    });
  });

  grid.querySelectorAll('.btn-copy-raw').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const snippet = state.snippets.find((s) => s.id === btn.dataset.id);
      if (!snippet) return;
      try {
        await navigator.clipboard.writeText(htmlToPlain(snippet.contentHtml));
        showToast(`Copied "${snippet.name}" (raw text)`);
      } catch {
        showToast('Copy failed', true);
      }
    });
  });

  grid.querySelectorAll('.btn-edit').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditor(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const snippet = state.snippets.find((s) => s.id === btn.dataset.id);
      if (!snippet) return;
      if (confirm(`Delete "${snippet.name}"?`)) {
        deleteSnippet(snippet.id);
        render();
        showToast('Snippet deleted');
      }
    });
  });
}

function render() {
  renderTagFilters();
  renderSnippetList();
}

// ── Editor modal ──

const modal = () => document.getElementById('editor-modal');
const editorEl = () => document.getElementById('rte-editor');

function openEditor(id = null) {
  state.editingId = id;
  const snippet = id ? state.snippets.find((s) => s.id === id) : null;

  document.getElementById('editor-title').textContent = snippet ? 'Edit Snippet' : 'New Snippet';
  document.getElementById('snippet-name').value = snippet?.name ?? '';
  document.getElementById('snippet-tags').value = snippet?.tags?.join(', ') ?? '';
  editorEl().innerHTML = snippet?.contentHtml ?? '';

  const deleteBtn = document.getElementById('btn-delete-snippet');
  deleteBtn.style.display = snippet ? 'inline-flex' : 'none';

  modal().classList.add('open');
  document.getElementById('snippet-name').focus();
}

function closeEditor() {
  state.editingId = null;
  modal().classList.remove('open');
}

function saveEditor() {
  const name = document.getElementById('snippet-name').value;
  const tags = parseTags(document.getElementById('snippet-tags').value);
  const contentHtml = normalizeOutlookSpacing(editorEl().innerHTML);

  if (!htmlToPlain(contentHtml) && !name.trim()) {
    showToast('Add a name or some content before saving', true);
    return;
  }

  if (state.editingId) {
    updateSnippet(state.editingId, { name, tags, contentHtml });
    showToast('Snippet updated');
  } else {
    createSnippet({ name, tags, contentHtml });
    showToast('Snippet saved');
  }

  closeEditor();
  render();
}

function initEditorToolbar() {
  const toolbar = document.getElementById('rte-toolbar');

  const commands = [
    { cmd: 'bold', label: 'B', title: 'Bold' },
    { cmd: 'italic', label: 'I', title: 'Italic' },
    { cmd: 'underline', label: 'U', title: 'Underline' },
    { cmd: 'strikeThrough', label: 'S', title: 'Strikethrough' },
    { cmd: 'insertUnorderedList', label: '• List', title: 'Bullet list' },
    { cmd: 'insertOrderedList', label: '1. List', title: 'Numbered list' },
    { cmd: 'formatBlock', arg: 'h3', label: 'H', title: 'Heading' },
    { cmd: 'removeFormat', label: '✕', title: 'Clear formatting' },
  ];

  commands.forEach(({ cmd, arg, label, title }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rte-btn';
    btn.title = title;
    btn.textContent = label;
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      editorEl().focus();
      if (cmd === 'formatBlock') {
        document.execCommand(cmd, false, arg);
      } else {
        document.execCommand(cmd, false, null);
      }
    });
    toolbar.appendChild(btn);
  });
}

function init() {
  loadSnippets();

  document.getElementById('btn-new-snippet').addEventListener('click', () => openEditor());

  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderSnippetList();
  });

  document.getElementById('btn-save-snippet').addEventListener('click', saveEditor);
  document.getElementById('btn-cancel-editor').addEventListener('click', closeEditor);
  document.getElementById('btn-close-modal').addEventListener('click', closeEditor);

  document.getElementById('btn-paste-editor').addEventListener('click', async () => {
    try {
      await pasteIntoEditor(editorEl());
      showToast('Pasted from clipboard');
    } catch {
      showToast('Could not paste — use Ctrl+V or run via start.bat', true);
      editorEl().focus();
    }
  });

  document.getElementById('btn-delete-snippet').addEventListener('click', () => {
    if (!state.editingId) return;
    const snippet = state.snippets.find((s) => s.id === state.editingId);
    if (!snippet) return;
    if (confirm(`Delete "${snippet.name}"?`)) {
      deleteSnippet(snippet.id);
      closeEditor();
      render();
      showToast('Snippet deleted');
    }
  });

  modal().addEventListener('click', (e) => {
    if (e.target === modal()) closeEditor();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal().classList.contains('open')) {
      closeEditor();
    }
  });

  editorEl().addEventListener('paste', (e) => {
    const html = e.clipboardData?.getData('text/html');
    if (html) {
      e.preventDefault();
      document.execCommand('insertHTML', false, normalizeOutlookSpacing(html));
    }
  });

  initEditorToolbar();
  render();
}

document.addEventListener('DOMContentLoaded', init);
