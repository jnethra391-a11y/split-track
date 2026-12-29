export class ObstacleManager {
  constructor() {
    this.items = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 0.6;
  }

  update(dt, speed, trackBounds, islandWidth, canvasHeight) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawn(trackBounds, islandWidth);
      this.spawnTimer = Math.max(0.42, 1.15 - speed / 1200);
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      const itemSpeed = item.type === "traffic" ? speed * 0.62 : speed;
      item.y += itemSpeed * dt;

      if (item.y - item.height / 2 > canvasHeight + 40) {
        this.items.splice(i, 1);
      }
    }
  }

  spawn(trackBounds, islandWidth) {
    const roadWidth = trackBounds.right - trackBounds.left;
    const laneCount = 4;
    const laneWidth = roadWidth / laneCount;
    const lane = Math.floor(Math.random() * laneCount);
    let x = trackBounds.left + laneWidth * (lane + 0.5);

    // Avoid spawning inside the split-track median
    if (islandWidth > 10 && Math.abs(x - trackBounds.center) < islandWidth / 2 + 22) {
      x = x < trackBounds.center
        ? trackBounds.center - islandWidth / 2 - 26
        : trackBounds.center + islandWidth / 2 + 26;
    }

    const roll = Math.random();
    if (roll < 0.18) {
      this.items.push({
        type: "boost",
        x,
        y: -40,
        width: 34,
        height: 44,
      });
    } else if (roll < 0.35) {
      this.items.push({
        type: "coin",
        x,
        y: -30,
        width: 24,
        height: 24,
      });
    } else {
      const colors = ["#ff3b5c", "#ff9f1c", "#a855f7", "#38bdf8"];
      this.items.push({
        type: "traffic",
        x,
        y: -50,
        width: 34,
        height: 60,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  draw(ctx) {
    for (const item of this.items) {
      ctx.save();
      ctx.translate(item.x, item.y);

      if (item.type === "traffic") {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.roundRect(-item.width / 2, -item.height / 2, item.width, item.height, 7);
        ctx.fill();

        ctx.fillStyle = "#0d1117";
        ctx.fillRect(-item.width / 2 + 5, -item.height / 2 + 10, item.width - 10, 14);
      } else if (item.type === "boost") {
        ctx.fillStyle = "rgba(0, 229, 255, 0.25)";
        ctx.fillRect(-item.width / 2, -item.height / 2, item.width, item.height);
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(-item.width / 2, -item.height / 2, item.width, item.height);

        ctx.fillStyle = "#00e5ff";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⚡", 0, 0);
      } else if (item.type === "coin") {
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.arc(0, 0, item.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f4a261";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
