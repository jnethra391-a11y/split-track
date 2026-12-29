export class Track {
  constructor(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.scrollY = 0;
    this.distance = 0;
    this.islandWidth = 0;
    this.updateDimensions();
  }

  resize(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.updateDimensions();
  }

  updateDimensions() {
    this.islandWidth = Math.max(26, Math.min(48, this.width * 0.08));
  }

  getBounds() {
    const margin = Math.max(28, this.width * 0.09);
    return {
      left: margin,
      right: this.width - margin,
      center: this.width / 2,
    };
  }

  update(dt, speed) {
    this.scrollY = (this.scrollY + speed * dt) % 64;
    this.distance += speed * dt;
  }

  getMedianRect(playerY) {
    return {
      x: this.width / 2 - this.islandWidth / 2,
      y: playerY - 26,
      width: this.islandWidth,
      height: 52,
    };
  }

  draw(ctx) {
    const bounds = this.getBounds();
    const totalRoadWidth = bounds.right - bounds.left;
    const trackWidth = (totalRoadWidth - this.islandWidth) / 2;
    const leftTrackX = bounds.left;
    const rightTrackX = bounds.center + this.islandWidth / 2;

    // Simple gradient background (night/dusk turf)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, "#0f1722");
    bgGrad.addColorStop(1, "#162432");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle scrolling roadside markers in the background
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    for (let y = (this.scrollY % 64) - 64; y < this.height; y += 64) {
      ctx.fillRect(8, y + 16, 8, 22);
      ctx.fillRect(this.width - 16, y + 16, 8, 22);
    }

    // Two parallel asphalt tracks
    ctx.fillStyle = "#232b36";
    ctx.fillRect(leftTrackX, 0, trackWidth, this.height);
    ctx.fillRect(rightTrackX, 0, trackWidth, this.height);

    // Subtle inner shoulder shading
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(leftTrackX, 0, 8, this.height);
    ctx.fillRect(rightTrackX + trackWidth - 8, 0, 8, this.height);

    // Outer road boundaries (alternating red/white racing curbs)
    this.drawCurb(ctx, leftTrackX - 8, 8);
    this.drawCurb(ctx, rightTrackX + trackWidth, 8);

    // Center median separating the two parallel tracks
    const medianX = bounds.center - this.islandWidth / 2;
    ctx.fillStyle = "#141d26";
    ctx.fillRect(medianX, 0, this.islandWidth, this.height);

    // Median inner guardrails
    this.drawCurb(ctx, medianX - 5, 5, "#ffd166", "#2b3542");
    this.drawCurb(ctx, medianX + this.islandWidth, 5, "#ffd166", "#2b3542");

    // Dashed center lane lines on each of the two parallel tracks
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 3;
    ctx.setLineDash([24, 24]);
    ctx.lineDashOffset = -this.scrollY;

    ctx.beginPath();
    ctx.moveTo(leftTrackX + trackWidth / 2, 0);
    ctx.lineTo(leftTrackX + trackWidth / 2, this.height);
    ctx.moveTo(rightTrackX + trackWidth / 2, 0);
    ctx.lineTo(rightTrackX + trackWidth / 2, this.height);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawCurb(ctx, x, width, colorA = "#e63946", colorB = "#f1faee") {
    const segH = 32;
    const offset = this.scrollY % (segH * 2);
    for (let y = offset - segH * 2; y < this.height; y += segH) {
      const index = Math.floor((y - offset) / segH);
      ctx.fillStyle = index % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x, y, width, segH);
    }
  }
}
