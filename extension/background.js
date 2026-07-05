import { fetchBidQnA, generateBidQnA } from './lib/api.js';
import { answerExtensionProfileQuestion, isExtensionProfileQuestion } from './lib/extension-profile-ask.js';
import { getExtensionProfile } from './lib/storage.js';

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(() => {});

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setOptions({ path: 'sidepanel/index.html', enabled: true }).catch(() => {});
});

function normalizeQuestion(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

async function findExistingAnswer(bidId, question) {
  const history = await fetchBidQnA(bidId);
  if (!Array.isArray(history) || history.length === 0) return null;

  const normalized = normalizeQuestion(question);
  const match = history.find((entry) => normalizeQuestion(entry.question) === normalized);
  return match?.answer || null;
}

async function answerProfileQuestion(question) {
  const profile = await getExtensionProfile();
  return answerExtensionProfileQuestion(question, profile);
}

const selectionContext = {
  activeSidePanelView: 'status',
  activeDemoBidId: null,
};

async function loadSelectionContext() {
  const data = await chrome.storage.local.get(['activeSidePanelView', 'activeDemoBidId']);
  selectionContext.activeSidePanelView = data.activeSidePanelView || 'status';
  selectionContext.activeDemoBidId = data.activeDemoBidId || null;
}

void loadSelectionContext();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.activeSidePanelView) {
    selectionContext.activeSidePanelView = changes.activeSidePanelView.newValue || 'status';
  }
  if (changes.activeDemoBidId) {
    selectionContext.activeDemoBidId = changes.activeDemoBidId.newValue || null;
  }
});

function resolveSelectionMode(question) {
  const view = selectionContext.activeSidePanelView || 'status';
  const demoBidId = selectionContext.activeDemoBidId;

  if (view === 'home') {
    return { allowed: true, mode: 'homeFill' };
  }

  if (view === 'demo') {
    if (demoBidId) {
      return { allowed: true, mode: 'ask' };
    }

    if (question && isExtensionProfileQuestion(question)) {
      return { allowed: true, mode: 'ask' };
    }

    return { allowed: false };
  }

  if (question && isExtensionProfileQuestion(question)) {
    return { allowed: true, mode: 'ask' };
  }

  return { allowed: false };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'UPDATE_SELECTION_CONTEXT') {
    if (message.activeSidePanelView) {
      selectionContext.activeSidePanelView = message.activeSidePanelView;
    }
    if (message.activeDemoBidId !== undefined) {
      selectionContext.activeDemoBidId = message.activeDemoBidId || null;
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === 'CAN_USE_ASK') {
    sendResponse(resolveSelectionMode(message.question?.trim() || ''));
    return false;
  }

  if (message.type === 'HAS_ACTIVE_DEMO_BID') {
    chrome.storage.local.get(['activeDemoBidId']).then((data) => {
      sendResponse({ active: Boolean(data.activeDemoBidId) });
    });
    return true;
  }

  if (message.type === 'LOOKUP_QNA_ANSWER') {
    (async () => {
      const question = message.question?.trim();
      if (!question) {
        sendResponse({ ok: false, error: 'No text selected' });
        return;
      }

      if (isExtensionProfileQuestion(question)) {
        const answer = await answerProfileQuestion(question);
        sendResponse({ ok: true, answer: answer || '', cached: true, source: 'extensionProfile' });
        return;
      }

      const data = await chrome.storage.local.get(['activeDemoBidId']);
      if (!data.activeDemoBidId) {
        sendResponse({ ok: false, error: 'Open a completed bid in Demo first.' });
        return;
      }

      try {
        const answer = await findExistingAnswer(data.activeDemoBidId, question);
        sendResponse({ ok: true, answer: answer || '', cached: Boolean(answer) });
      } catch (err) {
        sendResponse({ ok: false, error: err.message || 'Failed to look up answer' });
      }
    })().catch((err) => {
      sendResponse({ ok: false, error: err.message || 'Failed to look up answer' });
    });

    return true;
  }

  if (message.type === 'ASK_SELECTED_TEXT') {
    (async () => {
      const question = message.question?.trim();
      if (!question) {
        sendResponse({ ok: false, error: 'No text selected' });
        return;
      }

      if (isExtensionProfileQuestion(question)) {
        const answer = await answerProfileQuestion(question);
        const data = await chrome.storage.local.get(['activeDemoBidId', 'activeDemoAppId']);
        if (data.activeDemoBidId) {
          await chrome.storage.local.set({
            pendingDemoQuestion: {
              question,
              answer,
              bidId: data.activeDemoBidId,
              appId: data.activeDemoAppId || data.activeDemoBidId,
              cached: true,
              source: 'extensionProfile',
              at: Date.now(),
            },
          });
        }

        sendResponse({ ok: true, answer, question, cached: true, source: 'extensionProfile' });
        return;
      }

      const data = await chrome.storage.local.get(['activeDemoBidId', 'activeDemoAppId']);
      if (!data.activeDemoBidId) {
        sendResponse({ ok: false, error: 'Open a completed bid in Demo first.' });
        return;
      }

      let answer = '';
      let cached = false;

      try {
        const existingAnswer = await findExistingAnswer(data.activeDemoBidId, question);
        if (existingAnswer) {
          answer = existingAnswer;
          cached = true;
        } else {
          const result = await generateBidQnA(data.activeDemoBidId, question);
          answer = result?.answer || '';
        }
      } catch (err) {
        sendResponse({ ok: false, error: err.message || 'Failed to generate answer' });
        return;
      }

      await chrome.storage.local.set({
        pendingDemoQuestion: {
          question,
          answer,
          bidId: data.activeDemoBidId,
          appId: data.activeDemoAppId || data.activeDemoBidId,
          cached,
          at: Date.now(),
        },
      });

      sendResponse({ ok: true, answer, question, cached });
    })().catch((err) => {
      sendResponse({ ok: false, error: err.message || 'Failed to generate answer' });
    });

    return true;
  }

  if (message.type === 'FILL_HOME_FIELD') {
    (async () => {
      const field = message.field?.trim();
      const value = message.value?.trim();
      if (!field || !value) {
        sendResponse({ ok: false, error: 'Missing field or value' });
        return;
      }

      await chrome.storage.local.set({
        pendingHomeFill: {
          field,
          value,
          at: Date.now(),
        },
      });
      sendResponse({ ok: true });
    })().catch((err) => {
      sendResponse({ ok: false, error: err.message || 'Failed to fill home field' });
    });

    return true;
  }

  return false;
});
