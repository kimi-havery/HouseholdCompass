// 家計コンパス — store.js
//
// Everything the user types lives only in this browser's local
// storage. Nothing is sent anywhere; clearing the browser's data
// returns the site to its sample rows. Keys are namespaced so the
// site never collides with another site's storage.

const STORE_NS = 'household-compass-v2';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(`${STORE_NS}:${key}`);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (_e) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(`${STORE_NS}:${key}`, JSON.stringify(value));
  } catch (_e) {
    // Storage full or unavailable (private mode): the site keeps
    // working in memory for this visit; the change just won't stick.
  }
}

function clearKey(key) {
  try {
    window.localStorage.removeItem(`${STORE_NS}:${key}`);
  } catch (_e) { /* ignore */ }
}

// --- Ledger ---------------------------------------------------------------
function fetchLedger() {
  const rows = readJson('ledger', null);
  if (!Array.isArray(rows)) return LEDGER_SAMPLE.map((r) => ({ ...r }));
  return rows;
}

function keepLedger(rows) {
  writeJson('ledger', rows);
}

function dropLedger() {
  clearKey('ledger');
  return LEDGER_SAMPLE.map((r) => ({ ...r }));
}

// --- Subscriptions --------------------------------------------------------
function fetchSubs() {
  const rows = readJson('subs', null);
  if (!Array.isArray(rows)) return SUB_SAMPLE.map((s) => ({ ...s }));
  return rows;
}

function keepSubs(rows) {
  writeJson('subs', rows);
}

// --- Review checklist -----------------------------------------------------
function fetchDoneSteps() {
  const ids = readJson('done-steps', null);
  return Array.isArray(ids) ? ids : [];
}

function keepDoneSteps(ids) {
  writeJson('done-steps', ids);
}

// A short id for rows the user adds (date-based, good enough here).
function freshId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1296).toString(36)}`;
}
