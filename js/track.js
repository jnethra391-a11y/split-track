export class Track {
  constructor(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.scrollY = 0;
    this.distance = 0;
    this.level = 1;
    this.maxIslandWidth = 0;
    this.islandWidth = 0;
    this.cycleLength = 2200; // Total distance for one merge -> split -> merge cycle
    this.switchTimer = 0;
    this.updateDimensions();
  }

  triggerSwitch(duration = 3.5) {
    this.switchTimer = duration;
    // Advance distance by half a cycle to immediately trigger a track split/merge change
    this.distance += this.cycleLength * 0.45;
  }

  setLevel(level) {
    this.level = level;
  }

  resize(canvasWidth, canvasHeight) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.updateDimensions();
  }

  updateDimensions() {
    this.maxIslandWidth = Math.max(32, Math.min(56, this.width * 0.1));
  }

  getBounds() {
    const margin = Math.max(28, this.width * 0.09);
    return {
      left: margin,
      right: this.width - margin,
      center: this.width / 2,
    };
  }

  // Smoothly computes the median width at any screen Y coordinate (0 = top, height = bottom)
  getIslandWidthAt(screenY) {
    const worldY = this.distance + (this.height - screenY);
    const phase = ((worldY % this.cycleLength) + this.cycleLength) % this.cycleLength;
    const t = phase / this.cycleLength; // 0..1

    // 0.00 - 0.25: merged (0)
    // 0.25 - 0.40: smooth split (0 -> max)
    // 0.40 - 0.75: split (max)
    // 0.75 - 0.90: smooth merge (max -> 0)
    // 0.90 - 1.00: merged (0)
    let factor = 0;
    if (t >= 0.25 && t < 0.40) {
      const u = (t - 0.25) / 0.15;
      factor = 0.5 - 0.5 * Math.cos(Math.PI * u);
    } else if (t >= 0.40 && t < 0.75) {
      factor = 1;
    } else if (t >= 0.75 && t < 0.90) {
      const u = (t - 0.75) / 0.15;
      factor = 0.5 + 0.5 * Math.cos(Math.PI * u);
    }

    return this.maxIslandWidth * factor;
  }

  update(dt, speed) {
    this.scrollY = (this.scrollY + speed * dt) % 64;
    this.distance += speed * dt;
    if (this.switchTimer > 0) {
      this.switchTimer = Math.max(0, this.switchTimer - dt);
    }
    this.islandWidth = this.getIslandWidthAt(0);
  }

  getMedianRect(playerY) {
    const w = this.getIslandWidthAt(playerY);
    if (w < 10) return null;
    return {
      x: this.width / 2 - w / 2,
      y: playerY - 24,
      width: w,
      height: 48,
    };
  }

  draw(ctx) {
    const bounds = this.getBounds();
    const totalRoadWidth = bounds.right - bounds.left;

    // Simple gradient background (Level 1: night/dusk turf, Level 2: neon sunset)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    if (this.level === 2) {
      bgGrad.addColorStop(0, "#1e1035");
      bgGrad.addColorStop(1, "#331847");
    } else {
      bgGrad.addColorStop(0, "#0f1722");
      bgGrad.addColorStop(1, "#162432");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle scrolling roadside markers
    ctx.fillStyle = this.level === 2 ? "rgba(255, 110, 199, 0.14)" : "rgba(255, 255, 255, 0.07)";
    for (let y = (this.scrollY % 64) - 64; y < this.height; y += 64) {
      ctx.fillRect(8, y + 16, 8, 22);
      ctx.fillRect(this.width - 16, y + 16, 8, 22);
    }

    // Base continuous asphalt across the entire road so there are never any gaps
    ctx.fillStyle = this.level === 2 ? "#241d30" : "#232b36";
    ctx.fillRect(bounds.left, 0, totalRoadWidth, this.height);

    // Outer road boundaries (alternating racing curbs)
    const curbA = this.level === 2 ? "#ff4d8d" : "#e63946";
    const curbB = this.level === 2 ? "#ffd166" : "#f1faee";
    this.drawCurb(ctx, bounds.left - 8, 8, curbA, curbB);
    this.drawCurb(ctx, bounds.right, 8, curbA, curbB);

    // Draw smooth splitting/merging center median and track lane lines slice-by-slice
    const step = 6;
    for (let y = 0; y < this.height; y += step) {
      const w = this.getIslandWidthAt(y);
      const trackW = (totalRoadWidth - w) / 2;

      // Dashed lane lines on left and right tracks
      const worldY = this.distance + (this.height - y);
      const dashOn = (Math.floor(worldY / 28) % 2) === 0;
      if (dashOn) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.fillRect(bounds.left + trackW / 2 - 1.5, y, 3, step + 1);
        ctx.fillRect(bounds.center + w / 2 + trackW / 2 - 1.5, y, 3, step + 1);
      }

      if (w > 1) {
        const mx = bounds.center - w / 2;
        // Median turf
        ctx.fillStyle = "#141d26";
        ctx.fillRect(mx, y, w, step + 1);

        // Median guardrails (yellow/dark alternating)
        const curbOn = (Math.floor(worldY / 24) % 2) === 0;
        ctx.fillStyle = curbOn ? "#ffd166" : "#2b3542";
        ctx.fillRect(mx - 4, y, 4, step + 1);
        ctx.fillRect(mx + w, y, 4, step + 1);
      } else if (dashOn) {
        // Center divider line when merged
        ctx.fillStyle = "rgba(255, 209, 102, 0.65)";
        ctx.fillRect(bounds.center - 1.5, y, 3, step + 1);
      }
    }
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
