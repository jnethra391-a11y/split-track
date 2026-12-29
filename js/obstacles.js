class ObstacleManager {
  constructor() {
    this.items = [];
    this.spawnTimer = 0;
    this.lastTrack = 0;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 0.6;
    this.lastTrack = 0;
  }

  update(dt, speed, trackBounds, islandWidth, canvasHeight) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawn(trackBounds, islandWidth);
      this.spawnTimer = Math.max(0.55, 1.25 - speed / 1200);
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      const itemSpeed = item.type === "traffic" ? speed * 0.58 : speed;
      item.y += itemSpeed * dt;

      if (item.y - item.height / 2 > canvasHeight + 40) {
        this.items.splice(i, 1);
      }
    }
  }

  spawn(trackBounds, islandWidth) {
    const totalRoadWidth = trackBounds.right - trackBounds.left;
    const trackW = (totalRoadWidth - islandWidth) / 2;
    const leftTrackX = trackBounds.left + trackW / 2;
    const rightTrackX = trackBounds.center + islandWidth / 2 + trackW / 2;

    // Pick left (0) or right (1) track, alternating often so player can always dodge
    const trackIndex = Math.random() < 0.7 ? 1 - this.lastTrack : this.lastTrack;
    this.lastTrack = trackIndex;
    const x = trackIndex === 0 ? leftTrackX : rightTrackX;

    const roll = Math.random();
    if (roll < 0.14) {
      this.items.push({
        type: "switch",
        x,
        y: -40,
        width: 40,
        height: 44,
      });
    } else if (roll < 0.28) {
      this.items.push({
        type: "energy",
        x,
        y: -36,
        width: 32,
        height: 32,
      });
    } else if (roll < 0.36) {
      this.items.push({
        type: "health",
        x,
        y: -36,
        width: 32,
        height: 32,
      });
    } else if (roll < 0.46) {
      this.items.push({
        type: "boost",
        x,
        y: -40,
        width: 36,
        height: 44,
      });
    } else if (roll < 0.52) {
      this.items.push({
        type: "coin",
        x,
        y: -30,
        width: 26,
        height: 26,
      });
    } else {
      const colors = ["#ff3b5c", "#ff7b00", "#ffbe0b"];
      this.items.push({
        type: "traffic",
        x,
        y: -50,
        width: 42,
        height: 52,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  draw(ctx) {
    for (const item of this.items) {
      ctx.save();
      ctx.translate(item.x, item.y);

      if (item.type === "traffic") {
        // High-visibility roadblock/obstacle with white outline and warning stripe
        ctx.fillStyle = item.color;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-item.width / 2, -item.height / 2, item.width, item.height, 8);
        ctx.fill();
        ctx.stroke();

        // Warning stripe across the obstacle
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-item.width / 2 + 4, -5, item.width - 8, 10);
      } else if (item.type === "switch") {
        ctx.fillStyle = "rgba(56, 239, 125, 0.28)";
        ctx.beginPath();
        ctx.roundRect(-item.width / 2, -item.height / 2, item.width, item.height, 8);
        ctx.fill();
        ctx.strokeStyle = "#38ef7d";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#38ef7d";
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⇄", 0, 0);
      } else if (item.type === "energy") {
        ctx.fillStyle = "rgba(56, 239, 125, 0.25)";
        ctx.beginPath();
        ctx.arc(0, 0, item.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#38ef7d";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#38ef7d";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+E", 0, 1);
      } else if (item.type === "health") {
        ctx.fillStyle = "rgba(255, 59, 92, 0.25)";
        ctx.beginPath();
        ctx.arc(0, 0, item.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ff3b5c";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#ff3b5c";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+H", 0, 1);
      } else if (item.type === "boost") {
        ctx.fillStyle = "rgba(0, 229, 255, 0.28)";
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
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
