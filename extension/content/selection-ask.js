(() => {
  const MIN_SELECTION_LENGTH = 3;
  let askPopover = null;
  let anchorPoint = null;
  let lastMouse = { x: 0, y: 0 };
  let dismissedSelectionKey = '';
  let extensionInvalidated = false;

  function isExtensionContextInvalidatedError(message) {
    return /extension context invalidated/i.test(String(message || ''));
  }

  function isTransientConnectionError(message) {
    return /could not establish connection|message port closed|receiving end does not exist/i.test(
      String(message || ''),
    );
  }

  function markExtensionInvalidated() {
    extensionInvalidated = true;
    hideAskPopover();
  }

  function canUseExtensionRuntime() {
    if (extensionInvalidated) return false;

    try {
      return Boolean(chrome.runtime?.id);
    } catch {
      extensionInvalidated = true;
      return false;
    }
  }

  function readRuntimeLastError() {
    try {
      return chrome.runtime.lastError || null;
    } catch (err) {
      if (isExtensionContextInvalidatedError(err.message)) {
        markExtensionInvalidated();
      }
      return { message: err?.message || 'Extension unavailable' };
    }
  }

  function sendRuntimeMessage(message, attempt = 0) {
    return new Promise((resolve) => {
      if (!canUseExtensionRuntime()) {
        resolve({ ok: false, invalidated: true });
        return;
      }

      let settled = false;
      const settle = (result) => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      try {
        chrome.runtime.sendMessage(message, (response) => {
          try {
            const lastError = readRuntimeLastError();
            if (lastError?.message) {
              if (isExtensionContextInvalidatedError(lastError.message)) {
                markExtensionInvalidated();
                settle({ ok: false, invalidated: true, error: lastError.message });
                return;
              }

              if (isTransientConnectionError(lastError.message) && attempt < 1) {
                window.setTimeout(() => {
                  void sendRuntimeMessage(message, attempt + 1).then(settle);
                }, 120);
                return;
              }

              settle({ ok: false, error: lastError.message, response });
              return;
            }
            settle({ ok: true, response });
          } catch (err) {
            if (isExtensionContextInvalidatedError(err.message)) {
              markExtensionInvalidated();
            }
            settle({ ok: false, invalidated: true, error: err?.message || String(err) });
          }
        });
      } catch (err) {
        if (isExtensionContextInvalidatedError(err.message)) {
          markExtensionInvalidated();
          settle({ ok: false, invalidated: true, error: err?.message || String(err) });
          return;
        }

        if (isTransientConnectionError(err.message) && attempt < 1) {
          window.setTimeout(() => {
            void sendRuntimeMessage(message, attempt + 1).then(settle);
          }, 120);
          return;
        }

        settle({ ok: false, error: err?.message || String(err) });
      }
    });
  }

  function hideAskPopover() {
    if (askPopover) {
      askPopover.remove();
      askPopover = null;
    }
    anchorPoint = null;
  }

  function suppressAskForCurrentSelection() {
    dismissedSelectionKey = normalizeQuestion(getSelectionText());
    window.getSelection()?.removeAllRanges();
    hideAskPopover();
  }

  function isPersistentPopover() {
    return Boolean(
      askPopover?.querySelector('.rb-copilot-popover-loading, .rb-copilot-popover-answer, .rb-copilot-popover-error'),
    );
  }

  function getSelectionText() {
    return window.getSelection()?.toString().trim() || '';
  }

  function normalizeQuestion(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function positionPopover(mode = 'panel') {
    if (!askPopover || !anchorPoint) return;

    if (mode === 'ask') {
      askPopover.style.width = 'auto';
      askPopover.style.transform = 'none';
      const btnWidth = 64;
      const btnHeight = 32;
      let left = lastMouse.x + 10;
      let top = lastMouse.y + 10;
      left = Math.min(window.innerWidth - btnWidth - 8, Math.max(8, left));
      top = Math.min(window.innerHeight - btnHeight - 8, Math.max(8, top));
      askPopover.style.left = `${left}px`;
      askPopover.style.top = `${top}px`;
      return;
    }

    if (mode === 'homeFill') {
      askPopover.style.width = 'auto';
      askPopover.style.transform = 'none';
      const panelWidth = askPopover.offsetWidth || 200;
      const panelHeight = askPopover.offsetHeight || 40;
      let left = lastMouse.x + 10;
      let top = lastMouse.y + 10;
      left = Math.min(window.innerWidth - panelWidth - 8, Math.max(8, left));
      top = Math.min(window.innerHeight - panelHeight - 8, Math.max(8, top));
      askPopover.style.left = `${left}px`;
      askPopover.style.top = `${top}px`;
      return;
    }

    const width = Math.min(360, window.innerWidth - 16);
    let left = Math.min(window.innerWidth - width - 8, Math.max(8, anchorPoint.x - 12));
    let top = anchorPoint.y + 14;
    const estimatedHeight = askPopover.offsetHeight || 180;

    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, anchorPoint.y - estimatedHeight - 14);
    }

    askPopover.style.width = `${width}px`;
    askPopover.style.left = `${left}px`;
    askPopover.style.top = `${top}px`;
    askPopover.style.transform = 'none';
  }

  function renderSparkleIcon() {
    return `
      <span class="rb-copilot-sparkle-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="rgba(99,102,241,0.18)" stroke="rgba(165,180,252,0.35)" stroke-width="1"/>
          <path fill="#c4b5fd" d="M12 5.5l.9 2.1 2.4 .3-1.8 1.6 .6 2.2L12 12.8l-2.2 1.1 .6-2.2-1.8-1.6 2.4-.3L12 5.5z"/>
          <path fill="#a5b4fc" d="M6.2 8.1l.45 1.05 1.2 .15-.9 .8 .75 .3L6.2 8.1z"/>
          <path fill="#a5b4fc" d="M17.1 14.4l.45 1.05 1.2 .15-.9 .8 .75 .3L17.1 14.4z"/>
        </svg>
      </span>`;
  }

  function renderLoadingPanel(question) {
    return `
      <div class="rb-copilot-popover-inner rb-copilot-popover-inner-loading">
        <div class="rb-copilot-loading-head">
          ${renderSparkleIcon()}
          <p class="rb-copilot-popover-question rb-copilot-loading-question">${escapeHtml(question)}</p>
        </div>
        <div class="rb-copilot-popover-loading" aria-live="polite" aria-busy="true">
          <span class="rb-copilot-loading-spinner" aria-hidden="true"></span>
          <span class="rb-copilot-loading-label">Generating answer...</span>
        </div>
      </div>`;
  }

  function renderAnswerPanel(question, answer) {
    return `
      <div class="rb-copilot-popover-inner rb-copilot-popover-inner-answer">
        <div class="rb-copilot-answer-head">
          ${renderSparkleIcon()}
          <p class="rb-copilot-popover-question rb-copilot-answer-question">${escapeHtml(question)}</p>
          <button type="button" class="rb-copilot-answer-close" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="rb-copilot-popover-answer scrollbar-dark">${escapeHtml(answer)}</div>
        <div class="rb-copilot-popover-actions">
          <button type="button" class="rb-copilot-copy-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 4h12v12H4z"/></svg>
            <span class="rb-copilot-copy-label">Copy</span>
          </button>
        </div>
      </div>`;
  }

  function renderErrorPanel(message) {
    return `
      <div class="rb-copilot-popover-inner">
        <div class="rb-copilot-popover-head">
          <p class="rb-copilot-popover-error">${escapeHtml(message)}</p>
          <button type="button" class="rb-copilot-popover-close" aria-label="Close">&times;</button>
        </div>
      </div>`;
  }

  function renderAskButton() {
    return `<button type="button" class="rb-copilot-ask-btn">Ask</button>`;
  }

  const HOME_TOOLBAR_ICONS = {
    jobTitle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>`,
    companyName: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.25 21h19.5M4.5 21V7.5A2.25 2.25 0 016.75 5.25h10.5A2.25 2.25 0 0119.5 7.5V21M9 21v-4.875c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21M9 10.5h.008v.008H9V10.5zm3 0h.008v.008H12V10.5zm3 0h.008v.008H15V10.5z"/></svg>`,
    jobDescription: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>`,
    brand: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><defs><linearGradient id="rb-copilot-brand" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse"><stop stop-color="#0084ff"/><stop offset="1" stop-color="#9333ea"/></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5" fill="url(#rb-copilot-brand)"/><path d="M12 7.5l1.1 2.4 2.6 .3-1.9 1.7 .6 2.5L12 13.2l-2.4 1.2 .6-2.5-1.9-1.7 2.6-.3L12 7.5z" fill="#fff"/></svg>`,
  };

  function renderHomeFillToolbarButton(field, label) {
    return `
      <button
        type="button"
        class="rb-copilot-toolbar-btn"
        data-home-field="${field}"
        data-tip="${escapeHtml(label)}"
        aria-label="${escapeHtml(label)}"
      >
        ${HOME_TOOLBAR_ICONS[field]}
      </button>`;
  }

  function renderHomeFillButtons() {
    return `
      <div class="rb-copilot-home-toolbar" role="toolbar" aria-label="Fill home form">
        <div class="rb-copilot-toolbar-brand" title="Resume Builder">${HOME_TOOLBAR_ICONS.brand}</div>
        <span class="rb-copilot-toolbar-divider" aria-hidden="true"></span>
        ${renderHomeFillToolbarButton('jobTitle', 'Job title')}
        ${renderHomeFillToolbarButton('companyName', 'Company name')}
        ${renderHomeFillToolbarButton('jobDescription', 'Job description')}
        <span class="rb-copilot-toolbar-divider" aria-hidden="true"></span>
        <button type="button" class="rb-copilot-toolbar-btn rb-copilot-toolbar-close" data-tip="Close" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>`;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function bindPopoverEvents(question) {
    if (!askPopover) return;

    askPopover.querySelector('.rb-copilot-popover-close, .rb-copilot-answer-close')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      suppressAskForCurrentSelection();
    });

    const copyBtn = askPopover.querySelector('.rb-copilot-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const answerEl = askPopover.querySelector('.rb-copilot-popover-answer');
        const text = answerEl?.textContent || '';
        if (!text) return;

        const label = copyBtn.querySelector('.rb-copilot-copy-label');
        try {
          await navigator.clipboard.writeText(text);
          if (label) label.textContent = 'Copied!';
          window.setTimeout(() => {
            if (label?.isConnected) label.textContent = 'Copy';
          }, 2000);
        } catch {
          if (label) label.textContent = 'Copy failed';
        }
      });
    }

    const askBtn = askPopover.querySelector('.rb-copilot-ask-btn');
    if (askBtn) {
      askBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      askBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        anchorPoint = { ...lastMouse };
        void submitQuestion(question);
      });
    }

    askPopover.querySelector('.rb-copilot-toolbar-close')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      suppressAskForCurrentSelection();
    });

    askPopover.querySelectorAll('[data-home-field]').forEach((fillBtn) => {
      fillBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      fillBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const field = fillBtn.dataset.homeField;
        void sendRuntimeMessage({ type: 'FILL_HOME_FIELD', field, value: question }).then((result) => {
          if (result.invalidated) return;
          suppressAskForCurrentSelection();
        });
      });
    });
  }

  function showAskPopover(question) {
    if (isPersistentPopover()) return;

    hideAskPopover();
    anchorPoint = { ...lastMouse };

    askPopover = document.createElement('div');
    askPopover.id = 'rb-copilot-ask-popover';
    askPopover.innerHTML = renderAskButton();
    positionPopover('ask');
    bindPopoverEvents(question);

    askPopover.addEventListener('mousedown', (e) => {
      e.stopPropagation();
    });

    document.documentElement.appendChild(askPopover);
  }

  function showHomeFillPopover(selectedText) {
    if (isPersistentPopover()) return;

    hideAskPopover();
    anchorPoint = { ...lastMouse };

    askPopover = document.createElement('div');
    askPopover.id = 'rb-copilot-ask-popover';
    askPopover.className = 'rb-copilot-home-toolbar-host';
    askPopover.innerHTML = renderHomeFillButtons();
    document.documentElement.appendChild(askPopover);
    positionPopover('homeFill');
    bindPopoverEvents(selectedText);

    askPopover.addEventListener('mousedown', (e) => {
      e.stopPropagation();
    });
  }

  function showAnswerPanel(question, answer) {
    if (!askPopover) return;
    askPopover.innerHTML = renderAnswerPanel(question, answer);
    positionPopover('panel');
    bindPopoverEvents(question);
  }

  async function submitQuestion(question, { regenerate = false } = {}) {
    try {
      if (!askPopover || !canUseExtensionRuntime()) return;
      anchorPoint = { ...lastMouse };

      if (!regenerate) {
        const lookup = await sendRuntimeMessage({ type: 'LOOKUP_QNA_ANSWER', question });
        if (!askPopover || lookup.invalidated) return;

        if (lookup.response?.ok && lookup.response.cached && lookup.response.answer) {
          showAnswerPanel(question, lookup.response.answer);
          return;
        }
      }

      askPopover.innerHTML = renderLoadingPanel(question);
      positionPopover('panel');
      bindPopoverEvents(question);

      const result = await sendRuntimeMessage({ type: 'ASK_SELECTED_TEXT', question });
      if (!askPopover || result.invalidated) return;

      if (!result.response?.ok) {
        const message = result.response?.error || result.error || 'Failed to generate answer';
        askPopover.innerHTML = renderErrorPanel(message);
        positionPopover('panel');
        bindPopoverEvents(question);
        return;
      }

      showAnswerPanel(question, result.response.answer || '');
    } catch (err) {
      if (isExtensionContextInvalidatedError(err.message)) {
        markExtensionInvalidated();
      }
    }
  }

  async function checkSelection() {
    try {
      if (isPersistentPopover() || !canUseExtensionRuntime()) return;

    const text = getSelectionText();
    if (text.length < MIN_SELECTION_LENGTH) {
      dismissedSelectionKey = '';
      hideAskPopover();
      return;
    }

    if (normalizeQuestion(text) === dismissedSelectionKey) {
      hideAskPopover();
      return;
    }

    dismissedSelectionKey = '';

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      hideAskPopover();
      return;
    }

    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) {
      hideAskPopover();
      return;
    }

    const result = await sendRuntimeMessage({ type: 'CAN_USE_ASK', question: text });
    if (result.invalidated || !result.response?.allowed) {
      if (!isPersistentPopover()) hideAskPopover();
      return;
    }

    if (result.response.mode === 'homeFill') {
      showHomeFillPopover(text);
      return;
    }

    showAskPopover(text);
    } catch (err) {
      if (isExtensionContextInvalidatedError(err.message)) {
        markExtensionInvalidated();
      }
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes.activeSidePanelView) return;
      dismissedSelectionKey = '';
      if (askPopover && !isPersistentPopover()) {
        hideAskPopover();
      }
    });
  } catch {
    /* ignore */
  }

  document.addEventListener(
    'mouseup',
    (e) => {
      if (extensionInvalidated) return;
      lastMouse = { x: e.clientX, y: e.clientY };
      if (e.target.closest('#rb-copilot-ask-popover')) return;
      window.setTimeout(() => {
        void checkSelection();
      }, 10);
    },
    true,
  );

  document.addEventListener(
    'keyup',
    (e) => {
      if (extensionInvalidated) return;
      if (e.key === 'Shift' || e.key.startsWith('Arrow')) {
        window.setTimeout(() => {
          void checkSelection();
        }, 10);
      }
    },
    true,
  );

  document.addEventListener(
    'mousedown',
    (e) => {
      if (askPopover && !askPopover.contains(e.target)) {
        hideAskPopover();
      }
    },
    true,
  );
})();
