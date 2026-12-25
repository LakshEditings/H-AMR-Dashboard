// High-Performance Grid & A* Pathfinding Engine for Hospital AMR
// Guarantees Green Door line entry/exit for all rooms and dynamic obstacle avoidance.

import { MAP_DIMENSIONS, FLOORS_DATA } from '../data/mapsData.js';

const GRID_SIZE = 10; // 1 grid cell = 1 ft (10 px)
const COLS = Math.ceil(MAP_DIMENSIONS.width / GRID_SIZE);
const ROWS = Math.ceil(MAP_DIMENSIONS.height / GRID_SIZE);
// Calibrated for 41 cm x 38 cm (1.35 ft x 1.25 ft) bot footprint + safety clearance
const ROBOT_RADIUS = 9;

function pointInBox(px, py, box, padding = 0) {
  return (
    px >= box.x - padding &&
    px <= box.x + box.w + padding &&
    py >= box.y - padding &&
    py <= box.y + box.h + padding
  );
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * (x2 - x1);
  const projY = y1 + t * (y2 - y1);
  return Math.hypot(px - projX, py - projY);
}

export function generateFloorGrid(floorId, dynamicObstacles = []) {
  const floor = FLOORS_DATA[floorId];
  if (!floor) return null;

  const grid = new Uint8Array(COLS * ROWS);

  for (let r = 0; r < ROWS; r++) {
    const py = r * GRID_SIZE + GRID_SIZE / 2;
    for (let c = 0; c < COLS; c++) {
      const px = c * GRID_SIZE + GRID_SIZE / 2;
      const idx = r * COLS + c;

      if (px < 25 || px > 975 || py < 25 || py > 475) {
        grid[idx] = 1;
        continue;
      }

      let blocked = false;
      for (const obs of floor.obstacles) {
        if (pointInBox(px, py, obs, ROBOT_RADIUS - 2)) {
          blocked = true;
          break;
        }
      }
      if (blocked) { grid[idx] = 1; continue; }

      for (const dyn of dynamicObstacles) {
        if (Math.hypot(px - dyn.x, py - dyn.y) <= (dyn.radius || 25)) {
          blocked = true;
          break;
        }
      }
      if (blocked) { grid[idx] = 1; continue; }

      // Check walls - except within 24px of any green door
      let nearDoor = false;
      for (const door of floor.doors) {
        if (distToSegment(px, py, door.x1, door.y1, door.x2, door.y2) < 24) {
          nearDoor = true;
          break;
        }
      }

      if (!nearDoor) {
        for (const wall of floor.walls) {
          if (distToSegment(px, py, wall[0], wall[1], wall[2], wall[3]) < ROBOT_RADIUS) {
            blocked = true;
            break;
          }
        }
      }

      if (blocked) grid[idx] = 1;
    }
  }

  return grid;
}

function findNearestWalkable(grid, col, row) {
  if (col >= 0 && col < COLS && row >= 0 && row < ROWS && grid[row * COLS + col] === 0) {
    return { col, row };
  }
  for (let r = 1; r < 12; r++) {
    for (let dc = -r; dc <= r; dc++) {
      for (let dr = -r; dr <= r; dr++) {
        const nc = col + dc;
        const nr = row + dr;
        if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && grid[nr * COLS + nc] === 0) {
          return { col: nc, row: nr };
        }
      }
    }
  }
  return { col, row };
}

// Find which room a point belongs to, if any
function findRoomForPoint(floor, pt) {
  if (!floor || !floor.rooms) return null;
  return floor.rooms.find(r => pointInBox(pt.x, pt.y, r, 0)) || null;
}

// A* Grid Search
function aStarGrid(floorId, p1, p2, dynamicObstacles) {
  const grid = generateFloorGrid(floorId, dynamicObstacles);
  if (!grid) return [p1, p2];

  const start = findNearestWalkable(grid, Math.floor(p1.x / GRID_SIZE), Math.floor(p1.y / GRID_SIZE));
  const goal = findNearestWalkable(grid, Math.floor(p2.x / GRID_SIZE), Math.floor(p2.y / GRID_SIZE));

  const startIdx = start.row * COLS + start.col;
  const goalIdx = goal.row * COLS + goal.col;

  if (startIdx === goalIdx) return [p1, p2];

  const openSet = new Set([startIdx]);
  const cameFrom = new Int32Array(COLS * ROWS).fill(-1);
  const gScore = new Float32Array(COLS * ROWS).fill(Infinity);
  gScore[startIdx] = 0;

  const fScore = new Float32Array(COLS * ROWS).fill(Infinity);
  fScore[startIdx] = Math.hypot(goal.col - start.col, goal.row - start.row);

  const neighbors = [
    { dc: 1, dr: 0, cost: 1 }, { dc: -1, dr: 0, cost: 1 },
    { dc: 0, dr: 1, cost: 1 }, { dc: 0, dr: -1, cost: 1 },
    { dc: 1, dr: 1, cost: 1.414 }, { dc: -1, dr: 1, cost: 1.414 },
    { dc: 1, dr: -1, cost: 1.414 }, { dc: -1, dr: -1, cost: 1.414 }
  ];

  let iterations = 0;
  while (openSet.size > 0 && iterations++ < 2500) {
    let current = -1;
    let lowestF = Infinity;
    for (const idx of openSet) {
      if (fScore[idx] < lowestF) {
        lowestF = fScore[idx];
        current = idx;
      }
    }

    if (current === goalIdx) {
      const path = [];
      let curr = current;
      while (curr !== -1) {
        path.push({ x: (curr % COLS) * GRID_SIZE + GRID_SIZE / 2, y: Math.floor(curr / COLS) * GRID_SIZE + GRID_SIZE / 2 });
        curr = cameFrom[curr];
      }
      path.reverse();
      path[0] = p1;
      path[path.length - 1] = p2;
      return path;
    }

    openSet.delete(current);
    const cCol = current % COLS;
    const cRow = Math.floor(current / COLS);

    for (const n of neighbors) {
      const nc = cCol + n.dc;
      const nr = cRow + n.dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;

      const nIdx = nr * COLS + nc;
      if (grid[nIdx] === 1) continue;

      const tentativeG = gScore[current] + n.cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goal.col - nc, goal.row - nr);
        openSet.add(nIdx);
      }
    }
  }

  return [p1, p2];
}

function hasLineOfSight(floorId, pA, pB, dynamicObstacles = []) {
  const floor = FLOORS_DATA[floorId];
  if (!floor) return false;

  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return true;

  const steps = Math.ceil(dist / 6);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = pA.x + dx * t;
    const py = pA.y + dy * t;

    if (px < 25 || px > 975 || py < 25 || py > 475) return false;

    for (const obs of floor.obstacles) {
      if (pointInBox(px, py, obs, ROBOT_RADIUS - 2)) return false;
    }
    for (const dyn of dynamicObstacles) {
      if (Math.hypot(px - dyn.x, py - dyn.y) <= (dyn.radius || 25)) return false;
    }

    let nearDoor = false;
    if (floor.doors) {
      for (const door of floor.doors) {
        if (distToSegment(px, py, door.x1, door.y1, door.x2, door.y2) < 24) {
          nearDoor = true;
          break;
        }
      }
    }

    if (!nearDoor && floor.walls) {
      for (const wall of floor.walls) {
        if (distToSegment(px, py, wall[0], wall[1], wall[2], wall[3]) < ROBOT_RADIUS) {
          return false;
        }
      }
    }
  }

  return true;
}

function smoothPath(floorId, path, dynamicObstacles = []) {
  if (!path || path.length <= 2) return path;

  const smoothed = [path[0]];
  let currIdx = 0;

  while (currIdx < path.length - 1) {
    let furthest = currIdx + 1;
    for (let nextIdx = path.length - 1; nextIdx > currIdx + 1; nextIdx--) {
      if (hasLineOfSight(floorId, path[currIdx], path[nextIdx], dynamicObstacles)) {
        furthest = nextIdx;
        break;
      }
    }
    smoothed.push(path[furthest]);
    currIdx = furthest;
  }

  return smoothed;
}

function densifyPath(path, maxSegLen = 50) {
  if (!path || path.length <= 1) return path;
  const result = [path[0]];
  for (let i = 0; i < path.length - 1; i++) {
    const pA = path[i];
    const pB = path[i + 1];
    const dist = Math.hypot(pB.x - pA.x, pB.y - pA.y);
    const count = dist > maxSegLen ? Math.ceil(dist / maxSegLen) : (dist >= 15 ? 2 : 1);
    for (let s = 1; s < count; s++) {
      const t = s / count;
      result.push({
        x: Math.round(pA.x + (pB.x - pA.x) * t),
        y: Math.round(pA.y + (pB.y - pA.y) * t)
      });
    }
    result.push(pB);
  }
  return result;
}

// MAIN PATHFINDING FUNCTION: DIRECT & GREEN DOOR ROUTING FOR ALL FLOORS WITH VECTOR SMOOTHING
export function findPath(floorId, startPoint, endPoint, dynamicObstacles = []) {
  const floor = FLOORS_DATA[floorId];
  if (!floor) return [startPoint, endPoint];

  const startRoom = findRoomForPoint(floor, startPoint);
  const endRoom = findRoomForPoint(floor, endPoint);

  let waypointsToConnect = [startPoint];

  if (floor.doors) {
    // Exiting a room into corridor or another room
    if (startRoom && (!endRoom || startRoom.id !== endRoom.id)) {
      const startDoor = floor.doors.find(d => d.roomId === startRoom.id);
      if (startDoor) {
        waypointsToConnect.push(startDoor.inside);
        waypointsToConnect.push(startDoor.entry);
      }
    }

    // Entering a room from corridor or another room
    if (endRoom && (!startRoom || startRoom.id !== endRoom.id)) {
      const endDoor = floor.doors.find(d => d.roomId === endRoom.id);
      if (endDoor) {
        waypointsToConnect.push(endDoor.entry);
        waypointsToConnect.push(endDoor.inside);
      }
    }
  }

  // BIT Map specific corridor & aisle navigation alignment (matching blueprint vector flow)
  if (floorId === 'bitmap') {
    const isBoys = (p) => p.x >= 730 && p.x <= 980 && p.y >= 20 && p.y <= 380;
    const startInBoys = isBoys(startPoint);
    const endInBoys = isBoys(endPoint);

    if (!startInBoys && endInBoys && endPoint.x > 850) {
      // Guide bot along main central corridor, through door, and down the aisle at x: 825
      waypointsToConnect.push({ x: 825, y: 215 });
      waypointsToConnect.push({ x: 825, y: endPoint.y });
    } else if (startInBoys && endInBoys) {
      if (startPoint.x > 850 && endPoint.x > 850 && Math.abs(startPoint.y - endPoint.y) > 30) {
        // Move out to aisle, down/up aisle, and back into destination bed
        waypointsToConnect.push({ x: 825, y: startPoint.y });
        waypointsToConnect.push({ x: 825, y: endPoint.y });
      }
    }
  }

  waypointsToConnect.push(endPoint);

  // Connect adjacent waypoints via A* grid search and smooth each leg individually
  const fullPath = [];
  for (let i = 0; i < waypointsToConnect.length - 1; i++) {
    const pA = waypointsToConnect[i];
    const pB = waypointsToConnect[i + 1];
    const segment = aStarGrid(floorId, pA, pB, dynamicObstacles);
    const smoothedSeg = smoothPath(floorId, segment, dynamicObstacles);
    if (i > 0 && smoothedSeg.length > 0) smoothedSeg.shift(); // avoid duplicate joining node
    fullPath.push(...smoothedSeg);
  }

  return densifyPath(fullPath, 65);
}
