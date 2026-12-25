// Real-time 2D raycasting engine for Simulated YDLIDAR X2 & Depth Camera streams
// Uses actual map walls, obstacles, beds, and dynamic obstacles for authentic sensor readouts.
import { PIXELS_PER_FOOT, CM_PER_FOOT } from '../data/mapsData';

// YDLIDAR X2 max range ~8 m (~26.2 ft) -> ~262 px at 10 px/ft
export const LIDAR_MAX_RANGE_M = 8;
export const LIDAR_MAX_RANGE_PX = Math.round((LIDAR_MAX_RANGE_M * 100 / CM_PER_FOOT) * PIXELS_PER_FOOT);

function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2, maxDist) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-7) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * vy - qpy * vx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t >= 0 && t <= maxDist && u >= 0 && u <= 1) return t;
  return null;
}

function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r, maxDist) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  if (t1 >= 0 && t1 <= maxDist) return t1;
  return null;
}

export function buildFloorSegments(floor) {
  const segs = [];
  if (!floor) return segs;

  // Walls
  for (const w of floor.walls || []) {
    segs.push({ x1: w[0], y1: w[1], x2: w[2], y2: w[3], kind: 'wall' });
  }

  // Solid obstacles & beds (as 4 box edges)
  for (const o of floor.obstacles || []) {
    const kind = o.num || o.name?.toLowerCase().includes('bed') ? 'bed' : 'obstacle';
    segs.push({ x1: o.x, y1: o.y, x2: o.x + o.w, y2: o.y, kind });
    segs.push({ x1: o.x + o.w, y1: o.y, x2: o.x + o.w, y2: o.y + o.h, kind });
    segs.push({ x1: o.x + o.w, y1: o.y + o.h, x2: o.x, y2: o.y + o.h, kind });
    segs.push({ x1: o.x, y1: o.y + o.h, x2: o.x, y2: o.y, kind });
  }

  return segs;
}

export function castRay(ox, oy, angleRad, segments, dynamicObstacles = [], maxDist = LIDAR_MAX_RANGE_PX) {
  const dx = Math.cos(angleRad);
  const dy = Math.sin(angleRad);
  let bestT = maxDist;
  let bestKind = 'none';

  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    const t = raySegmentIntersect(ox, oy, dx, dy, s.x1, s.y1, s.x2, s.y2, bestT);
    if (t !== null && t < bestT) {
      bestT = t;
      bestKind = s.kind;
    }
  }

  for (let i = 0; i < dynamicObstacles.length; i++) {
    const d = dynamicObstacles[i];
    const t = rayCircleIntersect(ox, oy, dx, dy, d.x, d.y, d.radius || 24, bestT);
    if (t !== null && t < bestT) {
      bestT = t;
      bestKind = 'dynamic';
    }
  }

  return { distPx: bestT, kind: bestKind, hit: bestKind !== 'none' };
}

export function pxToMeters(px) {
  return (px / PIXELS_PER_FOOT) * (CM_PER_FOOT / 100);
}

export function pxToCm(px) {
  return Math.round((px / PIXELS_PER_FOOT) * CM_PER_FOOT);
}

export function pxToFt(px) {
  return (px / PIXELS_PER_FOOT).toFixed(1);
}
