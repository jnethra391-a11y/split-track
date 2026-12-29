import { Player } from "./player.js";
import { Track } from "./track.js";
import { ObstacleManager } from "./obstacles.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const speedEl = document.getElementById("speed");
const bestScoreEl = document.getElementById("best-score");
const energyBarContainer = document.getElementById("energyBarContainer");
const energyFillEl = document.getElementById("energyFill");
const energyTextEl = document.getElementById("energyText");
const finalScoreEl = document.getElementById("finalScore");
const finalBestEl = document.getElementById("finalBest");
const gameOverTitleEl = document.getElementById("gameOverTitle");
const crashReasonEl = document.getElementById("crashReason");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const levelCompleteScreen = document.getElementById("levelCompleteScreen");
const completeScoreEl = document.getElementById("completeScore");
const completeBestEl = document.getElementById("completeBest");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");

const touchLeft = document.getElementById("touchLeft");
const touchRight = document.getElementById("touchRight");
const touchBoost = document.getElementById("touchBoost");

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
};

let bestScore = Number(localStorage.getItem("splitTrackBest") || 0);
bestScoreEl.textContent = bestScore;

let track;
let player;
let obstacles;
let state = "start"; // "start" | "playing" | "gameover"
let currentLevel = 1;
let score = 0;
let timeLeft = 60;
let energy = 100;
let baseSpeed = 320;
let lastTime = 0;

function resizeCanvas() {
  const container = canvas.parentElement;
  const rect = container.getBoundingClientRect();
  canvas.width = Math.max(280, Math.floor(rect.width));
  canvas.height = Math.max(360, Math.floor(rect.height));

  if (track) track.resize(canvas.width, canvas.height);
  if (player) player.resize(canvas.width, canvas.height);
}

function initGame() {
  resizeCanvas();
  track = new Track(canvas.width, canvas.height);
  player = new Player(canvas.width, canvas.height);
  const bounds = track.getBounds();
  const trackWidth = (bounds.right - bounds.left - track.islandWidth) / 2;
  player.x = bounds.left + trackWidth / 2;
  obstacles = new ObstacleManager();
  score = 0;
  timeLeft = 60;
  baseSpeed = 340;
  scoreEl.textContent = "0";
  timerEl.textContent = "60s";
}

function startGame(level = 1) {
  currentLevel = level;
  initGame();
  track.setLevel(currentLevel);
  if (currentLevel === 2) {
    baseSpeed = 400;
    timeLeft = 45;
    energy = 100;
    timerEl.textContent = "45s";
    energyBarContainer.style.display = "flex";
    energyFillEl.style.width = "100%";
    energyTextEl.textContent = "100%";
  } else {
    energyBarContainer.style.display = "none";
  }
  state = "playing";
  startScreen.classList.remove("active");
  gameOverScreen.classList.remove("active");
  levelCompleteScreen.classList.remove("active");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function triggerLevelComplete() {
  state = "gameover";
  const final = Math.floor(score);
  if (final > bestScore) {
    bestScore = final;
    localStorage.setItem("splitTrackBest", String(bestScore));
    bestScoreEl.textContent = bestScore;
  }
  const titleEl = levelCompleteScreen.querySelector("h1");
  const subtitleEl = levelCompleteScreen.querySelector(".subtitle");
  if (currentLevel === 2) {
    titleEl.textContent = "LEVEL 2 COMPLETE!";
    subtitleEl.textContent = "You conquered the Neon Sunset Split Track!";
    nextLevelBtn.textContent = "PLAY AGAIN";
  } else {
    titleEl.textContent = "LEVEL 1 COMPLETE!";
    subtitleEl.textContent = "Awesome driving! You mastered the Split Track.";
    nextLevelBtn.textContent = "NEXT LEVEL";
  }
  completeScoreEl.textContent = final;
  completeBestEl.textContent = bestScore;
  levelCompleteScreen.classList.add("active");
}

function triggerGameOver(reason = "Collision detected!", title = "CRASHED!") {
  state = "gameover";
  const final = Math.floor(score);
  if (final > bestScore) {
    bestScore = final;
    localStorage.setItem("splitTrackBest", String(bestScore));
    bestScoreEl.textContent = bestScore;
  }
  gameOverTitleEl.textContent = title;
  crashReasonEl.textContent = reason;
  finalScoreEl.textContent = final;
  finalBestEl.textContent = bestScore;
  gameOverScreen.classList.add("active");
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function update(dt) {
  timeLeft = Math.max(0, timeLeft - dt);
  timerEl.textContent = `${Math.ceil(timeLeft)}s`;
  if (timeLeft <= 0) {
    triggerLevelComplete();
    return;
  }

  if (currentLevel === 2) {
    // Reduce energy slowly (~1.4/sec) so 45s level finishes with ~37% energy to spare
    energy = Math.max(0, energy - dt * 1.4);
    const pct = Math.round(energy);
    energyFillEl.style.width = `${pct}%`;
    energyTextEl.textContent = `${pct}%`;
    if (energy <= 0) {
      triggerGameOver("You ran out of energy!");
      return;
    }
  }

  baseSpeed = Math.min(760, baseSpeed + dt * 8);

  let currentSpeed = baseSpeed;
  if (input.up) currentSpeed += 120;
  if (input.down) currentSpeed = Math.max(220, currentSpeed - 120);
  if (player.boostTimer > 0) currentSpeed += 200;

  // Keep camera, track scrolling, and obstacle movement synchronized to the same delta
  const bounds = track.getBounds();
  track.update(dt, currentSpeed);
  player.update(dt, input, bounds, track.getIslandWidthAt(player.y));
  obstacles.update(dt, currentSpeed, bounds, track.islandWidth, canvas.height);

  score += (currentSpeed * dt) / 25;
  scoreEl.textContent = Math.floor(score);
  speedEl.textContent = `${Math.round(currentSpeed * 0.35)} km/h`;

  const playerBox = player.getHitbox();

  // Check outer road boundary collision
  if (playerBox.x < bounds.left || playerBox.x + playerBox.width > bounds.right) {
    triggerGameOver("You hit the road boundary!");
    return;
  }

  // Check split-track median collision
  const medianRect = track.getMedianRect(player.y);
  if (medianRect && rectsOverlap(playerBox, medianRect)) {
    triggerGameOver("You hit the center barrier!");
    return;
  }

  // Check obstacle & pickup collisions
  for (let i = obstacles.items.length - 1; i >= 0; i--) {
    const item = obstacles.items[i];
    const itemBox = {
      x: item.x - item.width / 2,
      y: item.y - item.height / 2,
      width: item.width,
      height: item.height,
    };

    if (rectsOverlap(playerBox, itemBox)) {
      if (item.type === "traffic") {
        triggerGameOver("You crashed into an obstacle!");
        return;
      } else if (item.type === "switch") {
        track.triggerSwitch(3.5);
        score += 25;
        obstacles.items.splice(i, 1);
      } else if (item.type === "energy") {
        if (currentLevel === 2) {
          energy = Math.min(100, energy + 20);
        }
        score += 30;
        obstacles.items.splice(i, 1);
      } else if (item.type === "boost") {
        player.activateBoost(1.6);
        if (currentLevel === 2) energy = Math.min(100, energy + 12);
        obstacles.items.splice(i, 1);
      } else if (item.type === "coin") {
        score += 50;
        if (currentLevel === 2) energy = Math.min(100, energy + 8);
        obstacles.items.splice(i, 1);
      }
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  track.draw(ctx);
  obstacles.draw(ctx);
  player.draw(ctx);

  // Clear visual indicator when an environmental switch is active
  if (track.switchTimer > 0) {
    ctx.save();
    const bannerW = 220;
    const bannerH = 30;
    const bx = canvas.width / 2 - bannerW / 2;
    const by = 14;
    ctx.fillStyle = "rgba(13, 17, 23, 0.82)";
    ctx.strokeStyle = "#38ef7d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bannerW, bannerH, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#38ef7d";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`⇄ TRACK SWITCH ACTIVE (${track.switchTimer.toFixed(1)}s)`, canvas.width / 2, by + bannerH / 2);
    ctx.restore();
  }
}

function loop(now) {
  if (state !== "playing") return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  draw();

  if (state === "playing") {
    requestAnimationFrame(loop);
  }
}

// Keyboard controls
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    if (player) player.switchTrack(0);
  }
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    if (player) player.switchTrack(1);
  }
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") input.up = true;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") input.down = true;
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") input.up = false;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") input.down = false;
});

// Touch controls
function bindHold(btn, key) {
  const start = (e) => {
    e.preventDefault();
    input[key] = true;
  };
  const end = (e) => {
    e.preventDefault();
    input[key] = false;
  };
  btn.addEventListener("touchstart", start, { passive: false });
  btn.addEventListener("touchend", end);
  btn.addEventListener("touchcancel", end);
  btn.addEventListener("mousedown", start);
  btn.addEventListener("mouseup", end);
  btn.addEventListener("mouseleave", end);
}

touchLeft.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (player) player.switchTrack(0);
}, { passive: false });
touchLeft.addEventListener("mousedown", () => {
  if (player) player.switchTrack(0);
});

touchRight.addEventListener("touchstart", (e) => {
  e.preventDefault();
  if (player) player.switchTrack(1);
}, { passive: false });
touchRight.addEventListener("mousedown", () => {
  if (player) player.switchTrack(1);
});

bindHold(touchBoost, "up");

window.addEventListener("resize", () => {
  resizeCanvas();
  if (state !== "playing" && track && player) {
    draw();
  }
});

startBtn.addEventListener("click", () => startGame(1));
restartBtn.addEventListener("click", () => startGame(currentLevel));
nextLevelBtn.addEventListener("click", () => startGame(currentLevel === 1 ? 2 : 1));

// Initial render behind start screen
initGame();
draw();
