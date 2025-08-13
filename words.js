'use strict';

const LOCAL_BIP39_PATH = 'bip39-english.txt';

async function loadWords() {
  const res = await fetch(LOCAL_BIP39_PATH, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to load word list');
  const text = await res.text();
  return text.split(/\r?\n/).map(w => w.trim().toLowerCase()).filter(Boolean);
}

function getLenFromQuery() {
  const u = new URL(location.href);
  const len = parseInt(u.searchParams.get('len') || '5', 10);
  return Number.isFinite(len) && len >= 3 ? len : 5;
}

function setLenInQuery(len) {
  const u = new URL(location.href);
  u.searchParams.set('len', String(len));
  history.replaceState(null, '', u.toString());
}

function render(words, len) {
  const grid = document.getElementById('grid');
  const title = document.getElementById('title');
  const count = document.getElementById('count');
  grid.innerHTML = '';
  const filtered = words.filter(w => w.length === len);
  for (const w of filtered) {
    const div = document.createElement('div');
    div.className = 'chip';
    div.textContent = w;
    grid.appendChild(div);
  }
  title.textContent = `BIP39 words of length ${len}`;
  count.textContent = `(${filtered.length})`;
}

async function main() {
  let words;
  try { words = await loadWords(); } catch (e) { alert(e.message); return; }
  const lenSelect = document.getElementById('lenSelect');
  const lengths = Array.from(new Set(words.map(w => w.length))).sort((a,b)=>a-b);
  for (const l of lengths) {
    const opt = document.createElement('option');
    opt.value = String(l);
    opt.textContent = `${l}`;
    lenSelect.appendChild(opt);
  }
  let len = getLenFromQuery();
  if (!lengths.includes(len)) len = lengths[0];
  lenSelect.value = String(len);
  render(words, len);

  lenSelect.addEventListener('change', () => {
    const newLen = parseInt(lenSelect.value, 10);
    setLenInQuery(newLen);
    render(words, newLen);
  });
}

window.addEventListener('DOMContentLoaded', main);
