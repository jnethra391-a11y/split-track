const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const healthEl = document.getElementById("health");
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
const levelSelectScreen = document.getElementById("levelSelectScreen");
const pauseScreen = document.getElementById("pauseScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const levelCompleteScreen = document.getElementById("levelCompleteScreen");
const level2StartScreen = document.getElementById("level2StartScreen");
const completeScoreEl = document.getElementById("completeScore");
const completeBestEl = document.getElementById("completeBest");
const startBtn = document.getElementById("startBtn");
const levelSelectBtn = document.getElementById("levelSelectBtn");
const selectLevel1Btn = document.getElementById("selectLevel1Btn");
const selectLevel2Btn = document.getElementById("selectLevel2Btn");
const levelSelectBackBtn = document.getElementById("levelSelectBackBtn");
const pauseBtn = document.getElementById("pauseBtn");
const hudRestartBtn = document.getElementById("hudRestartBtn");
const hudMenuBtn = document.getElementById("hudMenuBtn");
const resumeBtn = document.getElementById("resumeBtn");
const pauseRestartBtn = document.getElementById("pauseRestartBtn");
const pauseMenuBtn = document.getElementById("pauseMenuBtn");
const restartBtn = document.getElementById("restartBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const completeMenuBtn = document.getElementById("completeMenuBtn");
const startLevel2Btn = document.getElementById("startLevel2Btn");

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

let level2Unlocked = localStorage.getItem("splitTrackLevel2Unlocked") === "true";
function updateLevel2LockUI() {
  if (level2Unlocked) {
    selectLevel2Btn.disabled = false;
    selectLevel2Btn.textContent = "LEVEL 2";
  } else {
    selectLevel2Btn.disabled = true;
    selectLevel2Btn.textContent = "🔒 LEVEL 2";
  }
}
updateLevel2LockUI();

let track;
let player;
let obstacles;
let state = "start"; // "start" | "playing" | "gameover"
let currentLevel = 1;
let score = 0;
let health = 3;
let invulnTimer = 0;
let timeLeft = 60;
let energy = 100;
let baseSpeed = 320;
let lastTime = 0;

let activeHint = "";
let hintTimer = 0;
let shownHints = new Set();
let celebrationParticles = [];

function showHint(id, text, duration = 4) {
  if (shownHints.has(id) || hintTimer > 0) return;
  shownHints.add(id);
  activeHint = text;
  hintTimer = duration;
}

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
  health = 3;
  invulnTimer = 0;
  timeLeft = 60;
  baseSpeed = 340;
  scoreEl.textContent = "0";
  healthEl.textContent = "❤️❤️❤️";
  timerEl.textContent = "60s";
}

function startGame(level = 1) {
  currentLevel = level;
  initGame();
  track.setLevel(currentLevel);
  player.setLevel(currentLevel);
  if (currentLevel === 2) {
    baseSpeed = 360;
    timeLeft = 60;
    energy = 100;
    timerEl.textContent = "60s";
    energyBarContainer.style.display = "flex";
    energyFillEl.style.width = "100%";
    energyTextEl.textContent = "100%";
    shownHints.clear();
    activeHint = "";
    hintTimer = 0;
    showHint("switch_tracks", "Tip: Press ← / → (or A / D) to switch tracks smoothly!");
  } else {
    energyBarContainer.style.display = "none";
    activeHint = "";
    hintTimer = 0;
  }
  state = "playing";
  startScreen.classList.remove("active");
  levelSelectScreen.classList.remove("active");
  pauseScreen.classList.remove("active");
  gameOverScreen.classList.remove("active");
  levelCompleteScreen.classList.remove("active");
  level2StartScreen.classList.remove("active");
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function showMainMenu() {
  state = "start";
  initGame();
  draw();
  levelSelectScreen.classList.remove("active");
  pauseScreen.classList.remove("active");
  gameOverScreen.classList.remove("active");
  levelCompleteScreen.classList.remove("active");
  level2StartScreen.classList.remove("active");
  startScreen.classList.add("active");
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    pauseScreen.classList.add("active");
  } else if (state === "paused") {
    state = "playing";
    pauseScreen.classList.remove("active");
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }
}

function spawnCelebration() {
  celebrationParticles = [];
  const colors = ["#00e5ff", "#38ef7d", "#ffd166", "#ff4d8d", "#a855f7"];
  for (let i = 0; i < 65; i++) {
    celebrationParticles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.5,
      vx: (Math.random() - 0.5) * 140,
      vy: 90 + Math.random() * 140,
      size: 5 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 8,
    });
  }
}

function celebrationLoop(now) {
  if (state !== "complete") return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  draw();

  for (const p of celebrationParticles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vRot * dt;
    if (p.y > canvas.height + 20) {
      p.y = -15;
      p.x = Math.random() * canvas.width;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  }

  requestAnimationFrame(celebrationLoop);
}

function triggerLevelComplete() {
  state = "complete";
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
    spawnCelebration();
    lastTime = performance.now();
    requestAnimationFrame(celebrationLoop);
  } else {
    level2Unlocked = true;
    localStorage.setItem("splitTrackLevel2Unlocked", "true");
    updateLevel2LockUI();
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
  if (invulnTimer > 0) {
    invulnTimer = Math.max(0, invulnTimer - dt);
  }
  timeLeft = Math.max(0, timeLeft - dt);
  timerEl.textContent = `${Math.ceil(timeLeft)}s`;
  if (timeLeft <= 0) {
    triggerLevelComplete();
    return;
  }

  if (currentLevel === 2) {
    if (hintTimer > 0) {
      hintTimer = Math.max(0, hintTimer - dt);
    } else {
      activeHint = "";
    }

    // Contextual Level 2 hints
    if (energy < 80 || obstacles.items.some((i) => i.type === "energy")) {
      showHint("energy_recovery", "Tip: Collect green +E pickups to restore your Energy!");
    } else if (obstacles.items.some((i) => i.type === "switch")) {
      showHint("env_switch", "Tip: Drive over green ⇄ pads to trigger a track switch!");
    } else if (obstacles.items.some((i) => i.type === "traffic")) {
      showHint("avoid_obstacles", "Tip: Switch to the open track to dodge upcoming obstacles!");
    } else if (timeLeft <= 20 || energy < 50) {
      showHint("finish_strong", "Tip: Keep dodging obstacles and watch your Energy to finish!");
    }

    // Reduce energy very slowly (~0.9/sec) so players have plenty of energy
    energy = Math.max(0, energy - dt * 0.9);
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
        obstacles.items.splice(i, 1);
        if (invulnTimer <= 0) {
          health = Math.max(0, health - 1);
          healthEl.textContent = "❤️".repeat(health) + "🖤".repeat(3 - health);
          invulnTimer = 1.2;
          if (health <= 0) {
            triggerGameOver("You ran out of health!");
            return;
          }
        }
      } else if (item.type === "switch") {
        track.triggerSwitch(3.5);
        score += 25;
        obstacles.items.splice(i, 1);
      } else if (item.type === "energy") {
        if (currentLevel === 2) {
          energy = Math.min(100, energy + 25);
        }
        score += 30;
        obstacles.items.splice(i, 1);
      } else if (item.type === "health") {
        if (health < 3) {
          health += 1;
          healthEl.textContent = "❤️".repeat(health) + "🖤".repeat(3 - health);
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
  if (invulnTimer <= 0 || Math.floor(invulnTimer * 12) % 2 === 0) {
    player.draw(ctx);
  }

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

  // Contextual Level 2 gameplay hint banner
  if (currentLevel === 2 && hintTimer > 0 && activeHint) {
    ctx.save();
    const padX = 16;
    ctx.font = "bold 12px sans-serif";
    const textW = ctx.measureText(activeHint).width;
    const boxW = Math.min(canvas.width - 24, textW + padX * 2);
    const boxH = 30;
    const bx = canvas.width / 2 - boxW / 2;
    const by = canvas.height - 38;

    ctx.fillStyle = "rgba(13, 17, 23, 0.85)";
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f0f6fc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(activeHint, canvas.width / 2, by + boxH / 2, boxW - 16);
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
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.right = true;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") input.up = true;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") input.down = true;
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.right = false;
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

bindHold(touchLeft, "left");
bindHold(touchRight, "right");
bindHold(touchBoost, "up");

window.addEventListener("resize", () => {
  resizeCanvas();
  if (state !== "playing" && track && player) {
    draw();
  }
});

startBtn.addEventListener("click", () => startGame(1));
levelSelectBtn.addEventListener("click", () => {
  startScreen.classList.remove("active");
  levelSelectScreen.classList.add("active");
});
selectLevel1Btn.addEventListener("click", () => startGame(1));
selectLevel2Btn.addEventListener("click", () => {
  levelSelectScreen.classList.remove("active");
  level2StartScreen.classList.add("active");
});
levelSelectBackBtn.addEventListener("click", () => {
  levelSelectScreen.classList.remove("active");
  startScreen.classList.add("active");
});
pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);
hudRestartBtn.addEventListener("click", () => startGame(currentLevel));
pauseRestartBtn.addEventListener("click", () => startGame(currentLevel));
hudMenuBtn.addEventListener("click", showMainMenu);
pauseMenuBtn.addEventListener("click", showMainMenu);
gameOverMenuBtn.addEventListener("click", showMainMenu);
completeMenuBtn.addEventListener("click", showMainMenu);
restartBtn.addEventListener("click", () => startGame(currentLevel));
nextLevelBtn.addEventListener("click", () => {
  if (currentLevel === 1) {
    levelCompleteScreen.classList.remove("active");
    level2StartScreen.classList.add("active");
  } else {
    startGame(1);
  }
});
startLevel2Btn.addEventListener("click", () => startGame(2));

// Initial render behind start screen
initGame();
draw();
