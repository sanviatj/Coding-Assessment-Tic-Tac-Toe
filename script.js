const cells = document.querySelectorAll('.cell');
const statusBanner = document.getElementById('status-banner');
const restartBtn = document.getElementById('restart-btn');
const resetScoreBtn = document.getElementById('reset-score-btn');
const modeButtons = document.querySelectorAll('.mode-btn');

const scoreXEl = document.getElementById('score-x');
const scoreOEl = document.getElementById('score-o');
const scoreDrawEl = document.getElementById('score-draw');
const nameXInput = document.getElementById('name-x');
const nameOInput = document.getElementById('name-o');

let boardState = Array(9).fill('');
let currentPlayer = 'X';
let gameActive = true;
let gameMode = 'ai'; // 'ai' atau 'pvp'
let scores = { X: 0, O: 0, draw: 0 };
let savedPvpNameO = 'Pemain 2';

const winningConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function getPlayerName(symbol) {
  if (symbol === 'X') {
    const val = nameXInput.value.trim();
    return val || (gameMode === 'ai' ? 'Kamu' : 'Pemain 1');
  } else {
    if (gameMode === 'ai') return 'Bot';
    const val = nameOInput.value.trim();
    return val || 'Pemain 2';
  }
}

function playTone(freq, type = 'sine', duration = 0.12) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Abaikan jika browser memblokir audio otomatis
  }
}

function updateStatusBanner() {
  if (!gameActive) return;
  statusBanner.classList.remove('win');
  const highlightClass = currentPlayer === 'X' ? 'highlight-x' : 'highlight-o';
  const activeName = getPlayerName(currentPlayer);

  if (gameMode === 'ai' && currentPlayer === 'O') {
    statusBanner.textContent = 'Bot sedang berpikir...';
  } else {
    statusBanner.innerHTML = `Giliran <span class="${highlightClass}">${escapeHTML(activeName)} (${currentPlayer})</span>`;
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function handleCellClick(e) {
  const cell = e.target;
  const index = Number(cell.dataset.index);

  if (boardState[index] !== '' || !gameActive) return;
  if (gameMode === 'ai' && currentPlayer === 'O') return;

  makeMove(index, currentPlayer);

  if (gameActive && gameMode === 'ai' && currentPlayer === 'O') {
    setBoardDisabled(true);
    setTimeout(() => {
      const botIndex = getBestBotMove();
      makeMove(botIndex, 'O');
      setBoardDisabled(false);
    }, 420);
  }
}

function makeMove(index, player) {
  boardState[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.classList.add('taken', player.toLowerCase());

  playTone(player === 'X' ? 520 : 390, 'triangle', 0.1);
  checkResult();
}

function checkResult() {
  let winningCombo = null;

  for (const condition of winningConditions) {
    const [a, b, c] = condition;
    if (boardState[a] && boardState[a] === boardState[b] && boardState[a] === boardState[c]) {
      winningCombo = condition;
      break;
    }
  }

  if (winningCombo) {
    gameActive = false;
    winningCombo.forEach(idx => cells[idx].classList.add('winner'));
    scores[currentPlayer]++;
    updateScoreboard();

    const winnerName = getPlayerName(currentPlayer);
    statusBanner.textContent = `${winnerName} Menang!`;
    statusBanner.classList.add('win');
    playTone(660, 'sine', 0.25);
    return;
  }

  if (!boardState.includes('')) {
    gameActive = false;
    scores.draw++;
    updateScoreboard();
    statusBanner.textContent = 'Permainan Seri!';
    playTone(280, 'sine', 0.2);
    return;
  }

  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  updateStatusBanner();
}

function getBestBotMove() {
  for (const [a, b, c] of winningConditions) {
    const line = [boardState[a], boardState[b], boardState[c]];
    if (line.filter(v => v === 'O').length === 2 && line.includes('')) {
      return [a, b, c][line.indexOf('')];
    }
  }

  for (const [a, b, c] of winningConditions) {
    const line = [boardState[a], boardState[b], boardState[c]];
    if (line.filter(v => v === 'X').length === 2 && line.includes('')) {
      return [a, b, c][line.indexOf('')];
    }
  }

  if (boardState[4] === '') return 4;

  const emptyIndices = boardState
    .map((val, idx) => (val === '' ? idx : null))
    .filter(val => val !== null);

  return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
}

function setBoardDisabled(state) {
  cells.forEach(cell => cell.classList.toggle('disabled', state));
}

function updateScoreboard() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.draw;
}

function restartRound() {
  boardState = Array(9).fill('');
  currentPlayer = 'X';
  gameActive = true;
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });
  updateStatusBanner();
}

function resetAllScores() {
  scores = { X: 0, O: 0, draw: 0 };
  updateScoreboard();
  restartRound();
}

function switchMode(selectedMode) {
  if (gameMode === 'pvp' && selectedMode === 'ai') {
    savedPvpNameO = nameOInput.value.trim() || 'Pemain 2';
  }

  gameMode = selectedMode;
  modeButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === selectedMode);
  });

  if (gameMode === 'ai') {
    if (nameXInput.value.trim() === 'Pemain 1') nameXInput.value = 'Kamu';
    nameOInput.value = 'Bot';
    nameOInput.disabled = true;
  } else {
    if (nameXInput.value.trim() === 'Kamu') nameXInput.value = 'Pemain 1';
    nameOInput.value = savedPvpNameO;
    nameOInput.disabled = false;
  }

  resetAllScores();
}

// Event listener saat nama diedit langsung
nameXInput.addEventListener('input', updateStatusBanner);
nameOInput.addEventListener('input', updateStatusBanner);

// Kembalikan nama default jika dikosongkan lalu keluar dari kolom input
nameXInput.addEventListener('blur', () => {
  if (!nameXInput.value.trim()) {
    nameXInput.value = gameMode === 'ai' ? 'Kamu' : 'Pemain 1';
    updateStatusBanner();
  }
});

nameOInput.addEventListener('blur', () => {
  if (!nameOInput.value.trim() && gameMode === 'pvp') {
    nameOInput.value = 'Pemain 2';
    updateStatusBanner();
  }
});

// Tekan Enter untuk selesai mengedit nama
[nameXInput, nameOInput].forEach(input => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
});

cells.forEach(cell => cell.addEventListener('click', handleCellClick));
restartBtn.addEventListener('click', restartRound);
resetScoreBtn.addEventListener('click', resetAllScores);
modeButtons.forEach(btn => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

updateStatusBanner();