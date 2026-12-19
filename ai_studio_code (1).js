// ==UserScript==
// @name         Google AI Studio - General Formatting Fixer & Ideal Settings
// @namespace    https://aistudio.google.com/
// @version      2.5.0
// @description  Works on both new Bubbles & Classic AI Studio layouts. Fixes ,,,./[] citations, mobile tables, overflow, spacing/headings, $ currency LaTeX, ~ strikethroughs, auto-switches to Gemini Helium, and applies ideal settings when Run Settings is open.
// @match        https://aistudio.google.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  // =========================================================================
  // 1. CONFIG & PERSISTENT SETTINGS (Configurable via Violentmonkey Menu)
  // =========================================================================
  const STORE_PREFIX = 'ais_fmt_v2_';
  const DEFAULTS = {
    // 'clean-keep-sources' | 'clean-all' | 'native-fix-commas'
    citationMode: 'clean-keep-sources',
    generalFormatting: true,
    fixCurrencyLatex: true,
    fixStrikethrough: true,
    restoreTildes: true,
    fixRawMarkdown: true,
    autoSettings: true,
    targetModel: 'gemini-helium', // 'gemini-helium' | 'skip'
    thinkingLevel: 'xhigh',       // 'xhigh' | 'high' | 'medium' | 'low' | 'minimal' | 'skip'
    enableGrounding: true,
    enableUrlContext: true,
    enableCodeExec: true,
    mediaResolution: 'High',      // 'High' | 'Medium' | 'Low' | 'skip'
  };

  function getCfg(key) {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(key, DEFAULTS[key]);
      const raw = localStorage.getItem(STORE_PREFIX + key);
      return raw === null ? DEFAULTS[key] : JSON.parse(raw);
    } catch {
      return DEFAULTS[key];
    }
  }

  function setCfg(key, val) {
    try {
      if (typeof GM_setValue === 'function') GM_setValue(key, val);
      else localStorage.setItem(STORE_PREFIX + key, JSON.stringify(val));
    } catch { /* ignore */ }
  }

  const state = {};
  for (const k of Object.keys(DEFAULTS)) state[k] = getCfg(k);

  // Instant redirect on fresh load of /prompts/new_chat without ?model=
  function maybeRedirectNewChatToTargetModel() {
    if (!state.autoSettings || !state.targetModel || state.targetModel === 'skip') return false;
    try {
      const url = new URL(location.href);
      if (!/^\/(?:app\/)?prompts\/new_chat\/?$/i.test(url.pathname)) return false;
      if (url.searchParams.has('model')) return false;

      const GUARD_KEY = 'ais_fmt_model_redir_ts';
      const lastTs = Number(sessionStorage.getItem(GUARD_KEY) || 0);
      if (lastTs && Date.now() - lastTs < 10000) return false;

      sessionStorage.setItem(GUARD_KEY, String(Date.now()));
      url.searchParams.set('model', state.targetModel.replace(/^models\//i, ''));
      location.replace(url.toString());
      return true;
    } catch {
      return false;
    }
  }

  if (maybeRedirectNewChatToTargetModel()) return;

  // =========================================================================
  // 2. TRUSTED-TYPES-SAFE CSS (Works on Bubbles + Classic Layouts)
  // =========================================================================
  const MODEL_SCOPE =
    'ms-chat-turn:not(.user):not([data-turn-role="user" i]):not(:has(.user-prompt-container, .chat-turn-container.user, [data-turn-role="user" i]))';

  const CSS = `
    /* --- Prevent flex/grid mobile horizontal blowout --- */
    html.ais-fmt-polish ${MODEL_SCOPE},
    html.ais-fmt-polish ${MODEL_SCOPE} .chat-turn-container,
    html.ais-fmt-polish ${MODEL_SCOPE} .turn-content,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-prompt-chunk,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-text-chunk,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk),
    html.ais-fmt-polish ${MODEL_SCOPE} .markdown-wrapper {
      min-width: 0 !important;
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* --- General Formatting & Bubbles Layout Readability Polish --- */
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk),
    html.ais-fmt-polish ${MODEL_SCOPE} ms-text-chunk,
    html.ais-fmt-polish ${MODEL_SCOPE} .markdown-wrapper.v4-prose-markdown,
    html.ais-fmt-polish ${MODEL_SCOPE} .markdown-wrapper.compact-markdown,
    html.ais-fmt-polish .chat-turn-container.model .markdown-wrapper.v4-prose-markdown,
    html.ais-fmt-polish .chat-turn-container.model .markdown-wrapper.compact-markdown {
      overflow-wrap: break-word !important;
      letter-spacing: normal !important;
      line-height: 1.62 !important;
      user-select: text !important;
      -webkit-user-select: text !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) p {
      margin: 0 0 14px 0 !important;
      line-height: 1.62 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) p:last-child {
      margin-bottom: 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) strong,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) b {
      font-weight: 600 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) h1 {
      font-size: 21px !important;
      font-weight: 600 !important;
      line-height: 1.3 !important;
      margin: 20px 0 10px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) h2 {
      font-size: 18.5px !important;
      font-weight: 600 !important;
      line-height: 1.35 !important;
      margin: 18px 0 8px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) h3 {
      font-size: 16.5px !important;
      font-weight: 600 !important;
      line-height: 1.4 !important;
      margin: 16px 0 6px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) h4 {
      font-size: 15px !important;
      font-weight: 600 !important;
      line-height: 1.4 !important;
      margin: 14px 0 6px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) :is(h1, h2, h3, h4) > :not(code) {
      font-size: inherit !important;
      line-height: inherit !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ul,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ol {
      margin: 8px 0 14px 0 !important;
      padding-left: 1.45em !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ul ul,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ol ol,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ul ol,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) ol ul {
      margin: 6px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) li + li {
      margin-top: 6px !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) blockquote {
      margin: 12px 0 !important;
      padding: 10px 14px !important;
      border-left: 3px solid rgba(138, 180, 248, 0.7) !important;
      background: rgba(128, 128, 128, 0.1) !important;
      border-radius: 0 8px 8px 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) hr {
      border: none !important;
      border-top: 1px solid rgba(128, 128, 128, 0.25) !important;
      margin: 1.1em 0 !important;
    }

    /* Prevent long URLs and inline code from breaking mobile width */
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) a,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) :not(pre) > code,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) .inline-code {
      overflow-wrap: anywhere !important;
      word-break: break-word !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) :not(pre) > code,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) .inline-code {
      padding: 0.12em 0.36em !important;
      border-radius: 4px !important;
      background: rgba(128, 128, 128, 0.16) !important;
      font-size: 0.92em !important;
    }

    /* Scrollable code blocks & wide display math on mobile */
    html.ais-fmt-polish ${MODEL_SCOPE} pre,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-code-block,
    html.ais-fmt-polish ${MODEL_SCOPE} .katex-display,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-katex.display {
      max-width: 100% !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
    }

    /* Fix broken/unreadable Markdown tables on mobile */
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) .table-wrapper,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) .table-container {
      max-width: 100% !important;
      overflow-x: auto !important;
      min-width: 0 !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) table {
      display: block !important;
      width: max-content !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch !important;
      overscroll-behavior-x: contain !important;
      touch-action: pan-x pan-y !important;
      border-collapse: collapse !important;
      margin: 0.9em 0 !important;
      font-size: 0.93em !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) th,
    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) td {
      padding: 8px 11px !important;
      border: 1px solid rgba(128, 128, 128, 0.28) !important;
      text-align: left !important;
      vertical-align: top !important;
      min-width: 72px !important;
      max-width: 240px !important;
      overflow-wrap: break-word !important;
      word-break: normal !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) th {
      font-weight: 600 !important;
      background: rgba(128, 128, 128, 0.14) !important;
      white-space: normal !important;
    }

    html.ais-fmt-polish ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) tbody tr:nth-child(even) {
      background: rgba(128, 128, 128, 0.05) !important;
    }

    .ais-rescued-pre {
      margin: 0.8em 0;
      padding: 12px 14px;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(128, 128, 128, 0.25);
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.88em;
      line-height: 1.48;
      white-space: pre;
    }

    /* --- Strikethrough ~ Fix --- */
    html.ais-no-strike ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) del,
    html.ais-no-strike ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) s,
    html.ais-no-strike ${MODEL_SCOPE} ms-text-chunk del,
    html.ais-no-strike ${MODEL_SCOPE} ms-text-chunk s,
    html.ais-no-strike ${MODEL_SCOPE} .markdown-wrapper del,
    html.ais-no-strike ${MODEL_SCOPE} .markdown-wrapper s {
      text-decoration: none !important;
    }

    html.ais-no-strike del[data-ais-tilde="1"]::before,
    html.ais-no-strike del[data-ais-tilde="1"]::after,
    html.ais-no-strike s[data-ais-tilde="1"]::before,
    html.ais-no-strike s[data-ais-tilde="1"]::after {
      content: "~";
    }

    /* --- Currency $ LaTeX Fix --- */
    ms-katex[data-ais-currency-fixed="1"] > :not(.ais-currency-text),
    .ais-katex-hidden {
      display: none !important;
    }

    .ais-currency-text {
      font-family: inherit;
      font-size: inherit;
      line-height: inherit;
      white-space: pre-wrap;
    }

    /* --- Citations --- */
    html.ais-cit-hide-sources ms-grounding-sources,
    html.ais-cit-hide-sources ms-sources-carousel,
    html.ais-cit-hide-sources ms-search-entry-point,
    html.ais-cit-hide-sources .search-entry-point {
      display: none !important;
    }

    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) a[href*="grounding-api-redirect"],
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) a[href*="vertexaisearch.cloud.google.com"],
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) ms-grounding-chunk,
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) ms-citation,
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) ms-grounding-citation,
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) ms-source-chip,
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) [class*="citation" i],
    html.ais-cit-clean-inline ${MODEL_SCOPE} :is(ms-cmark-node:not(.user-chunk), ms-text-chunk) [class*="grounding-chip" i],
    html.ais-cit-clean-inline ${MODEL_SCOPE} ms-cmark-node:not(.user-chunk) button[aria-label*="source" i],
    [data-ais-hidden-cit="1"] {
      display: none !important;
    }

    /* --- Tiny status toast --- */
    .ais-toast {
      position: fixed;
      left: 50%;
      bottom: 84px;
      transform: translateX(-50%);
      z-index: 99999;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(32, 33, 36, 0.94);
      color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-size: 13px;
      pointer-events: none;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
    }
  `;

  let cssInjected = false;

  function injectCss() {
    if (cssInjected || document.getElementById('ais-fmt-style')) return;
    if (typeof GM_addStyle === 'function') {
      try {
        const el = GM_addStyle(CSS);
        if (el) el.id = 'ais-fmt-style';
        cssInjected = true;
        return;
      } catch { /* fallback below */ }
    }
    const target = document.head || document.documentElement;
    if (!target) return;
    const style = document.createElement('style');
    style.id = 'ais-fmt-style';
    style.textContent = CSS;
    target.appendChild(style);
    cssInjected = true;
  }

  function syncHtmlClasses() {
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle('ais-fmt-polish', !!state.generalFormatting);
    root.classList.toggle('ais-no-strike', !!state.fixStrikethrough);
    root.classList.toggle(
      'ais-cit-clean-inline',
      state.citationMode === 'clean-keep-sources' || state.citationMode === 'clean-all'
    );
    root.classList.toggle('ais-cit-hide-sources', state.citationMode === 'clean-all');
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'ais-toast';
    t.textContent = msg;
    document.body?.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  // =========================================================================
  // 3. VIOLENTMONKEY MENU
  // =========================================================================
  let menuIds = [];

  function clearMenu() {
    if (typeof GM_unregisterMenuCommand !== 'function') return;
    for (const id of menuIds) {
      try { GM_unregisterMenuCommand(id); } catch { /* ignore */ }
    }
    menuIds = [];
  }

  function registerMenus() {
    if (typeof GM_registerMenuCommand !== 'function') return;
    clearMenu();

    const modeLabels = {
      'clean-keep-sources': 'Clean Inline + Keep Sources',
      'clean-all': 'Clean Inline + Hide All',
      'native-fix-commas': 'Native Chips + Fix Commas',
    };

    const add = (label, fn) => {
      const id = GM_registerMenuCommand(label, fn);
      if (id !== undefined) menuIds.push(id);
    };

    add(`Citations: ${modeLabels[state.citationMode]}`, () => {
      const order = ['clean-keep-sources', 'clean-all', 'native-fix-commas'];
      const prev = state.citationMode;
      state.citationMode = order[(order.indexOf(prev) + 1) % order.length];
      setCfg('citationMode', state.citationMode);
      if (state.citationMode === 'native-fix-commas') {
        location.reload();
        return;
      }
      syncHtmlClasses();
      registerMenus();
      scanAllOnNextPass = true;
      processTurns(true);
    });

    add(`General Formatting Polish: ${state.generalFormatting ? 'ON' : 'OFF'}`, () => {
      state.generalFormatting = !state.generalFormatting;
      setCfg('generalFormatting', state.generalFormatting);
      syncHtmlClasses();
      registerMenus();
      if (state.generalFormatting) {
        scanAllOnNextPass = true;
        processTurns(true);
      }
    });

    add(`Fix $ Currency LaTeX: ${state.fixCurrencyLatex ? 'ON' : 'OFF'}`, () => {
      state.fixCurrencyLatex = !state.fixCurrencyLatex;
      setCfg('fixCurrencyLatex', state.fixCurrencyLatex);
      if (!state.fixCurrencyLatex) {
        location.reload();
        return;
      }
      registerMenus();
      scanAllOnNextPass = true;
      processTurns(true);
    });

    add(`Stop ~ Strikethrough: ${state.fixStrikethrough ? 'ON' : 'OFF'}`, () => {
      state.fixStrikethrough = !state.fixStrikethrough;
      setCfg('fixStrikethrough', state.fixStrikethrough);
      syncHtmlClasses();
      registerMenus();
      if (state.fixStrikethrough) {
        scanAllOnNextPass = true;
        processTurns(true);
      }
    });

    add(`Auto-Switch to Helium: ${state.targetModel === 'gemini-helium' ? 'ON' : 'OFF'}`, () => {
      state.targetModel = state.targetModel === 'gemini-helium' ? 'skip' : 'gemini-helium';
      setCfg('targetModel', state.targetModel);
      registerMenus();
      if (state.targetModel === 'gemini-helium') {
        manualModelPaths.delete(location.pathname);
        modelLockedPaths.delete(location.pathname);
        modelAttemptCounts.delete(location.pathname);
        if (state.autoSettings) applyIdealSettingsIfOpen(false);
      }
    });

    add(`Apply Ideal Settings When Open: ${state.autoSettings ? 'ON' : 'OFF'}`, () => {
      state.autoSettings = !state.autoSettings;
      setCfg('autoSettings', state.autoSettings);
      registerMenus();
      if (state.autoSettings) applyIdealSettingsIfOpen(false);
    });

    add('⚡ Apply Ideal Settings Now (If Open)', () => {
      applyIdealSettingsIfOpen(true);
    });
  }

  // =========================================================================
  // 4. SHARED HELPERS & BUBBLES/CLASSIC TURN DETECTION
  // =========================================================================
  const SKIP_SELECTOR =
    'pre, code, ms-code-block, ms-katex, .katex, textarea, input, [contenteditable="true"], .ais-currency-text, .ais-rescued-pre, script, style, svg, mat-icon, .material-symbols-outlined';
  const BLOCK_SELECTOR = 'p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6';
  const USER_CONTEXT_SELECTOR =
    '.user, .user-chunk, .user-prompt-container, .chat-turn-container.user, [data-turn-role="user" i], ms-prompt-box, textarea, input, [contenteditable="true"]';

  function isUserContext(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.matches(USER_CONTEXT_SELECTOR)) return true;
    if (el.closest(USER_CONTEXT_SELECTOR)) return true;
    if (
      el.matches('ms-chat-turn') &&
      el.querySelector('.user-prompt-container, .chat-turn-container.user, [data-turn-role="user" i]')
    ) {
      return true;
    }
    return false;
  }

  function getModelTurnContainers() {
    const turns = [...document.querySelectorAll('ms-chat-turn')];
    if (turns.length) {
      return turns.filter(
        (t) => !isUserContext(t) && !!t.querySelector('ms-cmark-node, ms-text-chunk, .markdown-wrapper')
      );
    }
    return [...document.querySelectorAll('ms-text-chunk, ms-cmark-node, .markdown-wrapper')].filter((el) => {
      if (isUserContext(el)) return false;
      return !el.parentElement?.closest('ms-text-chunk, ms-cmark-node, .markdown-wrapper');
    });
  }

  function isInlineStopBoundary(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    if (
      el.matches(
        'p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6, pre, div, section, article, ms-chat-turn, ms-text-chunk, .markdown-wrapper'
      )
    ) {
      return true;
    }
    if (
      el.tagName === 'MS-CMARK-NODE' &&
      el.querySelector('p, li, td, th, blockquote, h1, h2, h3, h4, h5, h6, ul, ol, table, pre, div')
    ) {
      return true;
    }
    return false;
  }

  function getFollowingText(el, maxChars = 24) {
    let text = '';
    let cur = el;
    while (cur && text.length < maxChars) {
      let next = cur.nextSibling;
      while (!next && cur.parentElement && !isInlineStopBoundary(cur.parentElement)) {
        cur = cur.parentElement;
        next = cur.nextSibling;
      }
      if (!next) break;
      if (next.nodeType === Node.TEXT_NODE) {
        text += next.nodeValue || '';
      } else if (next.nodeType === Node.ELEMENT_NODE) {
        if (next.getAttribute('data-ais-hidden-cit') !== '1' && next.style?.display !== 'none') {
          const walker = document.createTreeWalker(next, NodeFilter.SHOW_TEXT, {
            acceptNode(tn) {
              const p = tn.parentElement;
              if (!p) return NodeFilter.FILTER_REJECT;
              if (p.closest('[data-ais-hidden-cit="1"], ms-grounding-sources, ms-search-entry-point')) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            },
          });
          let n;
          while ((n = walker.nextNode()) && text.length < maxChars) {
            text += n.nodeValue || '';
          }
        }
      }
      cur = next;
    }
    return text.slice(0, maxChars);
  }

  function isTurnGenerating(turnEl) {
    const turnRoot = turnEl.closest('ms-chat-turn') || turnEl;
    if (
      turnRoot.querySelector(
        '.loading-indicator, .thinking-progress-indicator, mat-progress-bar, mat-spinner, [aria-busy="true"]'
      )
    ) {
      return true;
    }
    const stopBtn = document.querySelector(
      'button.stop-button, ms-run-button button[aria-label*="Stop" i], button[aria-label*="Stop generating" i], button[aria-label="Stop" i]:not([aria-label*="editing" i])'
    );
    if (stopBtn && !stopBtn.disabled) {
      const modelTurns = getModelTurnContainers();
      if (modelTurns.length && turnRoot === modelTurns[modelTurns.length - 1]) return true;
    }
    return false;
  }

  // =========================================================================
  // 5. FIX #1: CITATIONS, BRACKETS ([] / ][), COMMAS (,,,.), & SPACING
  // =========================================================================
  const INLINE_CIT_SELECTOR = [
    'a[href*="grounding-api-redirect"]',
    'a[href*="vertexaisearch.cloud.google.com"]',
    'ms-grounding-chunk',
    'ms-citation',
    'ms-grounding-citation',
    'ms-source-chip',
    '[class*="citation" i]',
    '[class*="grounding-chip" i]',
    'button[aria-label*="source" i]',
    'sup',
  ].join(', ');

  function isInlineCitationElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (
      el.closest(
        'pre, code, ms-code-block, ms-katex, .katex, ms-grounding-sources, ms-sources-carousel, ms-search-entry-point, .actions-container, .turn-footer'
      )
    ) {
      return false;
    }
    if (
      el.matches(
        'a[href*="grounding-api-redirect"], a[href*="vertexaisearch.cloud.google.com"], ms-grounding-chunk, ms-citation, ms-grounding-citation, ms-source-chip'
      )
    ) {
      return true;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (/\b(citation|grounding-chip|source-chip)\b/i.test(cls)) return true;
    if (
      el.tagName === 'BUTTON' &&
      el.closest('ms-cmark-node, sup') &&
      /source|citation/i.test(el.getAttribute('aria-label') || '')
    ) {
      return true;
    }
    if (
      el.tagName === 'SUP' &&
      (el.querySelector('a[href*="grounding"], a[href*="vertexaisearch"], button') ||
        /\bcitation|grounding\b/i.test(cls))
    ) {
      return true;
    }
    return false;
  }

  function hideCitationAndPureWrapper(citEl) {
    if (citEl.getAttribute('data-ais-hidden-cit') !== '1') {
      citEl.setAttribute('data-ais-hidden-cit', '1');
      citEl.style.setProperty('display', 'none', 'important');
    }

    let cur = citEl;
    while (
      cur.parentElement &&
      cur.parentElement.matches('span, sup, sub, small') &&
      !cur.parentElement.matches('ms-cmark-node, ms-text-chunk, .markdown-wrapper')
    ) {
      const parent = cur.parentElement;
      let hasForeign = false;
      for (const child of parent.childNodes) {
        if (child === cur) continue;
        if (child.nodeType === Node.TEXT_NODE) {
          if (!/^[\s,\[\]]*$/.test(child.nodeValue || '')) {
            hasForeign = true;
            break;
          }
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          if (
            child.getAttribute('data-ais-hidden-cit') !== '1' &&
            !isInlineCitationElement(child) &&
            child.style?.display !== 'none'
          ) {
            hasForeign = true;
            break;
          }
        }
      }
      if (hasForeign) break;
      parent.setAttribute('data-ais-hidden-cit', '1');
      parent.style.setProperty('display', 'none', 'important');
      cur = parent;
    }
  }

  function collectBlockTokens(block) {
    const tokens = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node === block) return NodeFilter.FILTER_SKIP;
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.getAttribute('data-ais-hidden-cit') === '1') {
            tokens.push({ type: 'cit', el: node });
            return NodeFilter.FILTER_REJECT;
          }
          if (
            node.matches(
              `${BLOCK_SELECTOR}, ul, ol, table, ms-grounding-sources, ms-sources-carousel, ms-search-entry-point`
            )
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          if (node.matches(SKIP_SELECTOR) || node.matches('img, br, hr')) {
            const text = node.tagName === 'BR' ? '\n' : (node.textContent || 'X');
            tokens.push({ type: 'el', text });
            return NodeFilter.FILTER_REJECT;
          }
          if (node.style && node.style.display === 'none') {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === Node.TEXT_NODE) {
        tokens.push({ type: 'text', node: n, val: n.nodeValue || '' });
      }
    }
    return tokens;
  }

  function cleanBlockPunctuation(block) {
    const tokens = collectBlockTokens(block);
    if (!tokens.length) return;

    // Step 1: Immediate bracket cleanup right next to hidden citations
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'cit') continue;

      let li = i - 1;
      while (li >= 0 && tokens[li].type === 'text' && tokens[li].val === '') li--;
      let ri = i + 1;
      while (ri < tokens.length && tokens[ri].type === 'text' && tokens[ri].val === '') ri++;

      if (li >= 0 && tokens[li].type === 'text') {
        tokens[li].val = tokens[li].val.replace(/(?:\]\[|\[[\s,]*)+$/, '');
      }
      if (ri < tokens.length && tokens[ri].type === 'text') {
        tokens[ri].val = tokens[ri].val.replace(/^(?:[\s,]*\]\[|[\s,]*\])+/, '');
      }
    }

    // Step 2: Clear separator text nodes sitting directly between two hidden citations
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type !== 'text' || !t.val || !/^[\s,\[\]]+$/.test(t.val)) continue;

      let li = i - 1;
      while (li >= 0 && tokens[li].type === 'text' && tokens[li].val === '') li--;
      let ri = i + 1;
      while (ri < tokens.length && tokens[ri].type === 'text' && tokens[ri].val === '') ri++;

      if (li >= 0 && ri < tokens.length && tokens[li].type === 'cit' && tokens[ri].type === 'cit') {
        t.val = '';
      }
    }

    // Step 3: Per-text-node comma clusters, orphaned [], and space-before-punctuation
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t.type !== 'text' || !t.val) continue;
      let v = t.val;

      if (v.includes(',')) {
        v = v.replace(/(\s*,+)+(?=\s*[.,;:?!])/g, '');
        v = v.replace(/(?:\s*,\s*){2,}$/, '');
        v = v.replace(/\s*,\s*(?:,\s*)+/g, ', ');
      }

      if (v.includes('[')) {
        v = v.replace(/(?<=\S)\[\s*(?:,\s*)*\]+(?=\s*[.,;:?!])/g, '');
        v = v.replace(/\[\s*(?:,\s*)+\]/g, '');
      }

      if (state.generalFormatting) {
        v = v.replace(/([A-Za-z0-9)"'”’\]%])\s+([.,;?!](?=\s|$|["'”’\]]))/g, '$1$2');
      }

      t.val = v;
    }

    // Step 4: Cross-node cleanup around citations & comma-only nodes before punctuation
    for (let i = tokens.length - 1; i >= 0; i--) {
      const t = tokens[i];
      if (t.type !== 'text' || !t.val) continue;

      let prevWasCit = false;
      let li = i - 1;
      while (li >= 0) {
        if (tokens[li].type === 'text' && tokens[li].val === '') { li--; continue; }
        if (tokens[li].type === 'cit') { prevWasCit = true; li--; continue; }
        break;
      }

      let nextIsCit = false;
      let ri = i + 1;
      while (ri < tokens.length) {
        if (tokens[ri].type === 'text' && tokens[ri].val === '') { ri++; continue; }
        if (tokens[ri].type === 'cit') { nextIsCit = true; ri++; continue; }
        break;
      }

      let nextSlice = '';
      let rj = i + 1;
      while (rj < tokens.length) {
        if (tokens[rj].type === 'cit' || (tokens[rj].type === 'text' && tokens[rj].val === '')) {
          rj++;
          continue;
        }
        if (tokens[rj].type === 'text') {
          const trimmed = tokens[rj].val.replace(/^\s+/, '');
          if (trimmed) { nextSlice = trimmed.slice(0, 4); break; }
          rj++;
          continue;
        }
        const elText = (tokens[rj].text || '').replace(/^\s+/, '');
        if (elText) { nextSlice = elText.slice(0, 4); break; }
        rj++;
      }

      const nextChar = nextSlice[0] || '';
      const isEllipsis = nextSlice.startsWith('..') || nextSlice.startsWith('…');

      if (/^[\s,]+$/.test(t.val) && t.val.includes(',')) {
        if (prevWasCit) {
          if (nextChar === '' || /^[.,;:?!,]/.test(nextChar)) {
            t.val = '';
          }
        } else if (/^[,;:?!]$/.test(nextChar) || (nextChar === '.' && !isEllipsis)) {
          t.val = '';
        }
      } else if (prevWasCit) {
        t.val = t.val.replace(/^(\s*,+)+(?=\s*[.,;:?!])/, '');
        if (
          li >= 0 &&
          tokens[li].type === 'text' &&
          /,\s*$/.test(tokens[li].val) &&
          /^\s*,/.test(t.val)
        ) {
          t.val = t.val.replace(/^\s*,+/, '');
        }
      }

      if ((prevWasCit || nextIsCit) && t.val) {
        if (!t.val.trim() && (nextChar === '' || /^[.,;:?!]/.test(nextChar))) {
          t.val = '';
        } else if (/\s+$/.test(t.val) && (nextChar === '' || /^[.,;:?!]/.test(nextChar))) {
          t.val = t.val.replace(/\s+$/, '');
        }
      }

      if (prevWasCit && t.val && li >= 0 && tokens[li].type === 'text' && /\s$/.test(tokens[li].val)) {
        if (/^\s+/.test(t.val)) {
          t.val = t.val.replace(/^\s+/, '');
        }
      }
    }

    for (const t of tokens) {
      if (t.type === 'text' && t.val !== t.node.nodeValue) {
        t.node.nodeValue = t.val;
      }
    }
  }

  function fixCitationsAndPunctuation(turnEl) {
    const rawChunks = turnEl.matches('ms-text-chunk, ms-cmark-node, .markdown-wrapper')
      ? [turnEl]
      : [...turnEl.querySelectorAll('ms-text-chunk, ms-cmark-node, .markdown-wrapper')];
    const topChunks = rawChunks.filter(
      (c) => !c.parentElement?.closest('ms-text-chunk, ms-cmark-node, .markdown-wrapper') || c === turnEl
    );
    const containers = topChunks.length ? topChunks : [turnEl];

    const shouldHideInline =
      state.citationMode === 'clean-keep-sources' || state.citationMode === 'clean-all';

    for (const chunk of containers) {
      if (shouldHideInline) {
        const candidates = chunk.querySelectorAll(INLINE_CIT_SELECTOR);
        for (const el of candidates) {
          if (isInlineCitationElement(el)) {
            hideCitationAndPureWrapper(el);
          }
        }
      }

      const blocks = [...chunk.querySelectorAll(BLOCK_SELECTOR)];
      if (blocks.length) {
        for (const b of blocks) {
          if (!b.closest('pre, ms-code-block, ms-grounding-sources, ms-sources-carousel, ms-search-entry-point')) {
            cleanBlockPunctuation(b);
          }
        }
      } else {
        cleanBlockPunctuation(chunk);
      }
    }
  }

  // =========================================================================
  // 6. FIX #2: CURRENCY ($) LATEX
  // =========================================================================
  function isLikelyCurrencyTex(rawTex, el) {
    if (!rawTex || rawTex.length > 300) return false;
    if (/[\\^_{}=<>]/.test(rawTex)) return false;
    if (!/^\s*[~≈]?\s*\d/.test(rawTex)) return false;

    if (
      /\b(to|and|or|vs|versus|while|whereas|then|per|for|from|in|of|at|on|by|with|is|was|are|were|the|a|an|about|around|nearly|over|under|plus|minus|million|billion|trillion|thousand|hundred|usd|eur|gbp|pkr|inr|cad|aud|month|year|day|week|hour|unit|share|each|fee|cost|price|revenue|profit|budget|total|worth|save|saved|paid|spent|earned|dollars|cents|euros|pounds|rupees)\b/i.test(
        rawTex
      )
    ) {
      return true;
    }

    const nextText = getFollowingText(el, 20);
    const endsWithSep = /(?:[-–—+(,;:/~≈→&|\s]|to)\s*$/i.test(rawTex);
    const hasSpaceAndLetters = /\s/.test(rawTex) && /[a-zA-Z]{2,}/.test(rawTex);
    return (endsWithSep || hasSpaceAndLetters) && /^\s*[~≈]?\s*\d/.test(nextText);
  }

  function fixCurrencyInTurn(turnEl) {
    if (!state.fixCurrencyLatex) return;
    const mathNodes = turnEl.querySelectorAll(
      'ms-katex:not([data-ais-currency-fixed="1"]), .katex:not([data-ais-currency-fixed="1"])'
    );

    for (const el of mathNodes) {
      if (el.closest('pre, code, ms-code-block')) continue;
      if (el.matches('.katex') && el.closest('ms-katex')) continue;
      if (el.matches('.katex-display, ms-katex.display') || el.querySelector('.katex-display')) continue;

      const ann = el.querySelector('annotation[encoding="application/x-tex"]');
      let rawTex = ann ? ann.textContent : '';
      if (!rawTex) {
        const errEl = el.matches('.katex-error') ? el : el.querySelector('.katex-error');
        if (errEl) rawTex = errEl.textContent || '';
      }
      if (!isLikelyCurrencyTex(rawTex, el)) continue;

      el.setAttribute('data-ais-currency-fixed', '1');
      const span = document.createElement('span');
      span.className = 'ais-currency-text';
      span.textContent = `$${rawTex}$`;

      if (el.tagName.toLowerCase() === 'ms-katex') {
        el.appendChild(span);
      } else {
        el.classList.add('ais-katex-hidden');
        el.parentNode?.insertBefore(span, el.nextSibling);
      }
    }
  }

  // =========================================================================
  // 7. FIX #3: TILDE (~) STRIKETHROUGH CUTTING
  // =========================================================================
  function fixStrikethroughInTurn(turnEl, allowReeval = false) {
    if (!state.fixStrikethrough || !state.restoreTildes) return;
    const sel = allowReeval
      ? 'del:not([data-ais-tilde="1"]), s:not([data-ais-tilde="1"])'
      : 'del:not([data-ais-tilde]), s:not([data-ais-tilde])';
    const dels = turnEl.querySelectorAll(sel);
    for (const del of dels) {
      if (del.closest('pre, code, ms-code-block')) continue;
      if (!del.closest('ms-cmark-node, ms-text-chunk, .markdown-wrapper')) continue;
      const txt = del.textContent || '';
      const startsNumeric = /^\s*(?:[$€£¥₹+~≈-]|\b(?:USD|EUR|GBP|PKR|INR|CAD|AUD)\b)?\s*\d/i.test(txt);
      const trailingSpaceBeforeNum =
        /\s$/.test(txt) &&
        /^\s*(?:[$€£¥₹+~≈-]|\b(?:USD|EUR|GBP|PKR|INR|CAD|AUD)\b)?\s*\d/i.test(getFollowingText(del, 16));
      del.setAttribute('data-ais-tilde', startsNumeric || trailingSpaceBeforeNum ? '1' : '0');
    }
  }

  // =========================================================================
  // 8. FIX #4: UNRENDERED INLINE **BOLD** / `CODE` & RAW MARKDOWN RESCUE
  // =========================================================================
  function appendInlineFormattedText(container, text) {
    const tokenRx =
      /(`[^`\n]{1,140}?`)|((?:^|(?<=[\s(\["'“‘—–-]))\*\*(?!\s)([^*\n]{1,220}?)(?<!\s)\*\*(?=$|[\s.,;:?!)\]"'”’—–-]))/g;
    let lastIdx = 0;
    let m;

    while ((m = tokenRx.exec(text)) !== null) {
      if (m.index > lastIdx) {
        container.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
      }
      if (m[1]) {
        const code = document.createElement('code');
        code.textContent = m[1].slice(1, -1);
        container.appendChild(code);
      } else if (m[3]) {
        const strong = document.createElement('strong');
        strong.textContent = m[3];
        container.appendChild(strong);
      }
      lastIdx = tokenRx.lastIndex;
    }

    if (lastIdx < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  }

  function fixUnrenderedInlineMarkdown(turnEl) {
    if (!state.generalFormatting || isTurnGenerating(turnEl)) return;

    const chunks = turnEl.matches('ms-cmark-node, ms-text-chunk, .markdown-wrapper')
      ? [turnEl]
      : [...turnEl.querySelectorAll('ms-cmark-node, ms-text-chunk, .markdown-wrapper')].filter(
          (c) => !c.parentElement?.closest('ms-cmark-node, ms-text-chunk, .markdown-wrapper')
        );

    for (const chunk of chunks) {
      const walker = document.createTreeWalker(chunk, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (
            p.closest(
              `${SKIP_SELECTOR}, strong, b, a, h1, h2, h3, h4, button, .actions-container, .turn-footer, ms-grounding-sources, ms-sources-carousel, ms-search-entry-point`
            )
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          const v = node.nodeValue || '';
          return v.includes('**') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
      });

      const targets = [];
      let n;
      while ((n = walker.nextNode())) targets.push(n);

      for (const tn of targets) {
        const v = tn.nodeValue;
        const testRx =
          /(^|[\s(\["'“‘—–-])\*\*(?!\s)([^*\n]{1,220}?)(?<!\s)\*\*(?=$|[\s.,;:?!)\]"'”’—–-])/;
        if (!testRx.test(v)) continue;

        const frag = document.createDocumentFragment();
        appendInlineFormattedText(frag, v);
        tn.parentNode?.replaceChild(frag, tn);
      }
    }
  }

  function extractRawLinesPreservingParagraphs(chunk) {
    const parts = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push(node.nodeValue || '');
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === 'BR') {
          parts.push('\n');
          return;
        }
        const isBlock = /^(P|DIV)$/.test(node.tagName);
        for (const c of node.childNodes) walk(c);
        if (isBlock) parts.push('\n');
      }
    };
    walk(chunk);
    return parts.join('');
  }

  function rescueRawMarkdownChunks(turnEl) {
    if (!state.generalFormatting || !state.fixRawMarkdown || isTurnGenerating(turnEl)) return;

    const chunks = turnEl.matches('ms-text-chunk:not([data-ais-rescued="1"])')
      ? [turnEl]
      : [...turnEl.querySelectorAll('ms-text-chunk:not([data-ais-rescued="1"])')];

    for (const chunk of chunks) {
      if (
        chunk.querySelector(
          'h1, h2, h3, h4, pre, ms-code-block, ul, ol, table, strong, ms-katex, ms-grounding-sources, ms-sources-carousel, ms-thought-chunk, button, a, svg, mat-icon'
        )
      ) {
        continue;
      }

      const raw = extractRawLinesPreservingParagraphs(chunk);
      if (raw.length < 300) continue;

      const hasHeadings = /^#{1,4}\s+\S/m.test(raw);
      const hasFences = /^```[\w-]*\s*$/m.test(raw);
      const hasBullets = /^\s*[-*]\s+\S/m.test(raw);
      if ((hasHeadings ? 1 : 0) + (hasFences ? 1 : 0) + (hasBullets ? 1 : 0) < 2) continue;

      chunk.setAttribute('data-ais-rescued', '1');
      const lines = raw.split(/\r?\n/);
      const frag = document.createDocumentFragment();

      let inCode = false;
      let codeLines = [];
      let listEl = null;

      const flushList = () => {
        if (listEl) {
          frag.appendChild(listEl);
          listEl = null;
        }
      };

      for (const line of lines) {
        if (/^```/.test(line.trim())) {
          flushList();
          if (!inCode) {
            inCode = true;
            codeLines = [];
          } else {
            const pre = document.createElement('pre');
            pre.className = 'ais-rescued-pre';
            const code = document.createElement('code');
            code.textContent = codeLines.join('\n');
            pre.appendChild(code);
            frag.appendChild(pre);
            inCode = false;
          }
          continue;
        }

        if (inCode) {
          codeLines.push(line);
          continue;
        }

        const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
        if (headingMatch) {
          flushList();
          const h = document.createElement(`h${headingMatch[1].length}`);
          appendInlineFormattedText(h, headingMatch[2]);
          frag.appendChild(h);
          continue;
        }

        const bulletMatch = line.match(/^\s*[-*]\s+(.+)$/);
        if (bulletMatch) {
          if (!listEl) listEl = document.createElement('ul');
          const li = document.createElement('li');
          appendInlineFormattedText(li, bulletMatch[1]);
          listEl.appendChild(li);
          continue;
        }

        flushList();
        if (!line.trim()) continue;
        const p = document.createElement('p');
        appendInlineFormattedText(p, line);
        frag.appendChild(p);
      }

      flushList();
      if (inCode && codeLines.length) {
        const pre = document.createElement('pre');
        pre.className = 'ais-rescued-pre';
        const code = document.createElement('code');
        code.textContent = codeLines.join('\n');
        pre.appendChild(code);
        frag.appendChild(pre);
      }

      chunk.textContent = '';
      chunk.appendChild(frag);
    }
  }

  // =========================================================================
  // 9. THROTTLED LIVE OBSERVER
  // =========================================================================
  let domThrottleTimer = null;
  let domSettleTimer = null;
  let isFixingDom = false;
  let observer = null;
  let scanAllOnNextPass = true;
  const dirtyTurns = new Set();

  function processTurns(includeSettledFixes) {
    if (isFixingDom) return;
    isFixingDom = true;
    try {
      injectCss();
      syncHtmlClasses();

      let targets;
      if (scanAllOnNextPass) {
        targets = getModelTurnContainers();
        scanAllOnNextPass = false;
        dirtyTurns.clear();
      } else {
        targets = [...dirtyTurns].filter((t) => t.isConnected && !isUserContext(t));
        dirtyTurns.clear();
      }

      for (const turn of targets) {
        fixCitationsAndPunctuation(turn);
        fixCurrencyInTurn(turn);
        fixStrikethroughInTurn(turn, includeSettledFixes);
        if (includeSettledFixes) {
          fixUnrenderedInlineMarkdown(turn);
          rescueRawMarkdownChunks(turn);
        }
      }
    } finally {
      if (observer) observer.takeRecords();
      isFixingDom = false;
    }
  }

  function scheduleDomFixes(targetTurns = []) {
    for (const t of targetTurns) dirtyTurns.add(t);

    if (!domThrottleTimer) {
      domThrottleTimer = setTimeout(() => {
        domThrottleTimer = null;
        processTurns(false);
      }, 65);
    }

    if (domSettleTimer) clearTimeout(domSettleTimer);
    domSettleTimer = setTimeout(() => {
      domSettleTimer = null;
      scanAllOnNextPass = true;
      processTurns(true);
    }, 280);
  }

  // =========================================================================
  // 10. IDEAL SETTINGS & MODEL SWITCHER (ONLY RUNS WHEN RUN SETTINGS IS OPEN)
  // =========================================================================
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  async function waitFor(fn, timeoutMs = 1200, stepMs = 60) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const res = fn();
      if (res) return res;
      await sleep(stepMs);
    }
    return null;
  }

  function setNativeInputValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) setter.call(input, String(value));
    else input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function isElementVisibleInViewport(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[aria-hidden="true"]')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return false;
    if (rect.right <= 0 || rect.left >= window.innerWidth) return false;
    return true;
  }

  function isChatWorkspace() {
    return (
      /\/prompts(\/|$)/.test(location.pathname) ||
      !!document.querySelector('ms-prompt-box, ms-chat-session, ms-chat-turn, ms-run-settings')
    );
  }

  function isNewChatPath(pathname = location.pathname) {
    return /^\/(?:app\/)?prompts\/new_chat\/?$/i.test(pathname);
  }

  function isChatLoading() {
    return !!document.querySelector(
      'ms-chat-session mat-spinner, ms-chat-session mat-progress-bar, .loading-prompt, .chat-loading'
    );
  }

  function findOpenRunSettingsRoot() {
    const root =
      document.querySelector('ms-run-settings') ||
      document.querySelector('.run-settings-panel') ||
      document
        .querySelector('ms-thinking-level-setting, [data-test-id="mediaResolution"]')
        ?.closest('mat-sidenav, mat-drawer, aside, .cdk-overlay-pane, div') ||
      null;

    if (!root) return null;

    const drawer = root.closest('mat-drawer, mat-sidenav');
    if (drawer && !drawer.classList.contains('mat-drawer-opened')) return null;
    if (!isElementVisibleInViewport(root)) return null;

    const controls = root.querySelectorAll('mat-select, mat-slide-toggle, [role="switch"], input[type="range"]');
    for (const c of controls) {
      if (isElementVisibleInViewport(c)) return root;
    }
    return null;
  }

  function getModelLabel(root) {
    const sel =
      '.model-selector-card .title, ms-model-selector .title, [data-test-id="model-selector"] .title, ms-model-selector [data-test-id="model-name"], [data-test-id="model-selector"] [data-test-id="model-name"], [data-test-id="model-name"]';
    const el = root?.querySelector(sel) || document.querySelector(sel);
    if (el) {
      const txt = el.textContent.replace(/\s+/g, ' ').trim();
      if (txt) return txt;
    }
    const fallback =
      root?.querySelector('ms-model-selector, [data-test-id="model-selector"]') ||
      document.querySelector('ms-model-selector, [data-test-id="model-selector"]');
    return fallback ? fallback.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function findModelSelectorBox(root) {
    const candidates = [
      root?.querySelector('ms-model-selector'),
      root?.querySelector('[data-test-id="model-selector"]'),
      document.querySelector('ms-model-selector'),
      document.querySelector('[data-test-id="model-selector"]'),
    ];
    for (const el of candidates) {
      if (el && isElementVisibleInViewport(el)) return el;
    }
    return null;
  }

  function getModelBaseName(modelId) {
    const shortId = (modelId || '').replace(/^models\//i, '').trim().toLowerCase();
    return shortId
      .split('-')
      .filter((p) => p && p !== 'gemini' && !/^\d+(?:\.\d+)?$/.test(p))
      .join(' ');
  }

  function isTargetModelIdMatch(text, targetModelId) {
    if (!text || !targetModelId) return false;
    const shortId = targetModelId.replace(/^models\//i, '').trim();
    return new RegExp(`\\b${escapeRx(shortId)}\\b(?![-\\w])`, 'i').test(text);
  }

  function isTargetModelText(text, targetModelId) {
    if (!text || !targetModelId) return false;
    const norm = text.replace(/\s+/g, ' ').trim();
    if (isTargetModelIdMatch(norm, targetModelId)) return true;

    const baseName = getModelBaseName(targetModelId);
    if (!baseName) return false;
    const baseRx = new RegExp(
      `\\bgemini(?:\\s+\\d+(?:\\.\\d+)?)?\\s+${escapeRx(baseName).replace(/\s+/g, '\\s+')}\\b(?!\\s*(?:lite|mini|nano|pro|flash|ultra|tts|image|audio|video|live|robotics)\\b)`,
      'i'
    );
    return baseRx.test(norm);
  }

  function isTargetModelActive(root, targetModelId) {
    if (!targetModelId || targetModelId === 'skip') return true;
    const label = getModelLabel(root);
    if (label && isTargetModelText(label, targetModelId)) return true;
    const box = findModelSelectorBox(root);
    if (box) {
      const boxText = box.textContent.replace(/\s+/g, ' ').trim();
      if (isTargetModelIdMatch(boxText, targetModelId)) return true;
    }
    return false;
  }

  function findModelPickerContainer() {
    const candidates = document.querySelectorAll(
      'ms-model-carousel, ms-model-selector-two-column, .model-selector-panel'
    );
    for (const el of candidates) {
      if (isElementVisibleInViewport(el)) return el;
    }
    return null;
  }

  function findModelSearchInput() {
    const selectors = [
      'ms-model-carousel input[aria-label="Search" i]',
      'ms-model-selector-two-column input[aria-label="Search" i]',
      '.model-selector-panel input[aria-label="Search" i]',
      'mat-bottom-sheet-container input[aria-label="Search" i]',
      '[role="dialog"] input[aria-label="Search" i]',
      'input[placeholder*="search for a model" i]',
      'ms-model-carousel input[placeholder*="search" i]',
      'ms-model-selector-two-column input[placeholder*="search" i]',
      '.cdk-overlay-pane input[aria-label="Search" i]',
      'aside input[placeholder*="search for a model" i]',
    ];
    for (const sel of selectors) {
      for (const input of document.querySelectorAll(sel)) {
        if (isElementVisibleInViewport(input)) return input;
      }
    }
    return null;
  }

  function isModelPickerOpen() {
    return !!findModelPickerContainer() || !!findModelSearchInput();
  }

  function findModelRow(targetModelId) {
    const shortId = targetModelId.replace(/^models\//i, '').trim();

    // 1. Exact known carousel row IDs
    for (const sel of [
      `[id="model-carousel-row-models/${shortId}"]`,
      `[id="model-carousel-row-${shortId}"]`,
    ]) {
      const exact = document.querySelector(sel);
      if (exact && isElementVisibleInViewport(exact)) return exact;
    }

    const rows = [
      ...document.querySelectorAll('ms-model-carousel-row, [id^="model-carousel-row-"]'),
    ].filter((r) => isElementVisibleInViewport(r));

    // 2. Match row id or exact model ID text inside row
    const idTailRx = new RegExp(`(?:^|[/-])${escapeRx(shortId)}$`, 'i');
    for (const row of rows) {
      if (row.id && idTailRx.test(row.id)) return row;
      if (isTargetModelIdMatch(cleanElementTextNoIcons(row), shortId)) return row;
    }

    // 3. Match row title element (avoids matching mentions in another model's description)
    for (const row of rows) {
      const titleEl = row.querySelector(
        '.title, [data-test-id="model-name"], .model-title, .model-name, h3, h4, .name'
      );
      if (titleEl && isTargetModelText(cleanElementTextNoIcons(titleEl), shortId)) return row;
    }

    // 4. Fallback: match row text directly if no title node exists
    for (const row of rows) {
      if (isTargetModelText(cleanElementTextNoIcons(row), shortId)) return row;
    }

    return null;
  }

  async function closeModelPickerIfOpen() {
    if (!isModelPickerOpen()) return;
    const closeBtn = [
      ...document.querySelectorAll(
        'button[aria-label="Close panel" i], ms-model-carousel button[aria-label*="close" i], ms-model-selector-two-column button[aria-label*="close" i], .model-selector-panel button[aria-label*="close" i]'
      ),
    ].find((b) => isElementVisibleInViewport(b));

    if (closeBtn) {
      closeBtn.click();
    } else {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', code: 'Escape', bubbles: true }));
    }
    await waitFor(() => !isModelPickerOpen(), 1000, 50);
    await sleep(60);
  }

  async function switchModelToTarget(root, targetModelId) {
    const shortId = targetModelId.replace(/^models\//i, '').trim();
    const box = findModelSelectorBox(root);
    if (!box) return { status: 'no-selector' };

    if (isTargetModelActive(root, shortId)) return { status: 'already' };

    if (!isModelPickerOpen()) {
      const trigger = box.querySelector('button.model-selector-card, button') || box;
      trigger.click();
    }

    await waitFor(() => findModelRow(shortId) || findModelSearchInput(), 2600, 60);

    // Check directly first so we avoid touching the search input (prevents mobile keyboard pop-up)
    let row = findModelRow(shortId);
    if (!row) {
      const search = findModelSearchInput() || (await waitFor(() => findModelSearchInput(), 1500, 60));
      if (search) {
        setNativeInputValue(search, shortId);
        row = await waitFor(() => findModelRow(shortId), 1600, 60);

        if (!row) {
          const baseName = getModelBaseName(shortId);
          if (baseName) {
            setNativeInputValue(search, baseName);
            row = await waitFor(() => findModelRow(shortId), 1400, 60);
          }
        }
      }
    }

    if (!row) {
      await closeModelPickerIfOpen();
      return { status: 'not-found' };
    }

    const rowDisabled =
      row.getAttribute('aria-disabled') === 'true' ||
      row.classList.contains('disabled') ||
      row.classList.contains('mat-mdc-list-item-disabled');
    if (rowDisabled) {
      await closeModelPickerIfOpen();
      return { status: 'disabled' };
    }

    const btnCandidates = [...row.querySelectorAll('button')].filter(
      (b) =>
        !/copy|info|learn|doc|star|favorite|more|expand|close/i.test(
          `${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`
        )
    );
    const clickTarget = row.matches('button, [role="button"], [role="option"]')
      ? row
      : btnCandidates.find((b) => isTargetModelText(cleanElementTextNoIcons(b), shortId)) ||
        btnCandidates[0] ||
        row;

    clickTarget.scrollIntoView({ block: 'nearest' });
    clickTarget.click();

    await waitFor(() => !isModelPickerOpen() || isTargetModelActive(findOpenRunSettingsRoot(), shortId), 2400, 60);
    if (isModelPickerOpen()) {
      await sleep(250);
      if (isModelPickerOpen()) await closeModelPickerIfOpen();
    }

    await sleep(450);
    await waitFor(() => {
      const r = findOpenRunSettingsRoot();
      return r && (isTargetModelActive(r, shortId) || getModelLabel(r));
    }, 2000, 70);

    return isTargetModelActive(findOpenRunSettingsRoot(), shortId)
      ? { status: 'switched' }
      : { status: 'verify-failed' };
  }

  function getVisibleSelectOptions() {
    const panes = [...document.querySelectorAll('.cdk-overlay-pane')].filter((p) => {
      if (!p.querySelector('mat-option')) return false;
      const cs = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 10 && r.height > 10;
    });
    if (!panes.length) return [];
    return [...panes[panes.length - 1].querySelectorAll('mat-option')];
  }

  function cleanElementTextNoIcons(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll('mat-icon, .mat-icon, .material-symbols-outlined, mat-pseudo-checkbox').forEach((n) => n.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }

  function readMatOptionLabel(opt) {
    const primary = opt.querySelector('.mdc-list-item__primary-text, .mat-option-text');
    if (primary) return primary.textContent.replace(/\s+/g, ' ').trim();
    return cleanElementTextNoIcons(opt);
  }

  function readMatSelectCurrentLabel(selectEl) {
    const valEl = selectEl.querySelector('.mat-mdc-select-value-text, .mat-select-value-text');
    if (valEl) return valEl.textContent.replace(/\s+/g, ' ').trim();
    return (selectEl.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
  }

  async function closeOverlayAndAwait() {
    document.querySelector('.cdk-overlay-backdrop')?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    await waitFor(() => getVisibleSelectOptions().length === 0, 1200, 45);
    await sleep(60);
  }

  async function setMatSelectByRegex(selectEl, regexList, { skipCurrentCheck = false } = {}) {
    if (!selectEl || !regexList.length) return null;
    if (
      selectEl.getAttribute('aria-disabled') === 'true' ||
      selectEl.classList.contains('mat-mdc-select-disabled')
    ) {
      return null;
    }

    const currentText = readMatSelectCurrentLabel(selectEl);
    if (!skipCurrentCheck && currentText && regexList[0].test(currentText)) {
      return { matchedIndex: 0, alreadySelected: true };
    }

    if (getVisibleSelectOptions().length) {
      await closeOverlayAndAwait();
    }

    selectEl.scrollIntoView({ block: 'nearest' });
    selectEl.click();

    const options = await waitFor(() => {
      const opts = getVisibleSelectOptions();
      return opts.length ? opts : null;
    }, 1200, 50);

    if (!options) return null;

    const enabledOpts = options.filter(
      (o) =>
        o.getAttribute('aria-disabled') !== 'true' &&
        !o.classList.contains('mdc-list-item--disabled')
    );

    let chosen = null;
    let matchedIndex = -1;
    for (let i = 0; i < regexList.length; i++) {
      const rx = regexList[i];
      chosen = enabledOpts.find((o) => rx.test(readMatOptionLabel(o)));
      if (chosen) {
        matchedIndex = i;
        break;
      }
    }

    let alreadySelected = false;
    if (chosen) {
      if (chosen.getAttribute('aria-selected') === 'true') {
        alreadySelected = true;
        await closeOverlayAndAwait();
      } else {
        chosen.click();
        await waitFor(() => getVisibleSelectOptions().length === 0, 1400, 45);
        await sleep(90);
      }
    } else {
      await closeOverlayAndAwait();
    }

    return chosen ? { matchedIndex, alreadySelected } : null;
  }

  function findSettingMatSelect(root, containerSelectors, labelRegex) {
    for (const sel of containerSelectors) {
      const el = root.querySelector(`${sel} mat-select`);
      if (el && isElementVisibleInViewport(el)) return el;
    }
    for (const selEl of root.querySelectorAll('mat-select')) {
      if (!isElementVisibleInViewport(selEl)) continue;
      const aria = selEl.getAttribute('aria-label') || '';
      if (labelRegex.test(aria)) return selEl;

      const row =
        selEl.closest('.setting-row, .settings-item, ms-run-settings-item, .mat-mdc-form-field')?.parentElement ||
        selEl.parentElement?.parentElement;
      if (row) {
        const labelEl = row.querySelector('label, h3, h4, .label, .setting-label, .title, .item-title');
        if (labelEl && labelRegex.test(labelEl.textContent || '')) return selEl;
        if ((row.textContent || '').length < 500 && labelRegex.test(row.textContent || '')) return selEl;
      }
    }
    return null;
  }

  function getSwitchLabel(root, t, btn) {
    const aria = btn.getAttribute('aria-label') || t.getAttribute('aria-label') || '';
    if (aria) return aria;

    const labelledBy = btn.getAttribute('aria-labelledby') || t.getAttribute('aria-labelledby');
    if (labelledBy) {
      const lbl = labelledBy
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || '')
        .join(' ')
        .trim();
      if (lbl) return lbl;
    }

    const id = btn.id || t.id;
    if (id) {
      const forLbl = root.querySelector(`label[for="${CSS.escape ? CSS.escape(id) : id}"]`);
      if (forLbl?.textContent) return forLbl.textContent;
    }

    let p = t.parentElement;
    while (p && p !== root && p.querySelectorAll('[role="switch"]').length <= 1) {
      const txt = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length < 180) return txt;
      p = p.parentElement;
    }
    return '';
  }

  function hasAnyVisibleToolSwitch(root) {
    const toolRegex = /grounding with google search|\bgoogle search\b|url\s*context|code\s*execution/i;
    for (const sw of root.querySelectorAll('[role="switch"]')) {
      if (!isElementVisibleInViewport(sw)) continue;
      const host = sw.closest('mat-slide-toggle') || sw;
      if (toolRegex.test(getSwitchLabel(root, host, sw))) return true;
    }
    return false;
  }

  async function expandAccordionIfCollapsed(root, titleRegex, isAlreadyExpandedFn) {
    if (isAlreadyExpandedFn()) return;

    const headers = root.querySelectorAll(
      'mat-expansion-panel-header, button, [role="button"], .accordion-header, .section-header'
    );
    for (const h of headers) {
      const txt = cleanElementTextNoIcons(h);
      if (!titleRegex.test(txt)) continue;

      const expandedTarget =
        h.hasAttribute('aria-expanded')
          ? h
          : h.closest('[aria-expanded]') || h.querySelector('[aria-expanded]');
      const expandedState = expandedTarget?.getAttribute('aria-expanded');

      if (expandedState === 'true') return;
      if (h.closest('mat-expansion-panel.mat-expanded, .expanded')) return;

      if (expandedState === 'false' || !isAlreadyExpandedFn()) {
        h.click();
        await waitFor(() => isAlreadyExpandedFn(), 800, 60);
      }
      return;
    }
  }

  async function ensureSwitchOn(root, labelRegex) {
    const seen = new Set();
    const toggles = root.querySelectorAll('[role="switch"], mat-slide-toggle');
    for (const item of toggles) {
      const t = item.matches('mat-slide-toggle') ? item : (item.closest('mat-slide-toggle') || item);
      if (seen.has(t)) continue;
      seen.add(t);

      const btn = t.matches('[role="switch"]')
        ? t
        : t.querySelector('[role="switch"], button, input[type="checkbox"]') || t;

      const labelTxt = getSwitchLabel(root, t, btn);
      if (!labelTxt || !labelRegex.test(labelTxt)) continue;

      const isDisabled =
        btn.getAttribute('aria-disabled') === 'true' ||
        btn.disabled === true ||
        t.classList.contains('mat-mdc-slide-toggle-disabled') ||
        t.classList.contains('mdc-switch--disabled');
      if (isDisabled) return;

      const isOn =
        btn.getAttribute('aria-checked') === 'true' ||
        btn.checked === true ||
        t.classList.contains('mat-mdc-slide-toggle-checked') ||
        t.classList.contains('mdc-switch--selected');

      if (!isOn) {
        btn.click();
        await sleep(75);
      }
      return;
    }
  }

  function getThinkingRegexList(level) {
    switch ((level || '').toLowerCase()) {
      case 'xhigh':
        return [/\b(extra\s*high|xhigh)\b/i, /^(?!.*\b(extra|very|ultra)\b).*\bhigh\b/i];
      case 'high':
        return [/^(?!.*\b(extra|very|ultra)\b).*\bhigh\b/i];
      case 'medium':
        return [/\bmedium\b/i];
      case 'low':
        return [/\blow\b/i];
      case 'minimal':
        return [/\bminimal\b/i];
      default:
        return null;
    }
  }

  const appliedKeys = new Set();
  const manualModelPaths = new Set();
  const modelLockedPaths = new Set();
  const modelAttemptCounts = new Map();
  const MAX_MODEL_SWITCH_ATTEMPTS = 2;
  const modelNoXhighCache = new Set();
  const HYDRATION_WINDOW_MS = 3500;
  let lastPath = location.pathname;
  let navStartTime = Date.now();
  let isApplyingSettings = false;
  let pendingApplyOpts = null;
  let wasSettingsOpen = false;
  let routeHydrationTimers = [];

  function clearRouteHydrationTimers() {
    for (const t of routeHydrationTimers) clearTimeout(t);
    routeHydrationTimers = [];
  }

  async function applyIdealSettingsIfOpen(force = false) {
    if (!state.autoSettings && !force) return;
    if (!isChatWorkspace()) return;

    if (isApplyingSettings) {
      pendingApplyOpts = { force: Boolean(force || pendingApplyOpts?.force) };
      return;
    }

    const initialRoot = findOpenRunSettingsRoot();
    if (!initialRoot) {
      if (force) showToast('Open Run Settings first to apply ideal settings');
      return;
    }

    if (!force && (getVisibleSelectOptions().length || isModelPickerOpen())) return;

    isApplyingSettings = true;
    try {
      const startPath = location.pathname;
      if (isChatLoading()) {
        await waitFor(() => !isChatLoading() || location.pathname !== startPath, 2400, 80);
      }
      await sleep(180);

      let liveRoot = findOpenRunSettingsRoot();
      if (!liveRoot) return;

      let model = getModelLabel(liveRoot);
      if (!model) {
        model = (await waitFor(() => getModelLabel(liveRoot) || null, 700, 60)) || '';
      }

      const preSig = `${location.pathname}|${model || 'default-model'}`;
      const wantModelSwitch =
        state.targetModel &&
        state.targetModel !== 'skip' &&
        (force || (!manualModelPaths.has(location.pathname) && !modelLockedPaths.has(location.pathname)));
      const needsModelSwitch = wantModelSwitch && !isTargetModelActive(liveRoot, state.targetModel);

      if (!force && appliedKeys.has(preSig) && !needsModelSwitch) return;

      let switchedModel = false;
      let modelNotFound = false;

      // 0) Target Model (Gemini Helium) — switch first so subsequent controls use its fresh options
      if (needsModelSwitch) {
        const attempts = (modelAttemptCounts.get(location.pathname) || 0) + 1;
        if (force || attempts <= MAX_MODEL_SWITCH_ATTEMPTS) {
          // On existing chats, give GetPrompt a brief window to hydrate before flashing the picker
          if (!force && !isNewChatPath() && Date.now() - navStartTime < 1200) {
            await sleep(1200 - (Date.now() - navStartTime));
            liveRoot = findOpenRunSettingsRoot();
            if (!liveRoot) return;
          }

          if (
            (force || !manualModelPaths.has(location.pathname)) &&
            !isTargetModelActive(liveRoot, state.targetModel)
          ) {
            modelAttemptCounts.set(location.pathname, attempts);
            const switchRes = await switchModelToTarget(liveRoot, state.targetModel);

            if (switchRes.status === 'switched') {
              switchedModel = true;
              await sleep(450);
            } else if (switchRes.status === 'already') {
              modelLockedPaths.add(location.pathname);
            } else if (switchRes.status === 'not-found' || switchRes.status === 'disabled') {
              modelNotFound = true;
              modelLockedPaths.add(location.pathname);
            } else if (attempts >= MAX_MODEL_SWITCH_ATTEMPTS) {
              modelLockedPaths.add(location.pathname);
            }

            liveRoot = findOpenRunSettingsRoot();
            if (!liveRoot) return;
            model = getModelLabel(liveRoot) || model;
          }
        }
      }

      const sig = `${location.pathname}|${model || 'default-model'}`;
      if (!force && !switchedModel && appliedKeys.has(sig)) return;

      let touchedAnyControl = switchedModel;

      // 1) Thinking Level
      const thinkingRx = getThinkingRegexList(state.thinkingLevel);
      if (thinkingRx) {
        const thinkingSelect = findSettingMatSelect(
          liveRoot,
          ['ms-thinking-level-setting', '[data-test-thinking-level]', '[data-test-id="thinkingLevel"]'],
          /thinking\s*(level)?\b(?!.*budget)/i
        );
        if (thinkingSelect) {
          touchedAnyControl = true;
          const curVal = readMatSelectCurrentLabel(thinkingSelect);
          const skipBecauseKnownNoXhigh =
            !force &&
            state.thinkingLevel === 'xhigh' &&
            model &&
            modelNoXhighCache.has(model) &&
            thinkingRx[1]?.test(curVal);

          if (!skipBecauseKnownNoXhigh) {
            const res = await setMatSelectByRegex(thinkingSelect, thinkingRx);
            if (res && model && state.thinkingLevel === 'xhigh' && res.matchedIndex === 1) {
              modelNoXhighCache.add(model);
            }
          }
        }
      }

      // 2) Tools
      await expandAccordionIfCollapsed(liveRoot, /^tools\b/i, () => hasAnyVisibleToolSwitch(liveRoot));
      if (hasAnyVisibleToolSwitch(liveRoot)) touchedAnyControl = true;
      if (state.enableGrounding) await ensureSwitchOn(liveRoot, /grounding with google search|\bgoogle search\b/i);
      if (state.enableUrlContext) await ensureSwitchOn(liveRoot, /url\s*context/i);
      if (state.enableCodeExec) await ensureSwitchOn(liveRoot, /code\s*execution/i);

      // 3) Media Resolution (expand Advanced settings if nested inside it)
      if (state.mediaResolution && state.mediaResolution !== 'skip') {
        const findMediaSelect = () =>
          findSettingMatSelect(
            liveRoot,
            ['ms-media-resolution-setting', '[data-test-id="mediaResolution"]', '[data-test-media-resolution]'],
            /media\s*resolution/i
          );
        let mediaSelect = findMediaSelect();
        if (!mediaSelect) {
          await expandAccordionIfCollapsed(liveRoot, /^advanced\s*settings\b/i, () => !!findMediaSelect());
          mediaSelect = findMediaSelect();
        }
        if (mediaSelect) {
          touchedAnyControl = true;
          await setMatSelectByRegex(mediaSelect, [
            new RegExp(`^\\s*${escapeRx(state.mediaResolution)}(?:\\b|\\s|\\(|$)`, 'i'),
          ]);
        }
      }

      const settledPastHydration = Date.now() - navStartTime >= HYDRATION_WINDOW_MS;
      const finalRoot = findOpenRunSettingsRoot();
      if (
        finalRoot &&
        state.targetModel &&
        state.targetModel !== 'skip' &&
        isTargetModelActive(finalRoot, state.targetModel) &&
        (force || settledPastHydration)
      ) {
        modelLockedPaths.add(location.pathname);
      }
      if (finalRoot && model && touchedAnyControl && (force || settledPastHydration)) {
        appliedKeys.add(sig);
      }
      if (force) {
        if (modelNotFound) showToast('Helium not found; other ideal settings applied');
        else if (switchedModel) showToast('Switched to Gemini Helium & applied settings');
        else if (state.targetModel === 'gemini-helium' && isTargetModelActive(finalRoot, state.targetModel)) {
          showToast('Ideal settings applied (Gemini Helium)');
        } else {
          showToast('Ideal settings applied');
        }
      }
    } finally {
      isApplyingSettings = false;
      if (pendingApplyOpts) {
        const next = pendingApplyOpts;
        pendingApplyOpts = null;
        setTimeout(() => applyIdealSettingsIfOpen(next.force), 120);
      }
    }
  }

  // =========================================================================
  // 11. INIT & NAVIGATION HOOKS
  // =========================================================================
  let lastHref = '';
  let settingsTimer = null;
  let settingsCheckTimer = null;

  function scheduleSettingsApply(delay = 260) {
    if (!state.autoSettings) return;
    if (settingsTimer) clearTimeout(settingsTimer);
    settingsTimer = setTimeout(() => applyIdealSettingsIfOpen(false), delay);
  }

  function checkSettingsVisibilityChange() {
    const root = findOpenRunSettingsRoot();
    const isOpen = !!root;
    const model = isOpen ? getModelLabel(root) : '';

    if (isOpen && !isApplyingSettings && !getVisibleSelectOptions().length && !isModelPickerOpen()) {
      const sig = `${location.pathname}|${model || 'default-model'}`;
      const needsModelSwitch =
        state.targetModel &&
        state.targetModel !== 'skip' &&
        model &&
        !isTargetModelActive(root, state.targetModel) &&
        !manualModelPaths.has(location.pathname) &&
        !modelLockedPaths.has(location.pathname) &&
        (modelAttemptCounts.get(location.pathname) || 0) < MAX_MODEL_SWITCH_ATTEMPTS;

      if (!wasSettingsOpen || (model && !appliedKeys.has(sig)) || needsModelSwitch) {
        scheduleSettingsApply(240);
      }
    }
    wasSettingsOpen = isOpen;
  }

  function scheduleSettingsVisibilityCheck() {
    if (settingsCheckTimer) return;
    settingsCheckTimer = setTimeout(() => {
      settingsCheckTimer = null;
      checkSettingsVisibilityChange();
    }, 220);
  }

  function onRouteChange(clearCurrentPathLock = true, forceResetManual = false) {
    const prevPath = lastPath;
    lastHref = location.href;
    lastPath = location.pathname;
    navStartTime = Date.now();
    clearRouteHydrationTimers();

    if (clearCurrentPathLock) {
      for (const key of [...appliedKeys]) {
        if (key.startsWith(`${location.pathname}|`)) appliedKeys.delete(key);
      }

      // Preserve manual model override when sending the first prompt from /prompts/new_chat -> /prompts/<id>
      const promotedFromNewChat =
        !forceResetManual &&
        isNewChatPath(prevPath) &&
        !isNewChatPath(location.pathname) &&
        /^\/(?:app\/)?prompts\/[^/]+/i.test(location.pathname);

      if (promotedFromNewChat && manualModelPaths.has(prevPath)) {
        manualModelPaths.add(location.pathname);
      } else {
        manualModelPaths.delete(location.pathname);
      }

      modelLockedPaths.delete(location.pathname);
      modelAttemptCounts.delete(location.pathname);
    }

    scanAllOnNextPass = true;
    processTurns(true);
    scheduleSettingsApply(280);

    // Re-scan after async GetPrompt hydration settles
    for (const delay of [850, 1800, 3600]) {
      routeHydrationTimers.push(
        setTimeout(() => {
          scanAllOnNextPass = true;
          processTurns(true);
          checkSettingsVisibilityChange();
        }, delay)
      );
    }
  }

  function installHistoryHooks() {
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      const prevPath = location.pathname;
      const ret = origPush.apply(this, args);
      if (location.pathname !== prevPath) onRouteChange(true);
      return ret;
    };
    history.replaceState = function (...args) {
      const prevPath = location.pathname;
      const ret = origReplace.apply(this, args);
      if (location.pathname !== prevPath) onRouteChange(true);
      return ret;
    };
    window.addEventListener('popstate', () => {
      if (location.href !== lastHref) onRouteChange(true);
    });
  }

  function startObserver() {
    injectCss();
    syncHtmlClasses();
    registerMenus();
    installHistoryHooks();

    // Respect manual user edits inside Run Settings & Model Picker immediately
    document.addEventListener(
      'click',
      (e) => {
        if (!e.isTrusted) return;
        const target = e.target instanceof Element ? e.target : null;
        if (!target) return;

        if (
          target.closest(
            'button[aria-label*="New chat" i], a[href="/prompts/new_chat"], button[data-test-clear]'
          )
        ) {
          onRouteChange(true, true);
          return;
        }

        if (
          target.closest(
            'ms-model-selector, [data-test-id="model-selector"], ms-model-carousel, ms-model-selector-two-column, [id^="model-carousel-row-"]'
          )
        ) {
          manualModelPaths.add(location.pathname);
        }

        const settingsRoot = findOpenRunSettingsRoot();
        if (
          settingsRoot &&
          (settingsRoot.contains(target) || target.closest('.cdk-overlay-pane')) &&
          target.closest('mat-select, mat-option, mat-slide-toggle, [role="switch"], button, input')
        ) {
          const model = getModelLabel(settingsRoot);
          if (model) appliedKeys.add(`${location.pathname}|${model}`);
        }
      },
      true
    );

    observer = new MutationObserver((mutations) => {
      if (isFixingDom) return;

      const touchedTurns = new Set();
      let sawModelActivity = false;

      for (const m of mutations) {
        const el = m.target.nodeType === Node.ELEMENT_NODE ? m.target : m.target.parentElement;
        if (!el || isUserContext(el)) continue;

        const turn =
          el.closest('ms-chat-turn') ||
          el.closest('ms-text-chunk') ||
          el.closest('ms-cmark-node') ||
          el.closest('.markdown-wrapper');

        if (turn && !isUserContext(turn)) {
          touchedTurns.add(turn);
          sawModelActivity = true;
        } else if (m.addedNodes && m.addedNodes.length) {
          for (const added of m.addedNodes) {
            if (added.nodeType !== Node.ELEMENT_NODE || isUserContext(added)) continue;
            if (added.matches?.('ms-chat-turn, ms-text-chunk, ms-cmark-node, .markdown-wrapper')) {
              const rootTurn = added.closest('ms-chat-turn') || added;
              if (!isUserContext(rootTurn)) {
                touchedTurns.add(rootTurn);
                sawModelActivity = true;
              }
            } else {
              const nested = added.querySelectorAll?.(
                'ms-chat-turn, ms-text-chunk, ms-cmark-node, .markdown-wrapper'
              );
              if (nested && nested.length) {
                for (const nt of nested) {
                  const rootTurn = nt.closest('ms-chat-turn') || nt;
                  if (!isUserContext(rootTurn)) touchedTurns.add(rootTurn);
                }
                sawModelActivity = true;
              }
            }
          }
        }
      }

      if (sawModelActivity) {
        scheduleDomFixes(touchedTurns);
      }
      scheduleSettingsVisibilityCheck();
    });

    observer.observe(document.documentElement, {
      childList: true,
      characterData: true,
      subtree: true,
    });

    onRouteChange(false);

    setInterval(() => {
      if (location.href !== lastHref) {
        onRouteChange(true);
      } else {
        checkSettingsVisibilityChange();
      }
    }, 600);
  }

  injectCss();
  syncHtmlClasses();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  } else {
    startObserver();
  }
})();