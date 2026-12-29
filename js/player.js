export class Player {
  constructor(canvasWidth, canvasHeight) {
    this.width = 38;
    this.height = 68;
    this.baseY = canvasHeight - 95;
    this.x = canvasWidth * 0.28;
    this.y = this.baseY;
    this.vx = 0;
    this.vy = 0;
    this.maxSpeedX = 380;
    this.tilt = 0;
    this.boostTimer = 0;
  }

  resize(canvasWidth, canvasHeight) {
    this.baseY = canvasHeight - 95;
    this.x = Math.max(this.width, Math.min(canvasWidth - this.width, this.x));
    this.y = this.baseY;
  }

  update(dt, input, trackBounds) {
    let steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;

    const targetVx = steer * this.maxSpeedX;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 14);
    this.x += this.vx * dt;

    // Subtle smooth forward/back shift when accelerating or braking
    const targetY = input.up ? this.baseY - 18 : input.down ? this.baseY + 14 : this.baseY;
    this.y += (targetY - this.y) * Math.min(1, dt * 8);

    // Subtle visual tilt when steering
    this.tilt = (this.vx / this.maxSpeedX) * 0.14;

    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
    }

    // Clamp to outer road edges
    const halfW = this.width / 2;
    if (this.x - halfW < trackBounds.left) {
      this.x = trackBounds.left + halfW;
      this.vx = 0;
    } else if (this.x + halfW > trackBounds.right) {
      this.x = trackBounds.right - halfW;
      this.vx = 0;
    }
  }

  activateBoost(duration = 1.5) {
    this.boostTimer = Math.max(this.boostTimer, duration);
  }

  getHitbox() {
    return {
      x: this.x - this.width * 0.38,
      y: this.y - this.height * 0.42,
      width: this.width * 0.76,
      height: this.height * 0.84,
    };
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.roundRect(-this.width / 2 + 3, -this.height / 2 + 5, this.width, this.height, 9);
    ctx.fill();

    // Boost flame
    if (this.boostTimer > 0) {
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.moveTo(-9, this.height / 2 - 2);
      ctx.lineTo(0, this.height / 2 + 18 + Math.random() * 8);
      ctx.lineTo(9, this.height / 2 - 2);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    ctx.fillStyle = "#11161d";
    ctx.fillRect(-this.width / 2 - 3, -this.height / 2 + 10, 4, 13);
    ctx.fillRect(this.width / 2 - 1, -this.height / 2 + 10, 4, 13);
    ctx.fillRect(-this.width / 2 - 3, this.height / 2 - 23, 4, 13);
    ctx.fillRect(this.width / 2 - 1, this.height / 2 - 23, 4, 13);

    // Car body with high-contrast outline for clear visibility on both tracks
    const bodyGrad = ctx.createLinearGradient(0, -this.height / 2, 0, this.height / 2);
    bodyGrad.addColorStop(0, "#00f5ff");
    bodyGrad.addColorStop(1, "#0096c7");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 9);
    ctx.fill();
    ctx.stroke();

    // Racing stripe
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-3, -this.height / 2 + 2, 6, this.height - 4);

    // Cockpit / Windshield
    ctx.fillStyle = "#0d1117";
    ctx.beginPath();
    ctx.roundRect(-this.width / 2 + 5, -this.height / 2 + 14, this.width - 10, 18, 4);
    ctx.fill();

    // Rear spoiler
    ctx.fillStyle = "#023e8a";
    ctx.fillRect(-this.width / 2 - 2, this.height / 2 - 9, this.width + 4, 6);

    // Headlights
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(-this.width / 2 + 4, -this.height / 2 + 2, 7, 4);
    ctx.fillRect(this.width / 2 - 11, -this.height / 2 + 2, 7, 4);

    ctx.restore();
  }
}
