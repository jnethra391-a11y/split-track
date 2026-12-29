export class Track {
  constructor(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.scrollY = 0;
    this.splitCycle = 0;
    this.splitActive = false;
    this.islandWidth = 0;
    this.targetIslandWidth = 0;
    this.distance = 0;
  }

  resize(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
  }

  getBounds() {
    const margin = Math.max(24, this.width * 0.08);
    return {
      left: margin,
      right: this.width - margin,
      center: this.width / 2,
    };
  }

  update(dt, speed) {
    this.scrollY = (this.scrollY + speed * dt) % 80;
    this.distance += speed * dt;

    // Toggle split-track median every ~1400px of travel
    const cyclePos = Math.floor(this.distance / 1400) % 2;
    this.splitActive = cyclePos === 1;
    this.targetIslandWidth = this.splitActive ? Math.min(72, this.width * 0.14) : 0;
    this.islandWidth += (this.targetIslandWidth - this.islandWidth) * Math.min(1, dt * 3);
  }

  getMedianRect(playerY) {
    if (this.islandWidth < 8) return null;
    return {
      x: this.width / 2 - this.islandWidth / 2,
      y: playerY - 30,
      width: this.islandWidth,
      height: 60,
    };
  }

  draw(ctx) {
    const bounds = this.getBounds();
    const roadWidth = bounds.right - bounds.left;

    // Grass / shoulder
    ctx.fillStyle = "#16202a";
    ctx.fillRect(0, 0, this.width, this.height);

    // Asphalt
    ctx.fillStyle = "#262f3b";
    ctx.fillRect(bounds.left, 0, roadWidth, this.height);

    // Outer curbs
    ctx.fillStyle = "#e63946";
    ctx.fillRect(bounds.left - 6, 0, 6, this.height);
    ctx.fillRect(bounds.right, 0, 6, this.height);

    // Dashed lane lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 28]);
    ctx.lineDashOffset = -this.scrollY;

    const leftLaneX = bounds.left + roadWidth * 0.25;
    const rightLaneX = bounds.left + roadWidth * 0.75;

    ctx.beginPath();
    ctx.moveTo(leftLaneX, 0);
    ctx.lineTo(leftLaneX, this.height);
    ctx.moveTo(rightLaneX, 0);
    ctx.lineTo(rightLaneX, this.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Split Track center median
    if (this.islandWidth > 2) {
      const mx = bounds.center - this.islandWidth / 2;
      ctx.fillStyle = "#16202a";
      ctx.fillRect(mx, 0, this.islandWidth, this.height);

      ctx.fillStyle = "#ffd166";
      ctx.fillRect(mx - 3, 0, 3, this.height);
      ctx.fillRect(mx + this.islandWidth, 0, 3, this.height);
    } else {
      // Center line when merged
      ctx.strokeStyle = "rgba(255, 209, 102, 0.65)";
      ctx.lineWidth = 3;
      ctx.setLineDash([32, 24]);
      ctx.lineDashOffset = -this.scrollY;
      ctx.beginPath();
      ctx.moveTo(bounds.center, 0);
      ctx.lineTo(bounds.center, this.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
