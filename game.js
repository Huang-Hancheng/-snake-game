const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const difficultyEl = document.getElementById("difficulty");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");

const gridSize = 20;
const tileCount = canvas.width / gridSize;
const legacyBestScoreKey = "cuteSnakeBestScore";
const bestScoreKeyPrefix = "cuteSnakeBestScore:";

const difficulties = {
  easy: { label: "简单", speed: 170, obstacles: 5 },
  normal: { label: "普通", speed: 130, obstacles: 9 },
  hard: { label: "困难", speed: 95, obstacles: 15 }
};

let snake;
let food;
let obstacles;
let direction;
let nextDirection;
let score;
let bestScore;
let tickTimer;
let currentSpeed;
let isRunning;
let isPaused;
let isGameOver;

function getCurrentDifficultyKey() {
  return difficultyEl.value;
}

function getBestScoreKey(difficultyKey = getCurrentDifficultyKey()) {
  return `${bestScoreKeyPrefix}${difficultyKey}`;
}

function readBestScore(difficultyKey = getCurrentDifficultyKey()) {
  return Number(localStorage.getItem(getBestScoreKey(difficultyKey))) || 0;
}

function saveBestScore(value, difficultyKey = getCurrentDifficultyKey()) {
  localStorage.setItem(getBestScoreKey(difficultyKey), String(value));
}

function migrateLegacyBestScore() {
  const legacyBestScore = Number(localStorage.getItem(legacyBestScoreKey)) || 0;
  const normalBestScore = readBestScore("normal");
  if (legacyBestScore > normalBestScore) {
    saveBestScore(legacyBestScore, "normal");
  }
}

function cellsEqual(a, b) {
  return a.x === b.x && a.y === b.y;
}

function randomCell() {
  return {
    x: Math.floor(Math.random() * tileCount),
    y: Math.floor(Math.random() * tileCount)
  };
}

function cellIsOccupied(cell, includeFood = true) {
  const inSnake = snake.some((part) => cellsEqual(part, cell));
  const inObstacle = obstacles.some((rock) => cellsEqual(rock, cell));
  const onFood = includeFood && food && cellsEqual(food, cell);
  return inSnake || inObstacle || onFood;
}

function createFreeCell(includeFood = true) {
  let cell = randomCell();
  while (cellIsOccupied(cell, includeFood)) {
    cell = randomCell();
  }
  return cell;
}

function createObstacles(count) {
  obstacles = [];
  while (obstacles.length < count) {
    const cell = createFreeCell(false);
    const nearStart = Math.abs(cell.x - 6) < 4 && Math.abs(cell.y - 14) < 4;
    if (!nearStart) {
      obstacles.push(cell);
    }
  }
}

function resetGame(showReady = true) {
  const difficulty = difficulties[difficultyEl.value];
  bestScore = readBestScore();
  snake = [
    { x: 6, y: 14 },
    { x: 5, y: 14 },
    { x: 4, y: 14 }
  ];
  food = null;
  obstacles = [];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  currentSpeed = difficulty.speed;
  isRunning = false;
  isPaused = false;
  isGameOver = false;
  clearInterval(tickTimer);
  createObstacles(difficulty.obstacles);
  food = createFreeCell(false);
  updateScore();
  draw();

  if (showReady) {
    showOverlay("准备开始", `当前难度：${difficulty.label}。用方向键或 WASD 控制小蛇。`);
  }
}

function updateScore() {
  scoreEl.textContent = score;
  bestScoreEl.textContent = bestScore;
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.add("is-visible");
}

function hideOverlay() {
  overlay.classList.remove("is-visible");
}

function startLoop() {
  clearInterval(tickTimer);
  tickTimer = setInterval(moveSnake, currentSpeed);
}

function startGame() {
  if (isGameOver) {
    resetGame(false);
  }
  if (!isRunning) {
    isRunning = true;
    isPaused = false;
    hideOverlay();
    startLoop();
  }
}

function togglePause() {
  if (!isRunning || isGameOver) {
    return;
  }

  isPaused = !isPaused;
  if (isPaused) {
    clearInterval(tickTimer);
    showOverlay("已暂停", "点击继续，或者按空格键回到游戏。");
    pauseBtn.textContent = "继续";
  } else {
    hideOverlay();
    startLoop();
    pauseBtn.textContent = "暂停";
  }
}

function restartGame() {
  pauseBtn.textContent = "暂停";
  resetGame();
}

function changeDirection(newDirection) {
  if (newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0) {
    return;
  }
  nextDirection = newDirection;
}

function moveSnake() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  const willEat = cellsEqual(head, food);
  const hitWall = head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount;
  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((part) => cellsEqual(part, head));
  const hitObstacle = obstacles.some((rock) => cellsEqual(rock, head));

  if (hitWall || hitSelf || hitObstacle) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += 10;
    food = createFreeCell(false);
    speedUpIfNeeded();
    updateBestScore();
    updateScore();
  } else {
    snake.pop();
  }

  draw();
}

function speedUpIfNeeded() {
  const difficulty = difficulties[difficultyEl.value];
  const steps = Math.floor(score / 50);
  const nextSpeed = Math.max(55, difficulty.speed - steps * 8);
  if (nextSpeed !== currentSpeed) {
    currentSpeed = nextSpeed;
    startLoop();
  }
}

function updateBestScore() {
  if (score > bestScore) {
    bestScore = score;
    saveBestScore(bestScore);
  }
}

function endGame() {
  clearInterval(tickTimer);
  isRunning = false;
  isGameOver = true;
  pauseBtn.textContent = "暂停";
  updateBestScore();
  updateScore();
  draw();
  showOverlay("游戏结束", `最终分数：${score}。点击开始或重开再来一局。`);
}

function drawRoundedCell(cell, color, inset = 2, radius = 8) {
  const x = cell.x * gridSize + inset;
  const y = cell.y * gridSize + inset;
  const size = gridSize - inset * 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.fill();
}

function drawBoard() {
  ctx.fillStyle = "#f7ffe9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(81, 130, 85, 0.08)";
  ctx.lineWidth = 1;
  for (let line = 0; line <= tileCount; line += 1) {
    const pos = line * gridSize;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((part, index) => {
    const isHead = index === 0;
    drawRoundedCell(part, isHead ? "#42b871" : index % 2 ? "#7edb8d" : "#63c884", 2, 7);

    if (isHead) {
      const centerX = part.x * gridSize + gridSize / 2;
      const centerY = part.y * gridSize + gridSize / 2;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(centerX - 4, centerY - 3, 2.2, 0, Math.PI * 2);
      ctx.arc(centerX + 4, centerY - 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#27313b";
      ctx.beginPath();
      ctx.arc(centerX - 4, centerY - 3, 1.1, 0, Math.PI * 2);
      ctx.arc(centerX + 4, centerY - 3, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawFood() {
  const x = food.x * gridSize + gridSize / 2;
  const y = food.y * gridSize + gridSize / 2;
  ctx.fillStyle = "#fa5f7c";
  ctx.beginPath();
  ctx.arc(x, y + 1, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffcf5b";
  ctx.beginPath();
  ctx.arc(x - 2, y - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#4caf6e";
  ctx.beginPath();
  ctx.ellipse(x + 4, y - 8, 4, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacles() {
  obstacles.forEach((rock) => {
    drawRoundedCell(rock, "#8d6b55", 3, 6);
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.beginPath();
    ctx.arc(rock.x * gridSize + 8, rock.y * gridSize + 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function draw() {
  drawBoard();
  drawObstacles();
  drawFood();
  drawSnake();
}

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: { x: 0, y: -1 },
    KeyW: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    KeyS: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    KeyA: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    KeyD: { x: 1, y: 0 }
  };

  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (keyMap[event.code]) {
    event.preventDefault();
    changeDirection(keyMap[event.code]);
    if (!isRunning && !isGameOver) {
      startGame();
    }
  }
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
restartBtn.addEventListener("click", restartGame);
difficultyEl.addEventListener("change", restartGame);

migrateLegacyBestScore();
bestScore = readBestScore();
resetGame();
