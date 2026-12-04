// View Navigation
const views = {
  mode: document.getElementById('step-mode'),
  setupAi: document.getElementById('step-setup-ai'),
  setupPvp: document.getElementById('step-setup-pvp'),
  game: document.getElementById('step-game')
};

const modeCards = document.querySelectorAll('.mode-card');
const roleCards = document.querySelectorAll('.role-card');
const backButtons = document.querySelectorAll('.back-btn[data-target]');
const changeModeBtn = document.getElementById('change-mode-btn');
const activeModeBadge = document.getElementById('active-mode-badge');

// Setup Inputs
const setupNameAi = document.getElementById('setup-name-ai');
const setupNameP1 = document.getElementById('setup-name-p1');
const setupNameP2 = document.getElementById('setup-name-p2');
const startAiBtn = document.getElementById('start-ai-btn');
const startPvpBtn = document.getElementById('start-pvp-btn');

// Game Elements
const cells = document.querySelectorAll('.cell');
const statusBanner = document.getElementById('status-banner');
const restartBtn = document.getElementById('restart-btn');
const resetScoreBtn = document.getElementById('reset-score-btn');

const scoreXEl = document.getElementById('score-x');
const scoreOEl = document.getElementById('score-o');
const scoreDrawEl = document.getElementById('score-draw');
const nameXInput = document.getElementById('name-x');
const nameOInput = document.getElementById('name-o');

// Game State
let boardState = Array(9).fill('');
let currentPlayer = 'X';
let gameActive = false;
let gameMode = 'ai'; // 'ai' or 'pvp'
let humanRole = 'X'; // 'X' or 'O' in 'ai' mode
let botMoveTimer = null;
let scores = { X: 0, O: 0, draw: 0 };

const winningConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function showView(viewKey) {
  Object.values(views).forEach(v => v.classList.remove('active'));
  views[viewKey].classList.add('active');
}

function getBotSymbol() {
  return humanRole === 'X' ? 'O' : 'X';
}

function getPlayerName(symbol) {
  const val = symbol === 'X' ? nameXInput.value.trim() : nameOInput.value.trim();
  if (gameMode === 'ai') {
    return symbol === humanRole ? (val || 'You') : 'Bot';
  }
  return val || (symbol === 'X' ? 'Player 1' : 'Player 2');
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
    // Ignore if browser blocks autoplay audio
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function updateStatusBanner() {
  if (!gameActive) return;
  statusBanner.classList.remove('win');
  const highlightClass = currentPlayer === 'X' ? 'highlight-x' : 'highlight-o';
  const activeName = getPlayerName(currentPlayer);

  if (gameMode === 'ai' && currentPlayer === getBotSymbol()) {
    statusBanner.textContent = 'Bot is thinking...';
  } else {
    statusBanner.innerHTML = `<span class="${highlightClass}">${escapeHTML(activeName)} (${currentPlayer})</span>'s Turn`;
  }
}

function triggerBotTurn() {
  const botSym = getBotSymbol();
  setBoardDisabled(true);
  clearTimeout(botMoveTimer);

  botMoveTimer = setTimeout(() => {
    if (!gameActive || gameMode !== 'ai' || currentPlayer !== botSym) {
      setBoardDisabled(false);
      return;
    }
    const botIndex = getBestBotMove();
    if (botIndex !== undefined) {
      makeMove(botIndex, botSym);
    }
    setBoardDisabled(false);
  }, 420);
}

function handleCellClick(e) {
  const cell = e.target;
  const index = Number(cell.dataset.index);

  if (boardState[index] !== '' || !gameActive) return;
  if (gameMode === 'ai' && currentPlayer !== humanRole) return;

  makeMove(index, currentPlayer);

  if (gameActive && gameMode === 'ai' && currentPlayer === getBotSymbol()) {
    triggerBotTurn();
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
    statusBanner.textContent = `${winnerName} Wins!`;
    statusBanner.classList.add('win');
    playTone(660, 'sine', 0.25);
    return;
  }

  if (!boardState.includes('')) {
    gameActive = false;
    scores.draw++;
    updateScoreboard();
    statusBanner.textContent = "It's a Draw!";
    playTone(280, 'sine', 0.2);
    return;
  }

  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  updateStatusBanner();
}

function getBestBotMove() {
  const botSym = getBotSymbol();
  const oppSym = humanRole;

  for (const [a, b, c] of winningConditions) {
    const line = [boardState[a], boardState[b], boardState[c]];
    if (line.filter(v => v === botSym).length === 2 && line.includes('')) {
      return [a, b, c][line.indexOf('')];
    }
  }

  for (const [a, b, c] of winningConditions) {
    const line = [boardState[a], boardState[b], boardState[c]];
    if (line.filter(v => v === oppSym).length === 2 && line.includes('')) {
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
  clearTimeout(botMoveTimer);
  setBoardDisabled(false);
  boardState = Array(9).fill('');
  currentPlayer = 'X';
  gameActive = true;
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });
  updateStatusBanner();

  if (gameMode === 'ai' && humanRole === 'O') {
    triggerBotTurn();
  }
}

function resetAllScores() {
  scores = { X: 0, O: 0, draw: 0 };
  updateScoreboard();
  restartRound();
}

// --- SETUP FLOW EVENT LISTENERS ---

// Step 1: Select Mode
modeCards.forEach(card => {
  card.addEventListener('click', () => {
    gameMode = card.dataset.mode;
    if (gameMode === 'ai') {
      showView('setupAi');
      setupNameAi.focus();
    } else {
      showView('setupPvp');
      setupNameP1.focus();
    }
  });
});

// Step 2A: Select Role X or O in vs Bot Setup
roleCards.forEach(card => {
  card.addEventListener('click', () => {
    humanRole = card.dataset.role;
    roleCards.forEach(c => c.classList.toggle('active', c.dataset.role === humanRole));
  });
});

// Launch vs Bot Game
function launchAiGame() {
  const playerName = setupNameAi.value.trim() || 'You';
  activeModeBadge.textContent = `vs Bot • You (${humanRole})`;

  if (humanRole === 'X') {
    nameXInput.value = playerName;
    nameXInput.disabled = false;
    nameOInput.value = 'Bot';
    nameOInput.disabled = true;
  } else {
    nameXInput.value = 'Bot';
    nameXInput.disabled = true;
    nameOInput.value = playerName;
    nameOInput.disabled = false;
  }

  showView('game');
  resetAllScores();
}

// Launch 2 Players Game
function launchPvpGame() {
  const p1Name = setupNameP1.value.trim() || 'Player 1';
  const p2Name = setupNameP2.value.trim() || 'Player 2';
  activeModeBadge.textContent = '2 Players';

  nameXInput.value = p1Name;
  nameXInput.disabled = false;
  nameOInput.value = p2Name;
  nameOInput.disabled = false;

  showView('game');
  resetAllScores();
}

startAiBtn.addEventListener('click', launchAiGame);
startPvpBtn.addEventListener('click', launchPvpGame);

// Press Enter in setup inputs to start immediately
setupNameAi.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') launchAiGame();
});
[setupNameP1, setupNameP2].forEach(input => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') launchPvpGame();
  });
});

// Back & Change Mode Buttons
backButtons.forEach(btn => {
  btn.addEventListener('click', () => showView('mode'));
});

changeModeBtn.addEventListener('click', () => {
  clearTimeout(botMoveTimer);
  gameActive = false;
  showView('mode');
});

// Live inline name editing on scoreboard
nameXInput.addEventListener('input', updateStatusBanner);
nameOInput.addEventListener('input', updateStatusBanner);

nameXInput.addEventListener('blur', () => {
  if (!nameXInput.value.trim()) {
    nameXInput.value = gameMode === 'ai' ? 'You' : 'Player 1';
    updateStatusBanner();
  }
});

nameOInput.addEventListener('blur', () => {
  if (!nameOInput.value.trim()) {
    nameOInput.value = 'Player 2';
    updateStatusBanner();
  }
});

[nameXInput, nameOInput].forEach(input => {
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
  });
});

cells.forEach(cell => cell.addEventListener('click', handleCellClick));
restartBtn.addEventListener('click', restartRound);
resetScoreBtn.addEventListener('click', resetAllScores);