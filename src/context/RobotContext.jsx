/**
 * RobotContext.jsx — Real-Time State Engine & Cross-Tab Broadcast Synchronization
 * Syncs localization, FROM/TO routes, Wait Timer, Pharmacy Medicine Orders,
 * Rack assignments, and Time-Based Auto Schedules live between Admin (:5000) & HMI (:5001).
 */
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { FLOORS_DATA } from '../data/mapsData';
import { findPath } from '../utils/pathfinding';
import { getPharmacyPoint } from '../utils/floorHelpers';

const RobotContext = createContext(null);

const BC_CHANNEL = 'hamr_live_broadcast_v4';
const STORAGE_KEY = 'hamr_live_state_v4';

const BIT_DEFAULT_WAYPOINTS = [
  { id: 'bit-wp-1', name: 'Stop 1 (Bed 12)', x: 914, y: 315, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
  { id: 'bit-wp-2', name: 'Stop 2 (Bed 11)', x: 916, y: 296, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
  { id: 'bit-wp-3', name: 'Stop 3 (Bed 10)', x: 913, y: 207, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
];

const DEFAULT_FROM_TO_BY_FLOOR = {
  bitmap: {
    from: { x: 580, y: 355, name: 'Pharmacy Home Station', floorId: 'bitmap' },
    to: { x: 914, y: 315, name: 'Bed 12', floorId: 'bitmap' },
  },
  ground: {
    from: { x: 875, y: 255, name: 'Pharmacy', floorId: 'ground' },
    to: { x: 335, y: 90, name: 'Emergency Ward', floorId: 'ground' },
  },
  first: {
    from: { x: 530, y: 230, name: 'Central Corridor', floorId: 'first' },
    to: { x: 130, y: 80, name: 'ICU 1 - Bed 3', floorId: 'first' },
  },
  second: {
    from: { x: 530, y: 230, name: 'Central Corridor', floorId: 'second' },
    to: { x: 790, y: 90, name: 'Surgery Cabin 2', floorId: 'second' },
  },
  third: {
    from: { x: 160, y: 160, name: '3F Station Dot', floorId: 'third' },
    to: { x: 272, y: 170, name: 'Bed 1 Delivery', floorId: 'third' },
  },
  test: {
    from: { x: 500, y: 250, name: 'Test Home Station', floorId: 'test' },
    to: { x: 750, y: 200, name: 'Test Point B', floorId: 'test' },
  },
};

function makeLog(text, type = 'info') {
  const ts = new Date().toTimeString().slice(0, 8);
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return { id, ts, text, type };
}

function appendLog(logs, text, type = 'info') {
  return [makeLog(text, type), ...((logs || []).slice(0, 40))];
}

function getDateParts() {
  const now = new Date();
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return {
    date: `${y}-${mo}-${d}`,
    time: now.toTimeString().slice(0, 8),
  };
}

function appendHistory(history, { floorId, location, event, taskType = 'system', battery = 84 }) {
  const { date, time } = getDateParts();
  const floorName = FLOORS_DATA[floorId]?.name || floorId || 'Unknown';
  const entry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    time,
    floorId: floorId || 'bitmap',
    floorName,
    location: location || '—',
    event: event || '',
    taskType,
    battery: Math.max(0, Math.min(100, Math.round(battery ?? 84))),
  };
  return [entry, ...((history || []).slice(0, 299))];
}

function getDefaultRouteForFloor(floorId) {
  const entry = DEFAULT_FROM_TO_BY_FLOOR[floorId];
  if (entry) return entry;
  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.bitmap;
  const sp = floor?.spawnPoint || { x: 500, y: 250, label: 'HOME' };
  return {
    from: { x: sp.x, y: sp.y, name: sp.label || 'HOME', floorId },
    to: null,
  };
}

const INITIAL_STATE = {
  syncVersion: 1,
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

  // FROM → TO route selector state
  fromPoint: DEFAULT_FROM_TO_BY_FLOOR.bitmap.from,
  toPoint: DEFAULT_FROM_TO_BY_FLOOR.bitmap.to,
  routeWaitSec: 5,
  routeMode: 'Timer', // 'Timer' | 'Start'

  // Legacy waypoint queue (still supported)
  waypoints: BIT_DEFAULT_WAYPOINTS,
  currentWpIndex: -1,
  isMissionActive: false,
  currentPath: [],
  pathIndex: 0,
  trail: [],
  remainingWaitSec: 0,
  hmiModalOpen: false,
  activeHmiWaypoint: null,
  activeOrderId: null,
  dynamicObstacles: [],

  // Pharmacy Medicine Orders & Time-Based Auto Schedules
  medicineOrders: [],
  scheduledDeliveries: [],
  runAllActive: false,
  isAllPaused: false,
  movementHistory: [
    {
      id: 'hist-init-1',
      date: getDateParts().date,
      time: getDateParts().time,
      floorId: 'bitmap',
      floorName: 'BIT Map',
      location: 'Pharmacy Home Station',
      event: 'System online — ready for deliveries',
      taskType: 'system',
      battery: 84,
    },
  ],

  logs: [
    { id: 1, ts: '12:00:15', text: 'ROBOTIC_CORE v2.4 initialized. System online.', type: 'info' },
    { id: 2, ts: '12:01:10', text: 'Pharmacy dispatch & time-based medicine scheduler ready.', type: 'success' },
  ],
};

function normalizeRackName(rack) {
  if (rack === 'Rack 1' || rack === 'Rack 2' || rack === 'Rack 3') return rack;
  if (rack === 'Rack A1') return 'Rack 1';
  if (rack === 'Rack A2' || rack === 'Rack B2') return 'Rack 2';
  if (rack === 'Rack B1' || rack === 'Rack C1') return 'Rack 3';
  return 'Rack 1';
}

function sanitizeState(next, fallbackLogs = INITIAL_STATE.logs) {
  if (!next) return INITIAL_STATE;
  const safeFloor = FLOORS_DATA[next.floorId] ? next.floorId : 'bitmap';
  const rawOrders = Array.isArray(next.medicineOrders) ? next.medicineOrders : [];
  const rawScheds = Array.isArray(next.scheduledDeliveries) ? next.scheduledDeliveries : [];
  return {
    ...INITIAL_STATE,
    ...next,
    floorId: safeFloor,
    syncVersion: typeof next.syncVersion === 'number' ? next.syncVersion : 1,
    logs: Array.isArray(next.logs) && next.logs.length > 0 ? next.logs : fallbackLogs,
    waypoints: Array.isArray(next.waypoints) ? next.waypoints : BIT_DEFAULT_WAYPOINTS,
    trail: Array.isArray(next.trail) ? next.trail : [],
    currentPath: Array.isArray(next.currentPath) ? next.currentPath : [],
    dynamicObstacles: Array.isArray(next.dynamicObstacles) ? next.dynamicObstacles : [],
    medicineOrders: rawOrders.map(o => ({
      ...o,
      rack: normalizeRackName(o.rack),
      taskType: o.taskType || 'medicine',
    })),
    scheduledDeliveries: rawScheds.map(sc => ({
      ...sc,
      rack: normalizeRackName(sc.rack),
      taskType: sc.taskType || 'medicine',
    })),
    movementHistory: Array.isArray(next.movementHistory) ? next.movementHistory : [],
    routeWaitSec: typeof next.routeWaitSec === 'number' ? next.routeWaitSec : 5,
    routeMode: next.routeMode === 'Start' ? 'Start' : 'Timer',
  };
}

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const safe = sanitizeState(parsed);
      const floor = FLOORS_DATA[safe.floorId] || FLOORS_DATA.bitmap;
      const spawn = floor.spawnPoint || { x: 580, y: 355 };
      const defaults = getDefaultRouteForFloor(safe.floorId);

      // Always boot CLEAN in IDLE state — never auto-resume a stale mission on npm run dev!
      const cleanQueuedOrders = (safe.medicineOrders || [])
        .filter(o => o.status !== 'DELIVERED')
        .map(o => ({ ...o, status: o.status === 'LOADED' ? 'SENT_TO_PHARMACY' : o.status, isPaused: false }));

      return {
        ...safe,
        syncVersion: Date.now(),
        position: { x: spawn.x, y: spawn.y },
        heading: 0,
        speed: 0,
        status: 'IDLE',
        isEStop: false,
        isStuck: false,
        isMissionActive: false,
        runAllActive: false,
        isAllPaused: false,
        waypoints: [],
        currentWpIndex: -1,
        currentPath: [],
        pathIndex: 0,
        trail: [],
        remainingWaitSec: 0,
        hmiModalOpen: false,
        activeHmiWaypoint: null,
        activeOrderId: null,
        dynamicObstacles: [],
        fromPoint: safe.fromPoint || defaults.from,
        toPoint: safe.toPoint || defaults.to,
        medicineOrders: cleanQueuedOrders,
      };
    }
  } catch (_) {}
  return { ...INITIAL_STATE, syncVersion: Date.now() };
}

function getNowMinuteKey() {
  const now = new Date();
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const h = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  return { hhmm: `${h}:${mi}`, key: `${y}-${mo}-${d} ${h}:${mi}` };
}

export function RobotProvider({ children }) {
  const [state, _setState] = useState(getInitialState);
  const stateRef = useRef(state);
  const bootVersionRef = useRef(state.syncVersion);
  const bcRef = useRef(null);
  const navIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // Synchronized state setter with monotonic syncVersion
  const setState = useCallback((updater, broadcast = true) => {
    _setState(prev => {
      const rawNext = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      if (rawNext === prev) return prev;

      const nextVersion = Math.max(Date.now(), (prev.syncVersion || 0) + 1);
      const next = sanitizeState({ ...rawNext, syncVersion: nextVersion }, prev.logs || INITIAL_STATE.logs);
      stateRef.current = next;

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (_) {}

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
            body: JSON.stringify(next),
          }).catch(() => {});
        } catch (_) {}
      }
      return next;
    });
  }, []);

  // BroadcastChannel, Window Storage & Embedded Vite Sync Listener
  useEffect(() => {
    const applyIncoming = (raw) => {
      if (!raw || !raw.position) return;
      const incomingVersion = typeof raw.syncVersion === 'number' ? raw.syncVersion : 0;
      const localVersion = stateRef.current.syncVersion || 0;
      // Ignore stale snapshots older than our clean boot version!
      if (incomingVersion <= bootVersionRef.current) return;
      if (incomingVersion <= localVersion) return;

      const safeNext = sanitizeState(raw, stateRef.current.logs);
      _setState(safeNext);
      stateRef.current = safeNext;
    };

    try {
      bcRef.current = new BroadcastChannel(BC_CHANNEL);
      bcRef.current.onmessage = (e) => {
        if (e.data?.type === 'LIVE_SYNC' && e.data.payload) {
          applyIncoming(e.data.payload);
        }
      };
    } catch (_) {}

    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          applyIncoming(JSON.parse(e.newValue));
        } catch (_) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // Native Embedded Vite Sync Polling (Port 5000 <-> Port 5001)
    const syncPollInterval = setInterval(() => {
      fetch('/api/sync_state')
        .then(r => r.json())
        .then(raw => applyIncoming(raw))
        .catch(() => {});
    }, 250);

    return () => {
      bcRef.current?.close();
      window.removeEventListener('storage', handleStorage);
      clearInterval(syncPollInterval);
    };
  }, []);

  const addLog = useCallback((text, type = 'info') => {
    setState(prev => ({ ...prev, logs: appendLog(prev.logs, text, type) }));
  }, [setState]);

  const changeFloor = useCallback((id) => {
    if (!FLOORS_DATA[id]) return;
    const spawn = FLOORS_DATA[id]?.spawnPoint || { x: 500, y: 250 };
    const defaultWps = id === 'bitmap'
      ? BIT_DEFAULT_WAYPOINTS
      : (FLOORS_DATA[id]?.presets?.map((p, idx) => ({ id: `wp-${idx + 1}`, ...p, floorId: id })) || []);
    const defaults = getDefaultRouteForFloor(id);

    setState(prev => ({
      ...prev,
      floorId: id,
      position: { x: spawn.x, y: spawn.y },
      fromPoint: defaults.from,
      toPoint: defaults.to,
      waypoints: defaultWps,
      currentWpIndex: -1,
      isMissionActive: false,
      status: 'IDLE',
      speed: 0,
      currentPath: [],
      pathIndex: 0,
      trail: [],
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      activeOrderId: null,
      movementHistory: appendHistory(prev.movementHistory, {
        floorId: id,
        location: spawn.label || 'HOME',
        event: `Switched map to ${FLOORS_DATA[id]?.name}`,
        taskType: 'system',
        battery: prev.battery,
      }),
      logs: appendLog(prev.logs, `Map changed to ${FLOORS_DATA[id]?.name}`, 'info'),
    }));
  }, [setState]);

  const toggleEStop = useCallback(() => {
    setState(prev => {
      const next = !prev.isEStop;
      return {
        ...prev,
        isEStop: next,
        status: next ? 'E_STOP' : 'IDLE',
        speed: 0,
        movementHistory: appendHistory(prev.movementHistory, {
          floorId: prev.floorId,
          location: `(${Math.round(prev.position.x)}, ${Math.round(prev.position.y)})`,
          event: next ? 'Emergency Stop engaged' : 'Emergency Stop released',
          taskType: 'system',
          battery: prev.battery,
        }),
        logs: appendLog(prev.logs, next ? 'EMERGENCY STOP ENGAGED!' : 'E-Stop released. System ready.', next ? 'danger' : 'info'),
      };
    });
  }, [setState]);

  const toggleSimulateStuck = useCallback(() => {
    setState(prev => {
      const next = !prev.isStuck;
      if (next) {
        const obs = [{ x: prev.position.x + 35, y: prev.position.y, radius: 24, label: 'Obstacle' }];
        return {
          ...prev,
          isStuck: next,
          dynamicObstacles: obs,
          status: 'STUCK',
          speed: 0,
          logs: appendLog(prev.logs, 'CRITICAL: Obstacle detected! Robot stuck.', 'danger'),
        };
      }
      return {
        ...prev,
        isStuck: next,
        dynamicObstacles: [],
        status: prev.isMissionActive ? 'NAVIGATING' : 'IDLE',
        logs: appendLog(prev.logs, 'Obstacle cleared. Resuming path.', 'success'),
      };
    });
  }, [setState]);

  /* ── FROM / TO ROUTE ACTIONS ── */
  const setFromPoint = useCallback((pt) => {
    if (!pt) return;
    setState(prev => ({
      ...prev,
      fromPoint: {
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        name: pt.name || `(${Math.round(pt.x)}, ${Math.round(pt.y)})`,
        floorId: pt.floorId || prev.floorId,
      },
      logs: appendLog(prev.logs, `FROM set → ${pt.name || `(${Math.round(pt.x)}, ${Math.round(pt.y)})`}`, 'info'),
    }));
  }, [setState]);

  const setToPoint = useCallback((pt) => {
    if (!pt) return;
    setState(prev => ({
      ...prev,
      toPoint: {
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        name: pt.name || `(${Math.round(pt.x)}, ${Math.round(pt.y)})`,
        floorId: pt.floorId || prev.floorId,
      },
      logs: appendLog(prev.logs, `TO set → ${pt.name || `(${Math.round(pt.x)}, ${Math.round(pt.y)})`}`, 'info'),
    }));
  }, [setState]);

  const swapFromTo = useCallback(() => {
    setState(prev => ({
      ...prev,
      fromPoint: prev.toPoint,
      toPoint: prev.fromPoint,
    }));
  }, [setState]);

  const setRouteConfig = useCallback((updates) => {
    setState(prev => ({
      ...prev,
      routeWaitSec: updates.waitSec !== undefined ? Math.max(0, Number(updates.waitSec) || 0) : prev.routeWaitSec,
      routeMode: updates.mode !== undefined ? (updates.mode === 'Start' ? 'Start' : 'Timer') : prev.routeMode,
    }));
  }, [setState]);

  const dispatchFromTo = useCallback(() => {
    const s = stateRef.current;
    if (s.isEStop) {
      addLog('E-Stop active. Release E-Stop first.', 'danger');
      return;
    }
    if (!s.toPoint) {
      addLog('Please select a TO destination on the map.', 'warning');
      return;
    }

    const targetFloor = s.toPoint.floorId || s.floorId;
    const fromPt = s.fromPoint;
    const wps = [];

    // Include FROM leg only if it is set and robot isn't already there
    if (fromPt && Math.hypot(s.position.x - fromPt.x, s.position.y - fromPt.y) > 25) {
      wps.push({
        id: `rt-from-${Date.now()}`,
        name: `FROM: ${fromPt.name}`,
        x: fromPt.x,
        y: fromPt.y,
        floorId: fromPt.floorId || targetFloor,
        mode: 'Timer',
        waitSec: 2,
        color: '#00c885',
        legType: 'ROUTE_FROM',
      });
    }

    wps.push({
      id: `rt-to-${Date.now()}`,
      name: s.toPoint.name,
      x: s.toPoint.x,
      y: s.toPoint.y,
      floorId: targetFloor,
      mode: s.routeMode || 'Timer',
      waitSec: s.routeWaitSec ?? 5,
      color: '#0099cc',
      legType: 'ROUTE_TO',
    });

    const first = wps[0];
    const path = findPath(first.floorId || s.floorId, s.position, { x: first.x, y: first.y }, s.dynamicObstacles);

    setState(prev => ({
      ...prev,
      floorId: first.floorId || prev.floorId,
      waypoints: wps,
      currentWpIndex: 0,
      currentPath: path,
      pathIndex: 0,
      isMissionActive: true,
      status: 'NAVIGATING',
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      activeOrderId: null,
      logs: appendLog(
        prev.logs,
        `Dispatched route: ${fromPt?.name || 'Bot'} → ${s.toPoint.name} (${s.routeMode === 'Start' ? 'Start Btn' : `${s.routeWaitSec}s wait`})`,
        'success'
      ),
    }));
  }, [setState, addLog]);

  /* ── UNIVERSAL DELIVERY TASK WORKFLOW (Medicine / Report / Sample: ANY FROM → ANY TO) ── */
  const createMedicineOrder = useCallback((orderInput) => {
    const s = stateRef.current;
    if (s.isEStop) {
      addLog('E-Stop active. Release E-Stop before sending robot.', 'danger');
      return null;
    }

    const orderFloorId = orderInput.floorId || s.floorId;
    const floor = FLOORS_DATA[orderFloorId] || FLOORS_DATA.bitmap;
    const pharm = getPharmacyPoint(floor);
    const taskType = ['medicine', 'report', 'sample'].includes(orderInput.taskType) ? orderInput.taskType : 'medicine';
    const typeLabel = taskType === 'report' ? 'Report' : taskType === 'sample' ? 'Sample' : 'Medicine';

    // Use chosen FROM directly! Only default to Pharmacy if Medicine task has no FROM specified.
    const rawFrom = orderInput.from || (taskType === 'medicine' ? pharm : s.fromPoint || floor.spawnPoint || pharm);
    const pickupPt = {
      x: Math.round(rawFrom.x),
      y: Math.round(rawFrom.y),
      name: rawFrom.name || rawFrom.label || 'Pickup',
    };

    const toTarget = orderInput.to || s.toPoint;
    if (!toTarget) {
      addLog('Select a destination (TO) first.', 'warning');
      return null;
    }

    const orderId = `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const newOrder = {
      id: orderId,
      taskType,
      createdAt: new Date().toTimeString().slice(0, 5),
      floorId: orderFloorId,
      from: pickupPt,
      to: { x: Math.round(toTarget.x), y: Math.round(toTarget.y), name: toTarget.name },
      rack: orderInput.rack || 'Rack 1',
      priority: orderInput.priority === 'Urgent' ? 'Urgent' : 'Routine',
      medicines: Array.isArray(orderInput.medicines) ? orderInput.medicines : [],
      notes: orderInput.notes || '',
      waitSec: Number(orderInput.waitSec ?? s.routeWaitSec ?? 5),
      mode: orderInput.mode === 'Start' ? 'Start' : 'Timer',
      status: 'SENT_TO_PHARMACY',
      source: orderInput.source === 'SCHEDULE' ? 'SCHEDULE' : 'DOCTOR',
      scheduleTime: orderInput.scheduleTime || null,
    };

    const pickupWp = {
      id: `wp-pick-${orderId}`,
      name: `Pickup: ${pickupPt.name}`,
      x: pickupPt.x,
      y: pickupPt.y,
      floorId: orderFloorId,
      mode: newOrder.mode === 'Start' ? 'Start' : 'Timer',
      waitSec: newOrder.mode === 'Start' ? 0 : 2,
      color: taskType === 'report' ? '#38bdf8' : taskType === 'sample' ? '#c084fc' : '#f59e0b',
      legType: 'PHARMACY_PICKUP',
      orderId,
    };

    const dropWp = {
      id: `wp-drop-${orderId}`,
      name: newOrder.to.name,
      x: newOrder.to.x,
      y: newOrder.to.y,
      floorId: orderFloorId,
      mode: newOrder.mode,
      waitSec: newOrder.waitSec,
      color: '#00c885',
      legType: 'PATIENT_DELIVERY',
      orderId,
    };

    // ALWAYS add to Tasks queue without auto-starting — user starts from Tasks pane via GO / START ALL!
    const itemSummary = newOrder.medicines.map(m => `${m.name} x${m.qty}`).join(', ');
    setState(prev => ({
      ...prev,
      medicineOrders: [...prev.medicineOrders, { ...newOrder, isPaused: false }].slice(-30),
      movementHistory: appendHistory(prev.movementHistory, {
        floorId: orderFloorId,
        location: `${pickupPt.name} → ${newOrder.to.name}`,
        event: `${newOrder.source === 'SCHEDULE' ? `Scheduled (${newOrder.scheduleTime}) added` : 'Added to Tasks'} (${newOrder.rack}): ${itemSummary || typeLabel}`,
        taskType,
        battery: prev.battery,
      }),
      logs: appendLog(
        prev.logs,
        `[${newOrder.source === 'SCHEDULE' ? `SCHEDULED ${newOrder.scheduleTime}` : 'QUEUED'}] ${pickupPt.name} → ${newOrder.to.name} (${newOrder.rack}) — Ready in Tasks`,
        'info'
      ),
    }));

    return orderId;
  }, [setState, addLog]);

  const startOrderNow = useCallback((orderId, keepRunAll = false) => {
    const s = stateRef.current;
    if (s.isEStop) {
      addLog('E-Stop active. Release E-Stop first.', 'danger');
      return;
    }
    const order = s.medicineOrders.find(o => o.id === orderId);
    if (!order || order.status === 'DELIVERED') return;

    // If this exact task is currently PAUSED with a saved path, resume right from where it stopped!
    if (s.activeOrderId === orderId && s.status === 'PAUSED' && s.currentPath.length > 0) {
      setState(prev => ({
        ...prev,
        status: prev.remainingWaitSec > 0 ? 'WAITING_TIMER' : 'NAVIGATING',
        isMissionActive: true,
        isAllPaused: false,
        medicineOrders: prev.medicineOrders.map(o =>
          o.id === orderId ? { ...o, isPaused: false } : o
        ),
        logs: appendLog(prev.logs, `Resumed: ${order.from?.name} → ${order.to?.name}`, 'info'),
      }));
      return;
    }

    const floor = FLOORS_DATA[order.floorId] || FLOORS_DATA.bitmap;
    const pickupPt = order.from || floor.spawnPoint || { x: 500, y: 250, name: 'Pickup' };
    const isLoaded = order.status === 'LOADED';
    const targetPt = isLoaded ? order.to : pickupPt;

    const pickupWp = {
      id: `wp-pick-${orderId}`,
      name: `Pickup: ${pickupPt.name}`,
      x: pickupPt.x,
      y: pickupPt.y,
      floorId: order.floorId,
      mode: order.mode === 'Start' ? 'Start' : 'Timer',
      waitSec: order.mode === 'Start' ? 0 : 2,
      color: order.taskType === 'report' ? '#38bdf8' : order.taskType === 'sample' ? '#c084fc' : '#f59e0b',
      legType: 'PHARMACY_PICKUP',
      orderId,
    };
    const dropWp = {
      id: `wp-drop-${orderId}`,
      name: order.to.name,
      x: order.to.x,
      y: order.to.y,
      floorId: order.floorId,
      mode: order.mode || 'Timer',
      waitSec: order.waitSec ?? 5,
      color: '#00c885',
      legType: 'PATIENT_DELIVERY',
      orderId,
    };

    const startPos = order.floorId === s.floorId ? s.position : (floor.spawnPoint || s.position);
    const path = findPath(order.floorId, startPos, { x: targetPt.x, y: targetPt.y }, order.floorId === s.floorId ? s.dynamicObstacles : []);

    setState(prev => ({
      ...prev,
      floorId: order.floorId,
      position: startPos,
      waypoints: isLoaded ? [dropWp] : [pickupWp, dropWp],
      currentWpIndex: 0,
      currentPath: path,
      pathIndex: 0,
      isMissionActive: true,
      runAllActive: keepRunAll ? true : prev.runAllActive,
      isAllPaused: false,
      status: 'NAVIGATING',
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      activeOrderId: orderId,
      medicineOrders: prev.medicineOrders.map(o =>
        o.id === orderId ? { ...o, isPaused: false } : o
      ),
      movementHistory: appendHistory(prev.movementHistory, {
        floorId: order.floorId,
        location: targetPt.name,
        event: isLoaded ? `Resumed delivery (${order.rack}) → ${order.to.name}` : `Started pickup at ${pickupPt.name} (${order.rack})`,
        taskType: order.taskType || 'medicine',
        battery: prev.battery,
      }),
      logs: appendLog(prev.logs, `Started task: ${pickupPt.name} → ${order.to.name} (${order.rack})`, 'success'),
    }));
  }, [setState, addLog]);

  const togglePauseOrder = useCallback((orderId) => {
    setState(prev => {
      const target = prev.medicineOrders.find(o => o.id === orderId);
      if (!target || target.status === 'DELIVERED') return prev;
      const isAct = prev.activeOrderId === orderId;
      const nextPaused = !target.isPaused;
      return {
        ...prev,
        medicineOrders: prev.medicineOrders.map(o =>
          o.id === orderId ? { ...o, isPaused: nextPaused } : o
        ),
        status: isAct
          ? (nextPaused ? 'PAUSED' : (prev.remainingWaitSec > 0 ? 'WAITING_TIMER' : 'NAVIGATING'))
          : prev.status,
        speed: isAct && nextPaused ? 0 : prev.speed,
        logs: appendLog(
          prev.logs,
          `${nextPaused ? 'Paused' : 'Resumed'} task: ${target.from?.name || 'Pickup'} → ${target.to?.name}`,
          nextPaused ? 'warning' : 'info'
        ),
      };
    });
  }, [setState]);

  const togglePauseAll = useCallback(() => {
    setState(prev => {
      const pausing = !prev.isAllPaused && prev.status !== 'PAUSED';
      if (pausing) {
        return {
          ...prev,
          isAllPaused: true,
          status: prev.isMissionActive || prev.status === 'NAVIGATING' || prev.status === 'WAITING_TIMER' ? 'PAUSED' : prev.status,
          speed: 0,
          logs: appendLog(prev.logs, 'All tasks PAUSED.', 'warning'),
        };
      }
      return {
        ...prev,
        isAllPaused: false,
        status: prev.status === 'PAUSED'
          ? (prev.remainingWaitSec > 0 ? 'WAITING_TIMER' : 'NAVIGATING')
          : prev.status,
        logs: appendLog(prev.logs, 'All tasks RESUMED.', 'success'),
      };
    });
  }, [setState]);

  const startAllTasks = useCallback(() => {
    const s = stateRef.current;
    if (s.isEStop) {
      addLog('E-Stop active. Release E-Stop first.', 'danger');
      return;
    }
    // If paused mid-task, just resume!
    if (s.activeOrderId && (s.status === 'PAUSED' || s.isAllPaused)) {
      startOrderNow(s.activeOrderId, true);
      return;
    }
    const firstPending = s.medicineOrders.find(o => o.status !== 'DELIVERED' && !o.isPaused);
    if (!firstPending) {
      addLog('No unpaused pending tasks to start.', 'warning');
      return;
    }
    startOrderNow(firstPending.id, true);
  }, [addLog, startOrderNow]);

  const moveOrderUp = useCallback((orderId) => {
    setState(prev => {
      const idx = prev.medicineOrders.findIndex(o => o.id === orderId);
      if (idx <= 0) return prev;
      const next = [...prev.medicineOrders];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return { ...prev, medicineOrders: next };
    });
  }, [setState]);

  const moveOrderDown = useCallback((orderId) => {
    setState(prev => {
      const idx = prev.medicineOrders.findIndex(o => o.id === orderId);
      if (idx < 0 || idx >= prev.medicineOrders.length - 1) return prev;
      const next = [...prev.medicineOrders];
      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
      return { ...prev, medicineOrders: next };
    });
  }, [setState]);

  const markOrderReady = useCallback((orderId) => {
    setState(prev => {
      const target = prev.medicineOrders.find(o => o.id === orderId);
      if (!target) return prev;
      return {
        ...prev,
        medicineOrders: prev.medicineOrders.map(o =>
          o.id === orderId ? { ...o, status: 'READY' } : o
        ),
        logs: appendLog(
          prev.logs,
          `Ready at ${target.from?.name || 'Pickup'}: kept ready for ${target.to.name} (${target.rack}).`,
          'info'
        ),
      };
    });
  }, [setState]);

  const markOrderLoadedAndDispatch = useCallback((orderId) => {
    const s = stateRef.current;
    const order = s.medicineOrders.find(o => o.id === orderId);
    if (!order) return;
    if (s.isEStop) {
      addLog('E-Stop active. Release E-Stop before dispatch.', 'danger');
      return;
    }

    const bedWp = {
      id: `wp-bed-${orderId}`,
      name: order.to.name,
      x: order.to.x,
      y: order.to.y,
      floorId: order.floorId,
      mode: order.mode || 'Timer',
      waitSec: order.waitSec ?? 5,
      color: '#00c885',
      legType: 'PATIENT_DELIVERY',
      orderId,
    };

    const startPos = s.floorId === order.floorId ? s.position : (FLOORS_DATA[order.floorId]?.spawnPoint || s.position);
    const path = findPath(order.floorId, startPos, { x: bedWp.x, y: bedWp.y }, s.floorId === order.floorId ? s.dynamicObstacles : []);

    setState(prev => ({
      ...prev,
      floorId: order.floorId,
      position: startPos,
      medicineOrders: prev.medicineOrders.map(o =>
        o.id === orderId ? { ...o, status: 'LOADED' } : o
      ),
      compartmentLocked: true,
      waypoints: [bedWp],
      currentWpIndex: 0,
      currentPath: path,
      pathIndex: 0,
      isMissionActive: true,
      status: 'NAVIGATING',
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      activeOrderId: orderId,
      movementHistory: appendHistory(prev.movementHistory, {
        floorId: order.floorId,
        location: order.from?.name || 'Pickup',
        event: `Loaded in ${order.rack} → Departed to ${order.to.name}`,
        taskType: order.taskType || 'medicine',
        battery: prev.battery,
      }),
      logs: appendLog(
        prev.logs,
        `Loaded in ${order.rack} & locked! Dispatched to ${order.to.name}.`,
        'success'
      ),
    }));
  }, [setState, addLog]);

  const markOrderDelivered = useCallback((orderId) => {
    setState(prev => {
      const target = prev.medicineOrders.find(o => o.id === orderId);
      if (!target) return prev;
      const wasActive = prev.activeOrderId === orderId;
      const nextBattery = Math.max(10, prev.battery - 1);
      return {
        ...prev,
        battery: nextBattery,
        medicineOrders: prev.medicineOrders.map(o =>
          o.id === orderId ? { ...o, status: 'DELIVERED', completedAt: Date.now() } : o
        ),
        activeOrderId: wasActive ? null : prev.activeOrderId,
        isMissionActive: wasActive ? false : prev.isMissionActive,
        status: wasActive ? 'IDLE' : prev.status,
        currentPath: wasActive ? [] : prev.currentPath,
        speed: wasActive ? 0 : prev.speed,
        hmiModalOpen: wasActive ? false : prev.hmiModalOpen,
        activeHmiWaypoint: wasActive ? null : prev.activeHmiWaypoint,
        movementHistory: appendHistory(prev.movementHistory, {
          floorId: target.floorId,
          location: target.to?.name || 'Destination',
          event: `Delivered ${target.from?.name || ''} → ${target.to?.name || ''} (${target.rack} freed)`,
          taskType: target.taskType || 'medicine',
          battery: nextBattery,
        }),
        logs: appendLog(
          prev.logs,
          `Delivery COMPLETE: ${target.to.name} received (${target.rack} is now FREE).`,
          'success'
        ),
      };
    });
  }, [setState]);

  const clearMovementHistory = useCallback(() => {
    setState(prev => ({ ...prev, movementHistory: [] }));
  }, [setState]);

  // Auto-delete completed (grey) tasks after 2.5s & auto-start the next queued task if idle!
  useEffect(() => {
    const hasCompleted = state.medicineOrders.some(o => o.status === 'DELIVERED');
    if (!hasCompleted) return;

    const timer = setTimeout(() => {
      setState(prev => {
        const remaining = prev.medicineOrders.filter(o => o.status !== 'DELIVERED');
        return {
          ...prev,
          medicineOrders: remaining,
        };
      });

      // After removing completed task, only auto-start next queued task if START ALL is active & not paused!
      const s = stateRef.current;
      if (s.runAllActive && !s.isAllPaused && !s.isEStop && !s.activeOrderId && !s.isMissionActive && s.status === 'IDLE') {
        const nextQueued = s.medicineOrders.find(o => o.status !== 'DELIVERED' && !o.isPaused);
        if (nextQueued) {
          startOrderNow(nextQueued.id, true);
        } else {
          setState(prev => ({ ...prev, runAllActive: false }));
        }
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [state.medicineOrders, setState, startOrderNow]);

  const deleteOrder = useCallback((orderId) => {
    setState(prev => ({
      ...prev,
      medicineOrders: prev.medicineOrders.filter(o => o.id !== orderId),
      activeOrderId: prev.activeOrderId === orderId ? null : prev.activeOrderId,
    }));
  }, [setState]);

  const clearDeliveredOrders = useCallback(() => {
    setState(prev => ({
      ...prev,
      medicineOrders: prev.medicineOrders.filter(o => o.status !== 'DELIVERED'),
    }));
  }, [setState]);

  /* ── TIME-BASED AUTO DELIVERY SCHEDULER ── */
  const addSchedule = useCallback((sched) => {
    const newSched = {
      id: `sch-${Date.now().toString(36)}`,
      enabled: true,
      taskType: sched.taskType || 'medicine',
      time: sched.time || '09:00',
      floorId: sched.floorId || stateRef.current.floorId,
      from: sched.from || null,
      to: sched.to,
      rack: sched.rack || 'Rack 2',
      medicines: Array.isArray(sched.medicines) ? sched.medicines : [],
      waitSec: Number(sched.waitSec ?? 5),
      mode: sched.mode === 'Start' ? 'Start' : 'Timer',
      lastTriggeredDate: null,
    };
    setState(prev => ({
      ...prev,
      scheduledDeliveries: [newSched, ...prev.scheduledDeliveries],
      logs: appendLog(
        prev.logs,
        `Scheduled @ ${newSched.time}: ${newSched.from?.name || 'Pickup'} → ${newSched.to?.name} (${newSched.rack})`,
        'info'
      ),
    }));
  }, [setState]);

  const toggleSchedule = useCallback((id) => {
    setState(prev => ({
      ...prev,
      scheduledDeliveries: prev.scheduledDeliveries.map(sc =>
        sc.id === id ? { ...sc, enabled: !sc.enabled } : sc
      ),
    }));
  }, [setState]);

  const deleteSchedule = useCallback((id) => {
    setState(prev => ({
      ...prev,
      scheduledDeliveries: prev.scheduledDeliveries.filter(sc => sc.id !== id),
    }));
  }, [setState]);

  const runScheduleNow = useCallback((id) => {
    const sched = stateRef.current.scheduledDeliveries.find(sc => sc.id === id);
    if (!sched) return;
    const { key } = getNowMinuteKey();
    setState(prev => ({
      ...prev,
      scheduledDeliveries: prev.scheduledDeliveries.map(sc =>
        sc.id === id ? { ...sc, lastTriggeredDate: key } : sc
      ),
    }));
    createMedicineOrder({
      taskType: sched.taskType || 'medicine',
      floorId: sched.floorId,
      from: sched.from,
      to: sched.to,
      rack: sched.rack,
      priority: 'Routine',
      medicines: sched.medicines,
      notes: `Auto-scheduled for ${sched.time}`,
      waitSec: sched.waitSec,
      mode: sched.mode,
      source: 'SCHEDULE',
      scheduleTime: sched.time,
    });
  }, [setState, createMedicineOrder]);

  // Check schedules every second against local clock (HH:MM)
  useEffect(() => {
    const checkSchedules = () => {
      const s = stateRef.current;
      if (s.isEStop || !s.scheduledDeliveries.length) return;
      const { hhmm, key } = getNowMinuteKey();
      const due = s.scheduledDeliveries.find(
        sc => sc.enabled && sc.time === hhmm && sc.lastTriggeredDate !== key
      );
      if (due) {
        runScheduleNow(due.id);
      }
    };
    const interval = setInterval(checkSchedules, 1000);
    return () => clearInterval(interval);
  }, [runScheduleNow]);

  /* ── LEGACY WAYPOINT QUEUE ACTIONS ── */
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
      if (prev.isMissionActive && prev.status === 'IDLE' && prev.currentWpIndex >= prev.waypoints.length - 1) {
        const nextIdx = prev.currentWpIndex + 1;
        const path = findPath(wp.floorId, prev.position, { x: wp.x, y: wp.y }, prev.dynamicObstacles);
        return {
          ...prev,
          waypoints: newWaypoints,
          currentWpIndex: nextIdx,
          currentPath: path,
          pathIndex: 0,
          status: 'NAVIGATING',
          logs: appendLog(prev.logs, `Added ${wp.name} @ (${wp.x}, ${wp.y})`, 'info'),
        };
      }
      return {
        ...prev,
        waypoints: newWaypoints,
        logs: appendLog(prev.logs, `Added ${wp.name} @ (${wp.x}, ${wp.y})`, 'info'),
      };
    });
  }, [setState]);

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

  const startMission = useCallback(() => {
    const s = stateRef.current;
    if (!s.waypoints.length) { addLog('No waypoints in queue.', 'warning'); return; }
    if (s.isEStop) { addLog('E-Stop active.', 'danger'); return; }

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
      logs: appendLog(prev.logs, `Mission active → Heading to #${targetIdx + 1}: ${wp.name}`, 'success'),
    }));
  }, [setState, addLog]);

  const triggerHmiStart = useCallback(() => {
    const s = stateRef.current;
    const currentWp = s.waypoints[s.currentWpIndex];

    // If waiting at Pharmacy pickup for a medicine order, mark it LOADED and dispatch to patient bed
    if (currentWp?.legType === 'PHARMACY_PICKUP' && currentWp.orderId) {
      markOrderLoadedAndDispatch(currentWp.orderId);
      return;
    }

    const nextIdx = s.currentWpIndex + 1;
    const updatedOrders = currentWp?.legType === 'PATIENT_DELIVERY' && currentWp.orderId
      ? s.medicineOrders.map(o => o.id === currentWp.orderId ? { ...o, status: 'DELIVERED' } : o)
      : s.medicineOrders;

    if (nextIdx >= s.waypoints.length) {
      const doneOrder = currentWp?.orderId ? s.medicineOrders.find(o => o.id === currentWp.orderId) : null;
      const nextBattery = doneOrder ? Math.max(10, s.battery - 1) : s.battery;
      setState(prev => ({
        ...prev,
        battery: nextBattery,
        medicineOrders: updatedOrders,
        isMissionActive: false,
        currentWpIndex: -1,
        currentPath: [],
        status: 'IDLE',
        speed: 0,
        hmiModalOpen: false,
        activeHmiWaypoint: null,
        activeOrderId: null,
        movementHistory: appendHistory(prev.movementHistory, {
          floorId: prev.floorId,
          location: currentWp?.name || 'Destination',
          event: doneOrder
            ? `Collected & completed (${doneOrder.rack} freed)`
            : 'Delivery confirmed on HMI',
          taskType: doneOrder?.taskType || 'system',
          battery: nextBattery,
        }),
        logs: appendLog(prev.logs, 'Mission complete! Delivery confirmed.', 'success'),
      }));
      return;
    }

    const wp = s.waypoints[nextIdx];
    const path = findPath(wp.floorId || s.floorId, s.position, { x: wp.x, y: wp.y }, s.dynamicObstacles);

    setState(prev => ({
      ...prev,
      medicineOrders: updatedOrders,
      currentWpIndex: nextIdx,
      currentPath: path,
      pathIndex: 0,
      status: 'NAVIGATING',
      floorId: wp.floorId || prev.floorId,
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      logs: appendLog(prev.logs, `HMI Start pressed! Resuming to #${nextIdx + 1}: ${wp.name}`, 'success'),
    }));
  }, [setState, markOrderLoadedAndDispatch]);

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
            return {
              ...prev,
              isMissionActive: false,
              currentPath: [],
              status: 'IDLE',
              speed: 0,
              logs: appendLog(prev.logs, 'Bot arrived back at HOME station circle. Parked & ready.', 'success'),
            };
          }

          if (wp.mode === 'Timer' && wp.waitSec > 0) {
            return {
              ...prev,
              position: { x: wp.x, y: wp.y },
              status: 'WAITING_TIMER',
              remainingWaitSec: wp.waitSec,
              speed: 0,
              logs: appendLog(prev.logs, `Arrived at ${wp.name}. Waiting ${wp.waitSec}s…`, 'info'),
            };
          }
          if (wp.mode === 'Timer' && wp.waitSec === 0) {
            const nextIdx = prev.currentWpIndex + 1;
            const updatedOrders = wp.legType === 'PATIENT_DELIVERY' && wp.orderId
              ? prev.medicineOrders.map(o => o.id === wp.orderId ? { ...o, status: 'DELIVERED' } : o)
              : prev.medicineOrders;
            if (nextIdx >= prev.waypoints.length) {
              return {
                ...prev,
                position: { x: wp.x, y: wp.y },
                medicineOrders: updatedOrders,
                isMissionActive: false,
                currentWpIndex: -1,
                currentPath: [],
                status: 'IDLE',
                speed: 0,
                activeOrderId: null,
                logs: appendLog(prev.logs, `Delivered & complete at ${wp.name}!`, 'success'),
              };
            }
            const nextWp = prev.waypoints[nextIdx];
            const nextPath = findPath(nextWp.floorId || prev.floorId, { x: wp.x, y: wp.y }, { x: nextWp.x, y: nextWp.y }, prev.dynamicObstacles);
            return {
              ...prev,
              position: { x: wp.x, y: wp.y },
              medicineOrders: updatedOrders,
              currentWpIndex: nextIdx,
              currentPath: nextPath,
              pathIndex: 0,
              status: 'NAVIGATING',
              speed: 0,
              logs: appendLog(prev.logs, `Arrived at ${wp.name} → Heading to ${nextWp.name}`, 'info'),
            };
          }
          return {
            ...prev,
            position: { x: wp.x, y: wp.y },
            status: 'WAITING_HMI_START',
            hmiModalOpen: true,
            activeHmiWaypoint: wp,
            speed: 0,
            movementHistory: appendHistory(prev.movementHistory, {
              floorId: prev.floorId,
              location: wp.name.replace('Pickup: ', ''),
              event: wp.legType === 'PHARMACY_PICKUP' ? 'Arrived at pickup — waiting to load rack' : 'Arrived — waiting for staff handover',
              taskType: prev.medicineOrders.find(o => o.id === wp.orderId)?.taskType || 'system',
              battery: prev.battery,
            }),
            logs: appendLog(
              prev.logs,
              wp.legType === 'PHARMACY_PICKUP'
                ? `Arrived at ${wp.name}! Waiting for staff to load items into Rack.`
                : `Arrived at ${wp.name}. Awaiting HMI START press.`,
              'warning'
            ),
          };
        }

        const target = path[pIdx + 1];
        const dx = target.x - prev.position.x;
        const dy = target.y - prev.position.y;
        const dist = Math.hypot(dx, dy);
        const step = 2.2;
        const angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);

        if (dist <= step) {
          return {
            ...prev,
            position: { x: target.x, y: target.y },
            pathIndex: pIdx + 1,
            heading: angle,
            trail: [...((prev.trail || []).slice(-60)), { x: target.x, y: target.y }],
          };
        }
        const nx = prev.position.x + (dx / dist) * step;
        const ny = prev.position.y + (dy / dist) * step;
        return {
          ...prev,
          position: { x: nx, y: ny },
          heading: angle,
          speed: prev.targetSpeed,
          trail: [...((prev.trail || []).slice(-60)), { x: nx, y: ny }],
        };
      });
    }, 40);

    return () => clearInterval(navIntervalRef.current);
  }, [state.isMissionActive, state.status, state.isEStop, state.isStuck, setState]);

  /* ── TIMER COUNTDOWN LOOP ── */
  useEffect(() => {
    clearInterval(timerIntervalRef.current);
    if (state.status !== 'WAITING_TIMER' || state.remainingWaitSec <= 0) return;

    timerIntervalRef.current = setInterval(() => {
      setState(prev => {
        if (prev.status !== 'WAITING_TIMER') return prev;
        if (prev.remainingWaitSec <= 1) {
          const currentWp = prev.waypoints[prev.currentWpIndex];
          const updatedOrders = currentWp?.legType === 'PATIENT_DELIVERY' && currentWp.orderId
            ? prev.medicineOrders.map(o => o.id === currentWp.orderId ? { ...o, status: 'DELIVERED' } : o)
            : prev.medicineOrders;

          const nextIdx = prev.currentWpIndex + 1;
          if (nextIdx >= prev.waypoints.length) {
            const doneOrder = currentWp?.orderId ? prev.medicineOrders.find(o => o.id === currentWp.orderId) : null;
            const nextBattery = doneOrder ? Math.max(10, prev.battery - 1) : prev.battery;
            return {
              ...prev,
              battery: nextBattery,
              medicineOrders: updatedOrders,
              isMissionActive: false,
              currentWpIndex: -1,
              currentPath: [],
              status: 'IDLE',
              speed: 0,
              remainingWaitSec: 0,
              activeOrderId: null,
              movementHistory: appendHistory(prev.movementHistory, {
                floorId: prev.floorId,
                location: currentWp?.name || 'Destination',
                event: doneOrder
                  ? `Completed ${doneOrder.from?.name || ''} → ${doneOrder.to?.name || ''} (${doneOrder.rack} freed)`
                  : `Arrived & finished wait at ${currentWp?.name || 'Stop'}`,
                taskType: doneOrder?.taskType || 'system',
                battery: nextBattery,
              }),
              logs: appendLog(
                prev.logs,
                currentWp?.legType === 'PATIENT_DELIVERY'
                  ? `Delivered at ${currentWp.name}! Task completed.`
                  : 'Mission complete! All waypoints visited.',
                'success'
              ),
            };
          }
          const wp = prev.waypoints[nextIdx];
          const path = findPath(wp.floorId || prev.floorId, prev.position, { x: wp.x, y: wp.y }, prev.dynamicObstacles);
          const pickedUpOrder = currentWp?.legType === 'PHARMACY_PICKUP' && currentWp.orderId
            ? prev.medicineOrders.find(o => o.id === currentWp.orderId)
            : null;
          const nextOrders = pickedUpOrder
            ? updatedOrders.map(o => o.id === pickedUpOrder.id ? { ...o, status: 'LOADED' } : o)
            : updatedOrders;
          return {
            ...prev,
            medicineOrders: nextOrders,
            currentWpIndex: nextIdx,
            currentPath: path,
            pathIndex: 0,
            status: 'NAVIGATING',
            floorId: wp.floorId || prev.floorId,
            remainingWaitSec: 0,
            movementHistory: pickedUpOrder
              ? appendHistory(prev.movementHistory, {
                floorId: prev.floorId,
                location: pickedUpOrder.from?.name || 'Pickup',
                event: `Picked up (${pickedUpOrder.rack}) → Heading to ${pickedUpOrder.to?.name}`,
                taskType: pickedUpOrder.taskType || 'medicine',
                battery: prev.battery,
              })
              : prev.movementHistory,
            logs: appendLog(
              prev.logs,
              pickedUpOrder
                ? `Picked up at ${pickedUpOrder.from?.name} (${pickedUpOrder.rack}) → Heading to ${pickedUpOrder.to?.name}`
                : `Timer ended → Proceeding to #${nextIdx + 1}: ${wp.name}`,
              'info'
            ),
          };
        }
        return { ...prev, remainingWaitSec: prev.remainingWaitSec - 1 };
      });
    }, 1000);

    return () => clearInterval(timerIntervalRef.current);
  }, [state.status, state.remainingWaitSec, setState]);

  const clearWaypoints = useCallback(() => {
    const s = stateRef.current;
    const floor = FLOORS_DATA[s.floorId] || FLOORS_DATA.ground;
    const home = floor.spawnPoint || { x: 560, y: 280 };
    const homePath = findPath(s.floorId, s.position, { x: home.x, y: home.y }, s.dynamicObstacles);

    setState(prev => ({
      ...prev,
      waypoints: [],
      currentWpIndex: -1,
      currentPath: homePath,
      pathIndex: 0,
      isMissionActive: true,
      status: 'NAVIGATING',
      activeOrderId: null,
      hmiModalOpen: false,
      activeHmiWaypoint: null,
      movementHistory: appendHistory(prev.movementHistory, {
        floorId: s.floorId,
        location: home.label || 'Home Station',
        event: 'Returned back to Home Station',
        taskType: 'system',
        battery: prev.battery,
      }),
      logs: appendLog(prev.logs, `Cleared waypoints! Returning HOME to ${home.label || 'Station'} (${home.x}, ${home.y})`, 'warning'),
    }));
  }, [setState]);

  const api = {
    ...state,
    changeFloor,
    toggleEStop,
    toggleSimulateStuck,
    // FROM → TO
    setFromPoint,
    setToPoint,
    swapFromTo,
    setRouteConfig,
    dispatchFromTo,
    // Tasks Queue (Medicine / Report / Sample)
    createMedicineOrder,
    startOrderNow,
    startAllTasks,
    togglePauseOrder,
    togglePauseAll,
    moveOrderUp,
    moveOrderDown,
    markOrderReady,
    markOrderLoadedAndDispatch,
    markOrderDelivered,
    deleteOrder,
    clearDeliveredOrders,
    clearMovementHistory,
    // Time-based scheduler
    addSchedule,
    toggleSchedule,
    deleteSchedule,
    runScheduleNow,
    // Legacy waypoints
    addWaypoint,
    removeWaypoint,
    clearWaypoints,
    updateWaypoint,
    moveWaypointUp,
    moveWaypointDown,
    startMission,
    triggerHmiStart,
    setCompartmentLocked: (v) => setState(prev => ({ ...prev, compartmentLocked: v })),
    setSanitationMode: (m) => setState(prev => ({ ...prev, sanitationMode: m, logs: appendLog(prev.logs, `Sanitation mode: ${m}`, 'info') })),
    addLog,
  };

  return <RobotContext.Provider value={api}>{children}</RobotContext.Provider>;
}

export function useRobot() {
  const ctx = useContext(RobotContext);
  if (!ctx) throw new Error('useRobot must be used inside <RobotProvider>');
  return ctx;
}
