/**
 * Physics & Collision Utilities
 * Provides circle-vs-AABB sliding resolution, circle-vs-circle collision,
 * line-segment distance checks, and world boundary enforcement.
 */

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function pointInRect(px, py, rect) {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

export function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function resolveCircleRect(entity, rect) {
  const closestX = clamp(entity.x, rect.x, rect.x + rect.w);
  const closestY = clamp(entity.y, rect.y, rect.y + rect.h);
  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= entity.radius * entity.radius) return false;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = entity.radius - dist;
    entity.x += (dx / dist) * overlap;
    entity.y += (dy / dist) * overlap;
  } else {
    // Center is inside rect: push out along shallowest axis
    const leftPen = entity.x - rect.x;
    const rightPen = rect.x + rect.w - entity.x;
    const topPen = entity.y - rect.y;
    const bottomPen = rect.y + rect.h - entity.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) entity.x = rect.x - entity.radius;
    else if (minPen === rightPen) entity.x = rect.x + rect.w + entity.radius;
    else if (minPen === topPen) entity.y = rect.y - entity.radius;
    else entity.y = rect.y + rect.h + entity.radius;
  }
  return true;
}

export function resolveCircleCircle(entity, obstacleX, obstacleY, obstacleRadius) {
  const dx = entity.x - obstacleX;
  const dy = entity.y - obstacleY;
  const minDist = entity.radius + obstacleRadius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return false;

  const dist = Math.sqrt(distSq) || 0.001;
  const overlap = minDist - dist;
  entity.x += (dx / dist) * overlap;
  entity.y += (dy / dist) * overlap;
  return true;
}

export function clampToWorldBounds(entity, worldWidth, worldHeight, margin = 20) {
  const minX = margin + entity.radius;
  const maxX = worldWidth - margin - entity.radius;
  const minY = margin + entity.radius;
  const maxY = worldHeight - margin - entity.radius;

  entity.x = clamp(entity.x, minX, maxX);
  entity.y = clamp(entity.y, minY, maxY);
}

export function stepPlayerPhysics(player, world, walls = [], solids = [], dt) {
  // Sub-step high-speed dash movement to prevent tunneling through thin benches
  const speed = Math.hypot(player.vx, player.vy);
  const steps = speed * dt > 12 ? 3 : 1;
  const subDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    player.x += player.vx * subDt;
    player.y += player.vy * subDt;

    for (const wall of walls) {
      resolveCircleRect(player, wall);
    }
    for (const solid of solids) {
      resolveCircleCircle(player, solid.x, solid.y, solid.solidRadius || 26);
    }
    clampToWorldBounds(player, world.width, world.height, 20);
  }
}
