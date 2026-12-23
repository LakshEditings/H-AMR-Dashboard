/**
 * RobotContext.jsx — Real-Time State Engine & Cross-Tab Broadcast Synchronization
 * Syncs localization (Position, Heading, Floor, Waypoints, Mission State) live between HMI and Admin.
 * Guarantees continuation from last visited waypoint when adding new points.
 */
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { FLOORS_DATA } from '../data/mapsData';
import { findPath } from '../utils/pathfinding';

const RobotContext = createContext(null);

const BC_CHANNEL = 'hamr_live_broadcast_v3';
const STORAGE_KEY = 'hamr_live_state_v3';

const BIT_DEFAULT_WAYPOINTS = [
  { id: 'bit-wp-1', name: 'Stop 1 (Bed 12)', x: 914, y: 315, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
  { id: 'bit-wp-2', name: 'Stop 2 (Bed 11)', x: 916, y: 296, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
  { id: 'bit-wp-3', name: 'Stop 3 (Bed 10)', x: 913, y: 207, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
];

const INITIAL_STATE = {
  floorId: 'bitmap',
  position: { x: 580, y: 355 },
  heading: 0,
  speed: 0,
  targetSpeed: 0.8,
  battery: 84,
  signalStrength: 94,
  status: 'IDLE',
  isEStop: false,
  isStuck: false,
  sanitationMode: 'OFF',
  compartmentLocked: true,
  waypoints: BIT_DEFAULT_WAYPOINTS,
  currentWpIndex: -1,
  isMissionActive: false,
  currentPath: [],
  trail: [],
  remainingWaitSec: 0,
  hmiModalOpen: false,
  activeHmiWaypoint: null,
  dynamicObstacles: [],
  logs: [
    { id: 1, ts: '12:00:15', text: 'ROBOTIC_CORE v2.4 initialized. System online.', type: 'info' },
    { id: 2, ts: '12:01:10', text: 'BIT Map loaded with Pharmacy Home Station & 3 Default Stops.', type: 'success' },
  ],
};

function sanitizeState(next, fallbackLogs = INITIAL_STATE.logs) {
  if (!next) return INITIAL_STATE;
  return {
    ...INITIAL_STATE,
    ...next,
    logs: Array.isArray(next.logs) && next.logs.length > 0 ? next.logs : fallbackLogs,
    waypoints: Array.isArray(next.waypoints) ? next.waypoints : BIT_DEFAULT_WAYPOINTS,
    trail: Array.isArray(next.trail) ? next.trail : [],
    currentPath: Array.isArray(next.currentPath) ? next.currentPath : [],
    dynamicObstacles: Array.isArray(next.dynamicObstacles) ? next.dynamicObstacles : [],
  };
}

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.floorId === 'bitmap') {
        if (!parsed.position || parsed.position.x === 520 || parsed.position.x === 560) {
          parsed.position = { x: 580, y: 355 };
        }
        if (!parsed.waypoints || parsed.waypoints.length === 0 || !parsed.waypoints.some(w => w.id?.startsWith('bit-wp'))) {
          parsed.waypoints = BIT_DEFAULT_WAYPOINTS;
        } else {
          parsed.waypoints = parsed.waypoints.map(w => w.id?.startsWith('bit-wp') ? { ...w, waitSec: 3, color: '#f97316' } : w);
        }
      }
      return sanitizeState(parsed);
    }
  } catch (_) {}
  return INITIAL_STATE;
}

export function RobotProvider({ children }) {
  const [state, _setState] = useState(getInitialState);
  const stateRef = useRef(state);
  const bcRef = useRef(null);
  const navIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // Synchronized state setter
  const setState = useCallback((updater, broadcast = true) => {
    _setState(prev => {
      const rawNext = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      const next = sanitizeState(rawNext, prev.logs || INITIAL_STATE.logs);
      stateRef.current = next;

      // Save to localStorage for persistent cross-window sync
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (_) {}

      // Broadcast to other tabs & cross-origin ports immediately
      if (broadcast) {
        if (bcRef.current) {
          try {
            bcRef.current.postMessage({ type: 'LIVE_SYNC', payload: next });
          } catch (_) {}
        }
        try {
          fetch('/api/sync_state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(next)
          }).catch(() => {});
        } catch (_) {}
      }
      return next;
    });
  }, []);

  // BroadcastChannel, Window Storage & Embedded Vite Sync Listener
  useEffect(() => {
    try {
      bcRef.current = new BroadcastChannel(BC_CHANNEL);
      bcRef.current.onmessage = (e) => {
        if (e.data?.type === 'LIVE_SYNC' && e.data.payload) {
          const safeNext = sanitizeState(e.data.payload, stateRef.current.logs);
          _setState(safeNext);
          stateRef.current = safeNext;
        }
      };
    } catch (_) {}

    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const raw = JSON.parse(e.newValue);
          const safeNext = sanitizeState(raw, stateRef.current.logs);
          _setState(safeNext);
          stateRef.current = safeNext;
        } catch (_) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // Native Embedded Vite Sync Polling (Port 5000 <-> Port 5001)
    const syncPollInterval = setInterval(() => {
      fetch('/api/sync_state')
        .then(r => r.json())
        .then(raw => {
          if (raw && raw.position) {
            const safeNext = sanitizeState(raw, stateRef.current.logs);
            if (JSON.stringify(safeNext.position) !== JSON.stringify(stateRef.current.position) ||
                safeNext.status !== stateRef.current.status ||
                safeNext.currentWpIndex !== stateRef.current.currentWpIndex) {
              _setState(safeNext);
              stateRef.current = safeNext;
            }
          }
        })
        .catch(() => {});
    }, 200);

    return () => {
      bcRef.current?.close();
      window.removeEventListener('storage', handleStorage);
      clearInterval(syncPollInterval);
    };
  }, []);

  const addLog = useCallback((text, type = 'info') => {
    const ts = new Date().toTimeString().slice(0, 8);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setState(prev => ({
      ...prev,
      logs: [{ id, ts, text, type }, ...((prev.logs || []).slice(0, 40))],
    }));
  }, [setState]);

  const changeFloor = useCallback((id) => {
    if (!FLOORS_DATA[id]) return;
    const spawn = FLOORS_DATA[id]?.spawnPoint || { x: 500, y: 250 };
    const defaultWps = id === 'bitmap'
      ? BIT_DEFAULT_WAYPOINTS
      : (FLOORS_DATA[id]?.presets?.map((p, idx) => ({ id: `wp-${idx + 1}`, ...p, floorId: id })) || []);

    setState(prev => ({
      ...prev,
      floorId: id,
      position: { x: spawn.x, y: spawn.y },
      waypoints: defaultWps,
      currentWpIndex: -1,
      isMissionActive: false,
      status: 'IDLE',
      speed: 0,
      currentPath: [],
      trail: [],
    }));
    addLog(`Floor changed to ${FLOORS_DATA[id]?.name}`, 'info');
  }, [setState, addLog]);

  const toggleEStop = useCallback(() => {
    setState(prev => {
      const next = !prev.isEStop;
      addLog(next ? 'EMERGENCY STOP ENGAGED!' : 'E-Stop released. System ready.', next ? 'danger' : 'info');
      return { ...prev, isEStop: next, status: next ? 'E_STOP' : 'IDLE', speed: 0 };
    });
  }, [setState, addLog]);

  const toggleSimulateStuck = useCallback(() => {
    setState(prev => {
      const next = !prev.isStuck;
      if (next) {
        const obs = [{ x: prev.position.x + 35, y: prev.position.y, radius: 24, label: 'Obstacle' }];
        addLog('CRITICAL: Obstacle detected! Robot stuck.', 'danger');
        return { ...prev, isStuck: next, dynamicObstacles: obs, status: 'STUCK', speed: 0 };
      } else {
        addLog('Obstacle cleared. Resuming path.', 'success');
        return { ...prev, isStuck: next, dynamicObstacles: [], status: prev.isMissionActive ? 'NAVIGATING' : 'IDLE' };
      }
    });
  }, [setState, addLog]);

  /* ── ADD WAYPOINT (Continues from current location) ── */
  const addWaypoint = useCallback((point) => {
    const id = `wp-${Date.now().toString().slice(-4)}`;
    const wp = {
      id,
      name: point.name || `Stop ${stateRef.current.waypoints.length + 1}`,
      x: Math.round(point.x),
      y: Math.round(point.y),
      floorId: point.floorId || stateRef.current.floorId,
      mode: point.mode || 'Timer',
      waitSec: point.waitSec ?? 4,
    };

    setState(prev => {
      const newWaypoints = [...prev.waypoints, wp];
      addLog(`Added ${wp.name} @ (${wp.x}, ${wp.y})`, 'info');

      // If robot is currently navigating or reached end of previous list, recalculate path to newly added point!
      if (prev.isMissionActive && prev.status === 'IDLE' && prev.currentWpIndex >= prev.waypoints.length - 1) {
        const nextIdx = prev.currentWpIndex + 1;
        const path = findPath(wp.floorId, prev.position, { x: wp.x, y: wp.y }, prev.dynamicObstacles);
        return {
          ...prev,
          waypoints: newWaypoints,
          currentWpIndex: nextIdx,
          currentPath: path,
          pathIndex: 0,
          status: 'NAVIGATING'
        };
      }

      return { ...prev, waypoints: newWaypoints };
    });
  }, [setState, addLog]);

  const removeWaypoint = useCallback((id) => {
    setState(prev => ({ ...prev, waypoints: prev.waypoints.filter(w => w.id !== id) }));
  }, [setState]);

  const updateWaypoint = useCallback((id, updates) => {
    setState(prev => ({ ...prev, waypoints: prev.waypoints.map(w => w.id === id ? { ...w, ...updates } : w) }));
  }, [setState]);

  const moveWaypointUp = useCallback((idx) => {
    if (idx <= 0) return;
    setState(prev => {
      const wps = [...prev.waypoints];
      [wps[idx - 1], wps[idx]] = [wps[idx], wps[idx - 1]];
      return { ...prev, waypoints: wps };
    });
  }, [setState]);

  const moveWaypointDown = useCallback((idx) => {
    setState(prev => {
      if (idx >= prev.waypoints.length - 1) return prev;
      const wps = [...prev.waypoints];
      [wps[idx], wps[idx + 1]] = [wps[idx + 1], wps[idx]];
      return { ...prev, waypoints: wps };
    });
  }, [setState]);

  /* ── START MISSION (Continues from current location) ── */
  const startMission = useCallback(() => {
    const s = stateRef.current;
    if (!s.waypoints.length) { addLog('No waypoints in queue.', 'warning'); return; }
    if (s.isEStop) { addLog('E-Stop active.', 'danger'); return; }

    // Continue from current index if valid, otherwise start from index 0
    let targetIdx = s.currentWpIndex;
    if (targetIdx < 0 || targetIdx >= s.waypoints.length) {
      targetIdx = 0;
    }

    const wp = s.waypoints[targetIdx];
    const path = findPath(wp.floorId || s.floorId, s.position, { x: wp.x, y: wp.y }, s.dynamicObstacles);

    setState(prev => ({
      ...prev,
      isMissionActive: true,
      currentWpIndex: targetIdx,
      currentPath: path,
      pathIndex: 0,
      status: 'NAVIGATING',
      floorId: wp.floorId || prev.floorId,
    }));
    addLog(`Mission active → Heading to #${targetIdx + 1}: ${wp.name}`, 'success');
  }, [setState, addLog]);

  const triggerHmiStart = useCallback(() => {
    const s = stateRef.current;
    const nextIdx = s.currentWpIndex + 1;
    if (nextIdx >= s.waypoints.length) {
      addLog('Mission complete! All waypoints visited.', 'success');
      setState(prev => ({
        ...prev,
        isMissionActive: false,
        currentWpIndex: -1,
        currentPath: [],
        status: 'IDLE',
        speed: 0,
        hmiModalOpen: false,
        activeHmiWaypoint: null
      }));
      return;
    }

    const wp = s.waypoints[nextIdx];
    const path = findPath(wp.floorId || s.floorId, s.position, { x: wp.x, y: wp.y }, s.dynamicObstacles);
    addLog(`HMI Start pressed! Resuming to #${nextIdx + 1}: ${wp.name}`, 'success');

    setState(prev => ({
      ...prev,
      currentWpIndex: nextIdx,
      currentPath: path,
      pathIndex: 0,
      status: 'NAVIGATING',
      floorId: wp.floorId || prev.floorId,
      hmiModalOpen: false,
      activeHmiWaypoint: null
    }));
  }, [setState, addLog]);

  /* ── NAVIGATION PHYSICS LOOP ── */
  useEffect(() => {
    clearInterval(navIntervalRef.current);
    const s = stateRef.current;
    if (!s.isMissionActive || s.isEStop || s.isStuck || s.status !== 'NAVIGATING') return;

    navIntervalRef.current = setInterval(() => {
      setState(prev => {
        if (!prev.isMissionActive || prev.isEStop || prev.isStuck || prev.status !== 'NAVIGATING') return prev;
        const path = prev.currentPath;
        const pIdx = prev.pathIndex ?? 0;

        if (!path || pIdx >= path.length - 1) {
          const wp = prev.waypoints[prev.currentWpIndex];
          if (!wp) {
            // Arrived at HOME station circle (cleared waypoints return home)
            addLog('Bot arrived back at HOME station circle. Parked & ready.', 'success');
            return { ...prev, isMissionActive: false, currentPath: [], status: 'IDLE', speed: 0 };
          }

          if (wp.mode === 'Timer') {
            addLog(`Arrived at ${wp.name}. Waiting ${wp.waitSec}s…`, 'info');
            return { ...prev, position: { x: wp.x, y: wp.y }, status: 'WAITING_TIMER', remainingWaitSec: wp.waitSec || 3, speed: 0 };
          } else {
            addLog(`Arrived at ${wp.name}. Awaiting HMI START press.`, 'warning');
            return { ...prev, position: { x: wp.x, y: wp.y }, status: 'WAITING_HMI_START', hmiModalOpen: true, activeHmiWaypoint: wp, speed: 0 };
          }
        }

        const target = path[pIdx + 1];
        const dx = target.x - prev.position.x;
        const dy = target.y - prev.position.y;
        const dist = Math.hypot(dx, dy);
        const step = 2.2;
        const angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);

        if (dist <= step) {
          return { ...prev, position: { x: target.x, y: target.y }, pathIndex: pIdx + 1, heading: angle, trail: [...((prev.trail || []).slice(-60)), { x: target.x, y: target.y }] };
        }
        const nx = prev.position.x + (dx / dist) * step;
        const ny = prev.position.y + (dy / dist) * step;
        return { ...prev, position: { x: nx, y: ny }, heading: angle, speed: prev.targetSpeed, trail: [...((prev.trail || []).slice(-60)), { x: nx, y: ny }] };
      });
    }, 40);

    return () => clearInterval(navIntervalRef.current);
  }, [state.isMissionActive, state.status, state.isEStop, state.isStuck]);

  /* ── TIMER COUNTDOWN LOOP ── */
  useEffect(() => {
    clearInterval(timerIntervalRef.current);
    if (state.status !== 'WAITING_TIMER' || state.remainingWaitSec <= 0) return;

    timerIntervalRef.current = setInterval(() => {
      setState(prev => {
        if (prev.status !== 'WAITING_TIMER') return prev;
        if (prev.remainingWaitSec <= 1) {
          // Timer finished -> auto advance to next
          const nextIdx = prev.currentWpIndex + 1;
          if (nextIdx >= prev.waypoints.length) {
            addLog('Mission complete! All waypoints visited.', 'success');
            return { ...prev, isMissionActive: false, currentWpIndex: -1, currentPath: [], status: 'IDLE', speed: 0, remainingWaitSec: 0 };
          }
          const wp = prev.waypoints[nextIdx];
          const path = findPath(wp.floorId || prev.floorId, prev.position, { x: wp.x, y: wp.y }, prev.dynamicObstacles);
          addLog(`Timer ended → Proceeding to #${nextIdx + 1}: ${wp.name}`, 'info');
          return { ...prev, currentWpIndex: nextIdx, currentPath: path, pathIndex: 0, status: 'NAVIGATING', floorId: wp.floorId || prev.floorId, remainingWaitSec: 0 };
        }
        return { ...prev, remainingWaitSec: prev.remainingWaitSec - 1 };
      });
    }, 1000);

    return () => clearInterval(timerIntervalRef.current);
  }, [state.status, state.remainingWaitSec]);

  const clearWaypoints = useCallback(() => {
    const s = stateRef.current;
    const floor = FLOORS_DATA[s.floorId] || FLOORS_DATA.ground;
    const home = floor.spawnPoint || { x: 560, y: 280 };

    const homePath = findPath(s.floorId, s.position, { x: home.x, y: home.y }, s.dynamicObstacles);
    addLog(`Cleared waypoints! Returning HOME to Green Station Circle (${home.x}, ${home.y})`, 'warning');

    setState(prev => ({
      ...prev,
      waypoints: [],
      currentWpIndex: -1,
      currentPath: homePath,
      pathIndex: 0,
      isMissionActive: true,
      status: 'NAVIGATING',
    }));
  }, [setState, addLog]);

  const api = {
    ...state,
    changeFloor,
    toggleEStop,
    toggleSimulateStuck,
    addWaypoint,
    removeWaypoint,
    clearWaypoints,
    updateWaypoint,
    moveWaypointUp,
    moveWaypointDown,
    startMission,
    triggerHmiStart,
    setCompartmentLocked: (v) => setState(prev => ({ ...prev, compartmentLocked: v })),
    setSanitationMode: (m) => { setState(prev => ({ ...prev, sanitationMode: m })); addLog(`Sanitation mode: ${m}`, 'info'); },
    addLog,
  };

  return <RobotContext.Provider value={api}>{children}</RobotContext.Provider>;
}

export function useRobot() {
  const ctx = useContext(RobotContext);
  if (!ctx) throw new Error('useRobot must be used inside <RobotProvider>');
  return ctx;
}
