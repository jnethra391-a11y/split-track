export class Player {
  constructor(canvasWidth, canvasHeight) {
    this.width = 36;
    this.height = 64;
    this.x = canvasWidth / 2;
    this.y = canvasHeight - 95;
    this.vx = 0;
    this.maxSpeedX = 360;
    this.tilt = 0;
    this.boostTimer = 0;
  }

  resize(canvasWidth, canvasHeight) {
    this.x = Math.max(this.width, Math.min(canvasWidth - this.width, this.x));
    this.y = canvasHeight - 95;
  }

  update(dt, input, trackBounds) {
    let steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;

    const targetVx = steer * this.maxSpeedX;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 12);
    this.x += this.vx * dt;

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

    // Boost flame
    if (this.boostTimer > 0) {
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.moveTo(-8, this.height / 2 - 2);
      ctx.lineTo(0, this.height / 2 + 16 + Math.random() * 8);
      ctx.lineTo(8, this.height / 2 - 2);
      ctx.closePath();
      ctx.fill();
    }

    // Car body
    ctx.fillStyle = "#00e5ff";
    ctx.beginPath();
    ctx.roundRect(-this.width / 2, -this.height / 2, this.width, this.height, 8);
    ctx.fill();

    // Windshield
    ctx.fillStyle = "#0d1117";
    ctx.beginPath();
    ctx.roundRect(-this.width / 2 + 5, -this.height / 2 + 12, this.width - 10, 16, 4);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-3, -this.height / 2 + 2, 6, this.height - 4);

    // Headlights
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(-this.width / 2 + 4, -this.height / 2 + 2, 6, 4);
    ctx.fillRect(this.width / 2 - 10, -this.height / 2 + 2, 6, 4);

    ctx.restore();
  }
}
