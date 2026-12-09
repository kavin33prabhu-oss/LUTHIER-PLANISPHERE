/**
 * Dual-Battery System
 * Battery A: Movement Energy (used for high-speed dashes, slow passive regen).
 * Battery B: Planisphere Energy (used to activate celestial machines, restored by pickups).
 */

export class DualBatterySystem {
  constructor() {
    this.maxMovement = 100;
    this.maxPlanisphere = 100;

    this.movement = 100;
    this.planisphere = 100;

    this.movementRegenRate = 14; // per second when not dashing
    this.dashCost = 26;
    this.lowMovementWarning = 0;
    this.lowPlanisphereWarning = 0;
  }

  configure({
    movement = 100,
    planisphere = 100,
    maxMovement = 100,
    maxPlanisphere = 100,
    movementRegenRate = 14,
    dashCost = 26,
  } = {}) {
    this.maxMovement = maxMovement;
    this.maxPlanisphere = maxPlanisphere;
    this.movement = Math.max(0, Math.min(maxMovement, movement));
    this.planisphere = Math.max(0, Math.min(maxPlanisphere, planisphere));
    this.movementRegenRate = movementRegenRate;
    this.dashCost = dashCost;
    this.lowMovementWarning = 0;
    this.lowPlanisphereWarning = 0;
  }

  canDash() {
    return this.movement >= this.dashCost;
  }

  consumeDash() {
    if (!this.canDash()) {
      this.lowMovementWarning = 0.8;
      return false;
    }
    this.movement = Math.max(0, this.movement - this.dashCost);
    return true;
  }

  canActivatePlanisphere(cost) {
    return this.planisphere >= cost;
  }

  consumePlanisphere(cost) {
    if (cost <= 0) return true;
    if (!this.canActivatePlanisphere(cost)) {
      this.lowPlanisphereWarning = 1.0;
      return false;
    }
    this.planisphere = Math.max(0, this.planisphere - cost);
    return true;
  }

  restoreMovement(amount) {
    this.movement = Math.min(this.maxMovement, Math.max(0, this.movement + amount));
  }

  restorePlanisphere(amount) {
    this.planisphere = Math.min(this.maxPlanisphere, Math.max(0, this.planisphere + amount));
  }

  drainMovement(amount) {
    this.movement = Math.max(0, this.movement - amount);
  }

  drainPlanisphere(amount) {
    this.planisphere = Math.max(0, this.planisphere - amount);
  }

  update(dt, isDashing) {
    if (!isDashing) {
      this.movement = Math.min(
        this.maxMovement,
        this.movement + this.movementRegenRate * dt
      );
    }
    if (this.lowMovementWarning > 0) {
      this.lowMovementWarning = Math.max(0, this.lowMovementWarning - dt);
    }
    if (this.lowPlanisphereWarning > 0) {
      this.lowPlanisphereWarning = Math.max(0, this.lowPlanisphereWarning - dt);
    }
  }

  getTotalRemainingPercent() {
    const a = this.movement / this.maxMovement;
    const b = this.planisphere / this.maxPlanisphere;
    return Math.round(((a + b) / 2) * 100);
  }
}
