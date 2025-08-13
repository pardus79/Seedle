'use strict';

const MAX_GUESSES = 6;
const STORAGE_KEY = 'seedle:v1';
const LOCAL_BIP39_PATH = 'bip39-english.txt';
const PERMUTATION_PATH = 'permutation.json';
const WORDLE_EPOCH_UTC = Date.UTC(2021, 5, 19); // 2021-06-19 (months are 0-indexed)
const PERMUTATION_SEED = 'seedle-v1-bip39-en';
const BIP39_SHA256 = '2F5EED53A4727B4BF8880D8F3F199EFC90E58503646D9FF8EFF3A2ED3B24DBDA';

/**
 * Basic utilities
 */
const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, children = []) => {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
};

function showToast(message, ms = 1400) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), ms);
}

function todayKeyUTC() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysSinceEpochUTC() {
  const todayUTC = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  return Math.floor((todayUTC - WORDLE_EPOCH_UTC) / (24 * 60 * 60 * 1000));
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Crypto
 */
async function sha256Hex(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(hash));
  return bytes.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * Seeded PRNG and deterministic permutation
 */
function xfnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
    h >>>= 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rng() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicPermutation(length, seedString) {
  const seed = xfnv1a(seedString);
  const rand = mulberry32(seed);
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Load local BIP39 words (no checksum enforced)
 */
async function fetchBip39Words() {
  const res = await fetch(LOCAL_BIP39_PATH, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load ${LOCAL_BIP39_PATH} (HTTP ${res.status})`);
  const text = await res.text();
  const words = text.split(/\r?\n/).map(w => w.trim().toLowerCase()).filter(Boolean);
  if (words.length === 0) throw new Error('Empty BIP39 list');
  return words;
}

async function fetchPermutation(expectedLength) {
  const res = await fetch(PERMUTATION_PATH, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load ${PERMUTATION_PATH} (HTTP ${res.status})`);
  const json = await res.json();
  if (json.seed !== PERMUTATION_SEED) throw new Error('Permutation seed mismatch');
  if (json.length !== expectedLength) throw new Error('Permutation length mismatch');
  if (!Array.isArray(json.permutation) || json.permutation.length !== expectedLength) throw new Error('Invalid permutation');
  return json.permutation;
}

/**
 * Daily selection (non-sequential, deterministic)
 */
function pickDailyAnswer(words, permutation) {
  const dayIndex = Math.abs(daysSinceEpochUTC());
  const mappedIndex = permutation[dayIndex % words.length];
  return words[mappedIndex];
}

/** Countdown to next UTC midnight */
function startCountdown() {
  const node = $('#countdownText');
  if (!node) return;
  function tick() {
    const now = new Date();
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const ms = Math.max(0, next - now.getTime());
    const totalMinutes = Math.floor(ms / (60 * 1000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    node.textContent = `New puzzle in ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  }
  tick();
  clearInterval(startCountdown._t);
  startCountdown._t = setInterval(tick, 1000);
}

/**
 * Create board and keyboard UI
 */
function buildBoard(wordLength) {
  const board = $('#board');
  board.innerHTML = '';
  for (let r = 0; r < MAX_GUESSES; r++) {
    const row = el('div', { className: 'board-row', role: 'row' });
    row.style.gridTemplateColumns = `repeat(${wordLength}, var(--tile-size))`;
    for (let c = 0; c < wordLength; c++) {
      row.appendChild(el('div', { className: 'tile', role: 'gridcell' }));
    }
    board.appendChild(row);
  }
}

const KB_LAYOUT = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm'
];

function buildKeyboard(onKey) {
  const kb = $('#keyboard');
  kb.innerHTML = '';
  const row1 = el('div', { className: 'kb-row' });
  for (const ch of KB_LAYOUT[0]) row1.appendChild(makeKey(ch, onKey));
  const row2 = el('div', { className: 'kb-row' });
  for (const ch of KB_LAYOUT[1]) row2.appendChild(makeKey(ch, onKey));
  const row3 = el('div', { className: 'kb-row' });
  row3.appendChild(makeKey('Enter', onKey, 'Enter'));
  for (const ch of KB_LAYOUT[2]) row3.appendChild(makeKey(ch, onKey));
  row3.appendChild(makeKey('Backspace', onKey, '⌫'));
  kb.appendChild(row1); kb.appendChild(row2); kb.appendChild(row3);
}

function makeKey(code, onKey, label = null) {
  const btn = el('button', { className: 'key', type: 'button' });
  btn.textContent = label ?? code;
  btn.dataset.key = code;
  btn.addEventListener('click', () => onKey(code));
  return btn;
}

/**
 * Guess evaluation
 */
function evaluateGuess(guess, answer) {
  const L = answer.length;
  const result = new Array(L).fill('absent');
  const answerCounts = new Map();
  for (let i = 0; i < L; i++) answerCounts.set(answer[i], (answerCounts.get(answer[i]) || 0) + 1);
  for (let i = 0; i < L; i++) if (guess[i] === answer[i]) { result[i] = 'correct'; answerCounts.set(guess[i], answerCounts.get(guess[i]) - 1); }
  for (let i = 0; i < L; i++) if (result[i] !== 'correct') {
    const ch = guess[i];
    const count = answerCounts.get(ch) || 0;
    if (count > 0) { result[i] = 'present'; answerCounts.set(ch, count - 1); }
  }
  return result;
}

function applyRowResult(rowIndex, guess, states) {
  const row = $('#board').children[rowIndex];
  for (let i = 0; i < guess.length; i++) {
    const tile = row.children[i];
    tile.classList.add(`state-${states[i]}`);
    tile.textContent = guess[i];
  }
}

function setRowText(rowIndex, text, wordLength) {
  const row = $('#board').children[rowIndex];
  for (let i = 0; i < wordLength; i++) {
    const tile = row.children[i];
    const ch = text[i] ?? '';
    tile.textContent = ch;
    tile.classList.toggle('filled', Boolean(ch));
  }
}

function setKeyboardState(guess, states) {
  const kb = $('#keyboard');
  const precedence = { absent: 0, present: 1, correct: 2 };
  for (let i = 0; i < guess.length; i++) {
    const ch = guess[i];
    const btn = kb.querySelector(`[data-key="${ch}"]`);
    if (!btn) continue;
    const newState = states[i];
    const prev = btn.dataset.state;
    if (!prev || precedence[newState] > precedence[prev]) {
      btn.dataset.state = newState;
      btn.classList.remove('state-absent', 'state-present', 'state-correct');
      btn.classList.add(`state-${newState}`);
    }
  }
}

/**
 * Game controller
 */
async function main() {
  const statusText = $('#statusText');
  const helpDialog = $('#helpDialog');
  $('#helpBtn').addEventListener('click', () => helpDialog.showModal());

  // Load words and permutation
  statusText.textContent = 'Loading BIP39 list…';
  let words;
  try {
    words = await fetchBip39Words();
  } catch (e) {
    console.error(e);
    statusText.textContent = 'Error: failed to load BIP39 word list';
    showToast('Failed to load word list');
    return;
  }

  let permutation;
  try {
    permutation = await fetchPermutation(words.length);
  } catch (e) {
    console.error(e);
    statusText.textContent = 'Error: failed to load permutation';
    showToast('Failed to load permutation');
    return;
  }

  const allowedAll = new Set(words);
  const solution = pickDailyAnswer(words, permutation);
  const wordLength = solution.length;

  statusText.textContent = `Daily puzzle: ${todayKeyUTC()}`;
  startCountdown();

  // Populate length link
  const lengthLink = $('#lengthLink');
  if (lengthLink) {
    lengthLink.href = `words.html?len=${wordLength}`;
    lengthLink.textContent = `All ${wordLength}-letter words`;  
  }

  buildBoard(wordLength);
  buildKeyboard(onKey);

  // Load persisted state for today
  const allState = loadState();
  const dayKey = todayKeyUTC();
  const state = allState[dayKey] || { guesses: [], states: [], finished: false, won: false, solution };
  allState[dayKey] = state;
  saveState(allState);

  // Restore board
  for (let i = 0; i < state.guesses.length; i++) {
    applyRowResult(i, state.guesses[i], state.states[i]);
    setKeyboardState(state.guesses[i], state.states[i]);
  }

  let currentRow = state.guesses.length;
  let currentText = '';

  function commitState() { allState[dayKey] = state; saveState(allState); }

  function onKey(code) {
    if (state.finished) return;

    if (/^[a-z]$/i.test(code)) {
      if (currentText.length < wordLength) {
        currentText += code.toLowerCase();
        setRowText(currentRow, currentText, wordLength);
      }
      return;
    }

    if (code === 'Backspace') {
      currentText = currentText.slice(0, -1);
      setRowText(currentRow, currentText, wordLength);
      return;
    }

    if (code === 'Enter') {
      if (currentText.length !== wordLength) { showToast('Not enough letters'); return; }
      if (!allowedAll.has(currentText)) { showToast('Not in BIP39 list'); return; }

      const evalStates = evaluateGuess(currentText, solution);
      state.guesses.push(currentText);
      state.states.push(evalStates);
      applyRowResult(currentRow, currentText, evalStates);
      setKeyboardState(currentText, evalStates);
      currentRow += 1;
      currentText = '';
      commitState();

      const won = evalStates.every(s => s === 'correct');
      if (won) { state.finished = true; state.won = true; commitState(); showToast('You Win!'); return; }
      if (currentRow >= MAX_GUESSES) { state.finished = true; state.won = false; commitState(); showToast(`Answer: ${solution.toUpperCase()}`); return; }
      return;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (typeof helpDialog.open === 'boolean' && helpDialog.open) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (/^[a-z]$/i.test(key) || key === 'Backspace' || key === 'Enter') { e.preventDefault(); onKey(key); }
  });

  // Share
  $('#shareBtn').addEventListener('click', async () => {
    const title = `Seedle ${todayKeyUTC()}`;
    let header = state.finished ? `${title} ${state.won ? state.guesses.length : 'X'}/${MAX_GUESSES}` : `${title} in-progress`;
    const rows = state.states.map(sts => sts.map(s => s === 'correct' ? '🟧' : s === 'present' ? '🟨' : '⬛').join(''));
    const text = [header, '', ...rows].join('\n');
    try { await navigator.clipboard.writeText(text); showToast('Result copied to clipboard'); } catch { showToast('Unable to copy'); }
  });
}

window.addEventListener('DOMContentLoaded', main);
