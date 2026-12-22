/**
 * Player Entity — The Celestial Luthier
 * Handles smooth movement, directional facing, health/invulnerability,
 * dash state hooks, and animated workshop rendering.
 */

export class Player {
  constructor(x = 200, y = 360) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 16;

    this.baseSpeed = 250;
    this.accel = 1800;
    this.friction = 1500;

    this.facingX = 1;
    this.facingY = 0;
    this.facingAngle = 0;
    this.visualAngle = 0;

    this.hp = 100;
    this.maxHp = 100;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.damageTakenCount = 0;

    // Dash state (wired fully with Dual-Battery in Milestone 07)
    this.isDashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashSpeed = 680;
    this.afterimages = [];

    // Safe position tracking for moving platform abysses
    this.lastSafeX = x;
    this.lastSafeY = y;
    this.onPlatform = false;

    // Animation state
    this.walkCycle = 0;
    this.bobOffset = 0;
    this.movePulse = 0;
    this.footstepTimer = 0;
    this.jumpHeight = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.idleBreath = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.facingAngle = 0;
    this.visualAngle = 0;
    this.hp = this.maxHp;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.damageTakenCount = 0;
    this.isDashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashCooldownMax = 0.42;
    this.dashDuration = 0.16;
    this.afterimages = [];
    this.lastSafeX = x;
    this.lastSafeY = y;
    this.onPlatform = false;
    this.walkCycle = 0;
    this.bobOffset = 0;
    this.jumpHeight = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.idleBreath = 0;
  }

  tryStartDash(moveX, moveY, battery) {
    if (this.isDashing || this.dashCooldown > 0) return false;
    if (battery && !battery.consumeDash()) return false;

    const mag = Math.hypot(moveX, moveY);
    if (mag > 0.01) {
      this.dashDirX = moveX / mag;
      this.dashDirY = moveY / mag;
      this.facingX = this.dashDirX;
      this.facingY = this.dashDirY;
      this.facingAngle = Math.atan2(this.dashDirY, this.dashDirX);
    } else {
      this.dashDirX = this.facingX;
      this.dashDirY = this.facingY;
    }

    this.isDashing = true;
    this.dashTimer = this.dashDuration || 0.16;
    this.dashCooldown = this.dashCooldownMax || 0.42;
    this.visualAngle = this.facingAngle;
    // Slight stretch at dash takeoff
    this.squashX = 1.18;
    this.squashY = 0.85;
    return true;
  }

  applyMoveInput(moveX, moveY, dt) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    // Update dash afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 3.5;
      if (this.afterimages[i].alpha <= 0) {
        this.afterimages.splice(i, 1);
      }
    }

    if (this.isDashing) {
      this.dashTimer -= dt;
      const dur = this.dashDuration || 0.16;
      const progress = Math.max(0, Math.min(1, 1 - this.dashTimer / dur));
      this.jumpHeight = Math.sin(progress * Math.PI) * 15;
      this.vx = this.dashDirX * this.dashSpeed;
      this.vy = this.dashDirY * this.dashSpeed;
      this.afterimages.push({
        x: this.x,
        y: this.y - this.jumpHeight,
        angle: this.visualAngle,
        alpha: 0.58,
      });
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.jumpHeight = 0;
        // Landing squash impulse
        this.squashX = 1.22;
        this.squashY = 0.8;
        this.vx *= 0.45;
        this.vy *= 0.45;
      }
    } else {
      this.jumpHeight = Math.max(0, this.jumpHeight - dt * 95);
      const mag = Math.hypot(moveX, moveY);
      if (mag > 0.01) {
        const nx = moveX / mag;
        const ny = moveY / mag;
        this.facingX = nx;
        this.facingY = ny;
        this.facingAngle = Math.atan2(ny, nx);

        const targetVx = nx * this.baseSpeed;
        const targetVy = ny * this.baseSpeed;
        this.vx = this._approach(this.vx, targetVx, this.accel * dt);
        this.vy = this._approach(this.vy, targetVy, this.accel * dt);
      } else {
        this.vx = this._approach(this.vx, 0, this.friction * dt);
        this.vy = this._approach(this.vy, 0, this.friction * dt);
      }
    }

    // Smooth shortest-arc angular facing interpolation
    let angleDiff = this.facingAngle - this.visualAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.visualAngle += angleDiff * Math.min(1, dt * 16);

    // Recover squash & stretch smoothly back to 1.0
    const squashRecover = Math.min(1, dt * 12);
    this.squashX += (1 - this.squashX) * squashRecover;
    this.squashY += (1 - this.squashY) * squashRecover;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 20 && !this.isDashing) {
      this.walkCycle += dt * (speed / 28);
      // Natural double-bounce hop stride
      this.bobOffset = Math.abs(Math.sin(this.walkCycle * 2)) * 3.2;
      this.movePulse = Math.min(1, speed / this.baseSpeed);
    } else {
      this.idleBreath += dt * 2.6;
      this.bobOffset *= Math.max(0, 1 - dt * 10);
      this.movePulse = Math.max(0, this.movePulse - dt * 5);
    }
  }

  _approach(current, target, delta) {
    if (current < target) return Math.min(target, current + delta);
    if (current > target) return Math.max(target, current - delta);
    return target;
  }

  takeDamage(amount, knockX = 0, knockY = 0) {
    if (this.invulnTimer > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.95;
    this.flashTimer = 0.25;
    this.damageTakenCount += 1;
    if (knockX !== 0 || knockY !== 0) {
      this.vx = knockX;
      this.vy = knockY;
      this.isDashing = false;
    }
    return true;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  render(ctx, elapsedTime) {
    // Draw dash afterimages
    for (const ghost of this.afterimages) {
      ctx.save();
      ctx.translate(ghost.x, ghost.y);
      ctx.rotate(ghost.angle);
      ctx.fillStyle = `rgba(56, 242, 255, ${ghost.alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Blink during invulnerability frames
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this._drawCharacter(ctx, elapsedTime);
      ctx.restore();
      return;
    }

    this._drawCharacter(ctx, elapsedTime);
  }

  _drawCharacter(ctx, elapsedTime) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow shrinks smoothly during dash jump arc
    const shadowScale = Math.max(0.55, 1 - this.jumpHeight / 34);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(
      0,
      this.radius * 0.72,
      this.radius * 0.9 * shadowScale,
      this.radius * 0.45 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Subtle resonance aura ring
    const auraPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 3.5);
    ctx.strokeStyle = this.isDashing
      ? 'rgba(56, 242, 255, 0.75)'
      : `rgba(56, 242, 255, ${0.18 + auraPulse * 0.14})`;
    ctx.lineWidth = this.isDashing ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 5 + auraPulse * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Animated bob, dash-jump elevation, idle breathing, and squash-stretch
    const breathY = this.movePulse < 0.05 ? Math.sin(this.idleBreath) * 0.9 : 0;
    ctx.translate(0, -(this.bobOffset + this.jumpHeight + breathY));
    ctx.scale(this.squashX, this.squashY);

    // Animated footsteps (two small brass-booted feet)
    const stride = Math.sin(this.walkCycle * 2) * 5.5 * this.movePulse;
    const footLiftA = Math.max(0, Math.sin(this.walkCycle * 2)) * 2.5 * this.movePulse;
    const footLiftB = Math.max(0, -Math.sin(this.walkCycle * 2)) * 2.5 * this.movePulse;
    const perpX = -Math.sin(this.visualAngle);
    const perpY = Math.cos(this.visualAngle);
    const dirX = Math.cos(this.visualAngle);
    const dirY = Math.sin(this.visualAngle);
    ctx.fillStyle = '#c89b44';
    ctx.beginPath();
    ctx.arc(perpX * 6 + dirX * stride, perpY * 6 + dirY * stride + 5 - footLiftA, 4, 0, Math.PI * 2);
    ctx.arc(-perpX * 6 - dirX * stride, -perpY * 6 - dirY * stride + 5 - footLiftB, 4, 0, Math.PI * 2);
    ctx.fill();

    // Flowing Luthier cloak tail
    ctx.save();
    ctx.rotate(this.visualAngle);

    const sway = Math.sin(this.walkCycle * 2.4 + elapsedTime * 2) * (1.8 + 3.6 * this.movePulse);
    ctx.fillStyle = this.isDashing ? 'rgba(56, 242, 255, 0.72)' : '#1a1f47';
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(-16, sway * 0.5, -22 - this.movePulse * 4, sway);
    ctx.quadraticCurveTo(-15, 4 + sway * 0.5, -6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.flashTimer > 0 ? '#ff598f' : '#25295c';
    ctx.strokeStyle = '#f4c55b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass shoulder sash / astrolabe strap
    ctx.strokeStyle = 'rgba(244, 197, 91, 0.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 5, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.stroke();

    // Forward tuning-prism lantern held ahead
    const lanternX = this.radius - 2;
    const lanternGlow = ctx.createRadialGradient(lanternX, 0, 1, lanternX, 0, 15);
    lanternGlow.addColorStop(0, 'rgba(56, 242, 255, 0.95)');
    lanternGlow.addColorStop(1, 'rgba(56, 242, 255, 0)');
    ctx.fillStyle = lanternGlow;
    ctx.beginPath();
    ctx.arc(lanternX, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38f2ff';
    ctx.beginPath();
    ctx.moveTo(lanternX + 6, 0);
    ctx.lineTo(lanternX, -4);
    ctx.lineTo(lanternX - 3, 0);
    ctx.lineTo(lanternX, 4);
    ctx.closePath();
    ctx.fill();

    // Luthier cap / directional crown
    ctx.fillStyle = '#15193b';
    ctx.beginPath();
    ctx.arc(-1, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38f2ff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }
}
