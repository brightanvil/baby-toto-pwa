const TOTAL = 49;
const NEED = 7;
let selected = new Set();
let selectionOrder = [];
let history = JSON.parse(localStorage.getItem('totoHistory') || '[]');

const grid = document.getElementById('grid');
const countEl = document.getElementById('count');
const selectedDisplay = document.getElementById('selected-display');
const numbersList = document.getElementById('numbers-list');
const playAgainBtn = document.getElementById('play-again');
const historyList = document.getElementById('history-list');

// Simple beep using Web Audio
function beep(freq = 600, duration = 0.08) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {}
}

function fanfare() {
  beep(523, 0.15);
  setTimeout(() => beep(659, 0.15), 120);
  setTimeout(() => beep(784, 0.25), 240);
}

function createTiles() {
  grid.innerHTML = '';
  for (let i = 1; i <= TOTAL; i++) {
    const tile = document.createElement('button');
    tile.className = 'number-tile';
    tile.textContent = i;
    tile.dataset.num = i;
    tile.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      selectNumber(i, tile);
    });
    tile.addEventListener('contextmenu', (e) => e.preventDefault());
    grid.appendChild(tile);
  }
}

function selectNumber(num, tile) {
  if (selected.size >= NEED) return;
  if (selected.has(num)) return;

  selected.add(num);
  selectionOrder.push(num);
  tile.classList.add('selected');
  beep(500 + num * 5);
  updateCount();

  if (selected.size === NEED) {
    completeSelection();
  }
}

function updateCount() {
  countEl.textContent = selected.size;
}

function completeSelection() {
  const allNums = Array.from(selected).sort((a, b) => a - b);
  // Last selected is the Additional Number (or pick one if preferred)
  const additional = selectionOrder[selectionOrder.length - 1];
  const main = allNums.filter(n => n !== additional);
  
  // Save to history
  const entry = {
    main: main,
    additional: additional,
    numbers: allNums,
    time: new Date().toISOString(),
    id: Date.now()
  };
  history.unshift(entry);
  if (history.length > 20) history.pop();
  localStorage.setItem('totoHistory', JSON.stringify(history));
  renderHistory();

  // Show display
  numbersList.innerHTML = 
    main.map(n => `<span>${n}</span>`).join('') +
    `<span class="additional">${additional}</span>`;
  selectedDisplay.classList.remove('hidden');
  fanfare();

  // Disable grid
  document.querySelectorAll('.number-tile').forEach(t => t.classList.add('disabled'));
}

function reset() {
  selected.clear();
  selectionOrder = [];
  selectedDisplay.classList.add('hidden');
  createTiles();
  updateCount();
}

function renderHistory() {
  historyList.innerHTML = '';
  if (history.length === 0) {
    historyList.innerHTML = '<li style="justify-content:center;color:#888;">No selections yet. Let the baby press!</li>';
    return;
  }
  history.slice(0, 10).forEach(entry => {
    const li = document.createElement('li');
    const time = new Date(entry.time).toLocaleString('en-SG', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const mainStr = (entry.main || entry.numbers.slice(0,6)).join(' • ');
    const addStr = entry.additional ? ` + ${entry.additional}` : '';
    li.innerHTML = `
      <span class="history-numbers">${mainStr}${addStr}</span>
      <span class="history-time">${time}</span>
    `;
    historyList.appendChild(li);
  });
}

playAgainBtn.addEventListener('click', reset);

// Init
createTiles();
updateCount();
renderHistory();

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
