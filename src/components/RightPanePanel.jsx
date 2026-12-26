import React, { useState } from 'react';
import {
  Send,
  Pill,
  FileText,
  FlaskConical,
  ClipboardList,
  Clock,
  Timer,
  Radar,
  Home,
  Crosshair,
  ArrowUpDown,
  Plus,
  Trash2,
  CheckCircle2,
  PackageCheck,
  Play,
  Pause,
  Lock,
  Unlock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Wrench,
} from 'lucide-react';
import { useRobot } from '../context/RobotContext';
import { FLOORS_DATA } from '../data/mapsData';
import {
  ORDER_STATUS_META,
  AVAILABLE_RACKS,
  TASK_TYPES,
  getTaskMeta,
  getFloorLocations,
  getPharmacyPoint,
} from '../utils/floorHelpers';
import MedicineOrderModal from './MedicineOrderModal';
import ScheduleDeliveryModal from './ScheduleDeliveryModal';
import VisualSensorPane from './VisualSensorPane';

const TYPE_ICONS = {
  medicine: Pill,
  report: FileText,
  sample: FlaskConical,
};

export default function RightPanePanel({
  variant = 'admin', // 'admin' | 'hmi'
  pickMode,
  setPickMode,
}) {
  const {
    floorId,
    position,
    heading,
    speed,
    status,
    isEStop,
    isStuck,
    isAllPaused,
    toggleEStop,
    toggleSimulateStuck,
    fromPoint,
    toPoint,
    setFromPoint,
    setToPoint,
    swapFromTo,
    routeWaitSec,
    routeMode,
    setRouteConfig,
    dispatchFromTo,
    remainingWaitSec,
    waypoints,
    currentWpIndex,
    currentPath,
    pathIndex,
    dynamicObstacles,
    clearWaypoints,
    compartmentLocked,
    setCompartmentLocked,
    sanitationMode,
    setSanitationMode,
    medicineOrders,
    activeOrderId,
    createMedicineOrder,
    startOrderNow,
    startAllTasks,
    togglePauseOrder,
    togglePauseAll,
    moveOrderUp,
    moveOrderDown,
    markOrderDelivered,
    deleteOrder,
    clearDeliveredOrders,
    scheduledDeliveries,
    addSchedule,
    toggleSchedule,
    deleteSchedule,
    runScheduleNow,
    logs,
  } = useRobot();

  const [activeTab, setActiveTab] = useState('send'); // 'send' | 'tasks' | 'schedule' | 'visual'
  const [taskType, setTaskType] = useState('medicine'); // 'medicine' | 'report' | 'sample'
  const [quickItem, setQuickItem] = useState('');
  const [taskFilter, setTaskFilter] = useState('all'); // 'all' | 'medicine' | 'report' | 'sample'
  const [showMedModal, setShowMedModal] = useState(false);
  const [showSchedModal, setShowSchedModal] = useState(false);
  const [showTech, setShowTech] = useState(false);
  const [draftsByType, setDraftsByType] = useState({}); // { medicine: {from,to}, report: {from,to}, sample: {from,to} }

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.bitmap;
  const { rooms, beds } = getFloorLocations(floor);
  const allLocs = [...rooms, ...beds];
  const pharm = getPharmacyPoint(floor);
  const currentMeta = getTaskMeta(taskType);

  const pendingOrdersCount = medicineOrders.filter(
    o => o.status === 'SENT_TO_PHARMACY' || o.status === 'READY'
  ).length;
  const activeSchedulesCount = scheduledDeliveries.filter(s => s.enabled).length;
  const hasDelivered = medicineOrders.some(o => o.status === 'DELIVERED');
  const activeWp = waypoints[currentWpIndex] || null;
  const isWaitingTimer = status === 'WAITING_TIMER' && remainingWaitSec > 0;
  const isNavigating = status === 'NAVIGATING' && currentPath?.length > 1;
  const navPct = isNavigating
    ? Math.min(100, Math.round(((pathIndex || 0) / Math.max(1, currentPath.length - 1)) * 100))
    : 0;
  const etaSec = isNavigating
    ? Math.max(1, Math.round((currentPath.length - 1 - (pathIndex || 0)) * 0.2))
    : 0;

  const isHmi = variant === 'hmi';

  const freeRack = AVAILABLE_RACKS.find(
    r => !medicineOrders.some(o => o.rack === r.id && o.status !== 'DELIVERED')
  ) || AVAILABLE_RACKS[0];

  const isBusyNow = Boolean(
    activeOrderId ||
    status === 'NAVIGATING' ||
    status === 'WAITING_TIMER' ||
    status === 'WAITING_HMI_START'
  );

  const getDefaultDraft = (type) => {
    if (type === 'medicine') {
      return { from: { x: pharm.x, y: pharm.y, name: pharm.name, floorId }, to: beds[0] ? { ...beds[0], floorId } : (rooms[1] ? { ...rooms[1], floorId } : null) };
    }
    if (type === 'report') {
      const r1 = rooms.find(r => r.name.toLowerCase().includes('doctor')) || rooms[0] || pharm;
      const r2 = rooms.find(r => r.name.toLowerCase().includes('lab') || r.name.toLowerCase().includes('store') || r.name.toLowerCase().includes('inject')) || beds[0] || rooms[1] || r1;
      return { from: { x: r1.x, y: r1.y, name: r1.name, floorId }, to: r2 ? { x: r2.x, y: r2.y, name: r2.name, floorId } : null };
    }
    // sample
    const s1 = beds[0] || rooms[0] || pharm;
    const s2 = rooms.find(r => r.name.toLowerCase().includes('lab') || r.name.toLowerCase().includes('inject') || r.name.toLowerCase().includes('store')) || rooms[0] || pharm;
    return { from: { x: s1.x, y: s1.y, name: s1.name, floorId }, to: { x: s2.x, y: s2.y, name: s2.name, floorId } };
  };

  const handleSelectTaskType = (nextType) => {
    // Save current type's FROM/TO before switching!
    setDraftsByType(prev => ({
      ...prev,
      [taskType]: { from: fromPoint, to: toPoint },
    }));
    setTaskType(nextType);
    const saved = draftsByType[nextType];
    const validSaved = saved && (!saved.from || saved.from.floorId === floorId) && (!saved.to || saved.to.floorId === floorId);
    const targetDraft = validSaved ? saved : getDefaultDraft(nextType);
    if (targetDraft.from) setFromPoint(targetDraft.from);
    if (targetDraft.to) setToPoint(targetDraft.to);
  };

  const handleQuickSend = () => {
    if (!toPoint) return;
    const items = quickItem.trim()
      ? [{ name: quickItem.trim(), qty: 1 }]
      : [{ name: currentMeta.label, qty: 1 }];
    const created = createMedicineOrder({
      taskType,
      floorId,
      from: fromPoint || (taskType === 'medicine' ? pharm : rooms[0] || pharm),
      to: toPoint,
      rack: freeRack.id,
      priority: 'Routine',
      medicines: items,
      notes: '',
      waitSec: routeWaitSec,
      mode: routeMode,
      source: 'DOCTOR',
    });
    if (created) {
      setQuickItem('');
      setActiveTab('tasks');
    }
  };

  const renderLocationOptions = (selected) => (
    <>
      {!selected && <option value="">Choose location…</option>}
      {selected && !allLocs.some(d => d.name === selected.name && Math.round(d.x) === Math.round(selected.x)) && (
        <option value={`${selected.name}|${selected.x}|${selected.y}`}>{selected.name}</option>
      )}
      {rooms.length > 0 && (
        <optgroup label="Rooms & Labs">
          {rooms.map(r => (
            <option key={`r-${r.name}-${r.x}`} value={`${r.name}|${r.x}|${r.y}`}>{r.name}</option>
          ))}
        </optgroup>
      )}
      {beds.length > 0 && (
        <optgroup label="Patient Beds">
          {beds.map(b => (
            <option key={`b-${b.name}-${b.x}`} value={`${b.name}|${b.x}|${b.y}`}>{b.name}</option>
          ))}
        </optgroup>
      )}
    </>
  );

  const filteredOrders = taskFilter === 'all'
    ? medicineOrders
    : medicineOrders.filter(o => (o.taskType || 'medicine') === taskFilter);

  return (
    <aside
      style={{
        width: isHmi ? '380px' : '360px',
        background: '#002b49',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        padding: '14px',
        gap: '12px',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {/* ── CLEAN 4-TAB BAR ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '3px',
          background: '#001e34',
          padding: '4px',
          borderRadius: '10px',
          border: '1px solid #00426b',
          flexShrink: 0,
        }}
      >
        {[
          { id: 'send', label: 'Send', icon: Send, badge: 0 },
          { id: 'tasks', label: 'Tasks', icon: ClipboardList, badge: pendingOrdersCount, badgeColor: '#f59e0b' },
          { id: 'schedule', label: 'Schedule', icon: Clock, badge: activeSchedulesCount, badgeColor: '#38bdf8' },
          { id: 'visual', label: 'Visual', icon: Radar, badge: 0 },
        ].map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                padding: '8px 4px',
                borderRadius: '7px',
                background: active ? '#00c885' : 'transparent',
                color: active ? '#002b49' : '#cbd5e1',
                fontSize: '11px',
                fontWeight: '800',
              }}
            >
              <Icon size={12.5} />
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span
                  style={{
                    minWidth: '16px',
                    height: '16px',
                    padding: '0 4px',
                    borderRadius: '10px',
                    background: active ? '#002b49' : t.badgeColor,
                    color: active ? '#00c885' : '#001e34',
                    fontSize: '9.5px',
                    fontWeight: '900',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── MAIN TAB CONTENT ── */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '11px', paddingRight: '2px', minHeight: 0 }}>
        {/* ═══════════════ TAB 1: SEND (SIMPLE FOR EVERYONE) ═══════════════ */}
        {activeTab === 'send' && (
          <>
            {/* Plain-English Live Status Banner */}
            {isNavigating && (
              <div
                style={{
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid #38bdf8',
                  borderRadius: '10px',
                  padding: '9px 11px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: '800', color: '#38bdf8' }}>
                    Going to {activeWp?.name?.replace('Pickup: ', '') || 'target'}
                  </span>
                  <span style={{ fontWeight: '800', color: '#fff', fontSize: '11px' }}>
                    ~{etaSec}s away
                  </span>
                </div>
                <div style={{ width: '100%', height: '5px', borderRadius: '4px', background: '#001e34', overflow: 'hidden' }}>
                  <div style={{ width: `${navPct}%`, height: '100%', background: '#38bdf8', transition: 'width 0.15s linear' }} />
                </div>
              </div>
            )}

            {isWaitingTimer && (
              <div
                style={{
                  background: 'rgba(0, 200, 133, 0.14)',
                  border: '1px solid #00c885',
                  borderRadius: '10px',
                  padding: '9px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Timer size={16} color="#00c885" />
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#00c885' }}>WAITING AT STOP</div>
                    <div style={{ fontSize: '11.5px', color: '#e2e8f0' }}>{activeWp?.name}</div>
                  </div>
                </div>
                <div style={{ fontSize: '20px', fontWeight: '900', color: '#00c885', fontFamily: "'JetBrains Mono', monospace" }}>
                  {remainingWaitSec}s
                </div>
              </div>
            )}

            {/* Main Simple Send Card */}
            <div style={{
              background: '#001e34',
              borderRadius: '12px',
              border: '1px solid #00426b',
              padding: '13px',
              display: 'flex',
              flexDirection: 'column',
              gap: '11px',
              flexShrink: 0,
            }}>
              {/* Step 1: What are you sending? */}
              <div>
                <div style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.08em', marginBottom: '6px' }}>
                  1. WHAT ARE YOU SENDING?
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {Object.values(TASK_TYPES).map(t => {
                    const Icon = TYPE_ICONS[t.id];
                    const active = taskType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTaskType(t.id)}
                        style={{
                          padding: '9px 4px',
                          borderRadius: '8px',
                          background: active ? t.bg : '#002845',
                          color: active ? t.color : '#cbd5e1',
                          border: `1.5px solid ${active ? t.color : '#003a5c'}`,
                          fontSize: '11.5px',
                          fontWeight: '800',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Icon size={16} />
                        <span>{t.short === 'Med' ? 'Medicine' : t.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: From & To (clean dropdowns OR tap map!) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.08em' }}>
                    2. PICKUP &amp; DROP-OFF
                  </span>
                  <button
                    type="button"
                    onClick={swapFromTo}
                    title="Swap Pickup and Drop-off"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: 'transparent',
                      color: '#38bdf8',
                      fontSize: '10.5px',
                      fontWeight: '700',
                    }}
                  >
                    <ArrowUpDown size={11} /> Swap
                  </button>
                </div>

                {/* FROM (explicit label!) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span style={{ fontSize: '9.5px', fontWeight: '800', color: '#00c885', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#00c885' }} />
                    FROM (PICKUP)
                  </span>
                  <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    <select
                      value={fromPoint ? `${fromPoint.name}|${fromPoint.x}|${fromPoint.y}` : ''}
                      onChange={e => {
                        if (!e.target.value) return;
                        const [name, x, y] = e.target.value.split('|');
                        setFromPoint({ name, x: Number(x), y: Number(y), floorId });
                      }}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: '#002845',
                        border: `1.5px solid ${pickMode === 'from' ? '#00c885' : '#00426b'}`,
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: '700',
                      }}
                    >
                      {renderLocationOptions(fromPoint)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPickMode(pickMode === 'from' ? null : 'from')}
                      title="Tap map to set FROM"
                      style={{
                        width: '34px',
                        height: '36px',
                        borderRadius: '8px',
                        background: pickMode === 'from' ? '#00c885' : '#002845',
                        color: pickMode === 'from' ? '#002b49' : '#00c885',
                        border: '1px solid #00c885',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Crosshair size={15} />
                    </button>
                  </div>
                </div>

                {/* TO (explicit label!) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span style={{ fontSize: '9.5px', fontWeight: '800', color: '#38bdf8', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '2px', background: '#38bdf8' }} />
                    TO (DROP-OFF)
                  </span>
                  <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                    <select
                      value={toPoint ? `${toPoint.name}|${toPoint.x}|${toPoint.y}` : ''}
                      onChange={e => {
                        if (!e.target.value) return;
                        const [name, x, y] = e.target.value.split('|');
                        setToPoint({ name, x: Number(x), y: Number(y), floorId });
                      }}
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: '#002845',
                        border: `1.5px solid ${pickMode === 'to' ? '#38bdf8' : '#00426b'}`,
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: '700',
                      }}
                    >
                      {renderLocationOptions(toPoint)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPickMode(pickMode === 'to' ? null : 'to')}
                      title="Tap map to set TO"
                      style={{
                        width: '34px',
                        height: '36px',
                        borderRadius: '8px',
                        background: pickMode === 'to' ? '#38bdf8' : '#002845',
                        color: pickMode === 'to' ? '#002b49' : '#38bdf8',
                        border: '1px solid #38bdf8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Crosshair size={15} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 3: Item Name + Optional Multi-Item Dialog */}
              <div>
                <div style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.08em', marginBottom: '5px' }}>
                  3. ITEM &amp; WAIT TIME
                </div>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <input
                    type="text"
                    list="hamr-quick-items"
                    value={quickItem}
                    onChange={e => setQuickItem(e.target.value)}
                    placeholder={currentMeta.placeholder}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: '7px',
                      background: '#002845',
                      border: '1px solid #003a5c',
                      color: '#ffffff',
                      fontSize: '12px',
                    }}
                  />
                  <datalist id="hamr-quick-items">
                    {currentMeta.defaultSuggestions.map(item => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    onClick={() => setShowMedModal(true)}
                    title="Add multiple items, pick Rack, Urgent priority & notes"
                    style={{
                      padding: '0 10px',
                      borderRadius: '7px',
                      background: '#002845',
                      color: currentMeta.color,
                      border: `1px solid ${currentMeta.border}`,
                      fontSize: '11px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      flexShrink: 0,
                    }}
                  >
                    <Plus size={13} /> List
                  </button>
                </div>

                {/* Compact Wait row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '7px', fontSize: '11px', color: '#cbd5e1' }}>
                  <span>Uses <strong style={{ color: currentMeta.color }}>{freeRack.id}</strong> (next free)</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <button
                      type="button"
                      onClick={() => setRouteConfig({ mode: routeMode === 'Timer' ? 'Start' : 'Timer' })}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '5px',
                        fontSize: '10px',
                        fontWeight: '700',
                        background: routeMode === 'Start' ? 'rgba(139,92,246,0.2)' : '#002845',
                        color: routeMode === 'Start' ? '#c084fc' : '#94a3b8',
                        border: `1px solid ${routeMode === 'Start' ? '#8b5cf6' : '#003a5c'}`,
                      }}
                    >
                      {routeMode === 'Start' ? 'Wait for Tap' : 'Auto Timer'}
                    </button>
                    {routeMode === 'Timer' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <input
                          type="number"
                          min="0"
                          value={routeWaitSec}
                          onChange={e => setRouteConfig({ waitSec: e.target.value })}
                          style={{
                            width: '38px',
                            padding: '2px 4px',
                            borderRadius: '4px',
                            background: '#002845',
                            border: '1px solid #003a5c',
                            color: '#00c885',
                            fontSize: '11px',
                            fontWeight: '800',
                            textAlign: 'center',
                          }}
                        />
                        <span style={{ color: '#94a3b8', fontSize: '10px' }}>s</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Primary Button — Full FROM → TO name, never truncated! */}
              <button
                type="button"
                onClick={handleQuickSend}
                disabled={!toPoint}
                style={{
                  width: '100%',
                  padding: '11px 12px',
                  borderRadius: '9px',
                  background: currentMeta.color,
                  color: '#002b49',
                  fontSize: '12.5px',
                  fontWeight: '900',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                }}
              >
                <Plus size={16} />
                Add {currentMeta.short}: {fromPoint?.name || 'Pickup'} → {toPoint?.name || 'Drop-off'}
              </button>

              <button
                type="button"
                onClick={clearWaypoints}
                style={{
                  width: '100%',
                  padding: '7px',
                  borderRadius: '7px',
                  background: '#002845',
                  color: '#cbd5e1',
                  border: '1px solid #003a5c',
                  fontSize: '11px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Home size={13} color="#00c885" /> Send Back to Home Station
              </button>
            </div>

            {/* HMI Quick Hardware Row */}
            {isHmi && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setCompartmentLocked(!compartmentLocked)}
                  style={{
                    padding: '9px',
                    borderRadius: '8px',
                    background: compartmentLocked ? '#003859' : '#f59e0b',
                    color: compartmentLocked ? '#fff' : '#002b49',
                    fontWeight: '800',
                    fontSize: '12px',
                    border: '1px solid #004e7c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  {compartmentLocked ? <Lock size={14} /> : <Unlock size={14} />}
                  {compartmentLocked ? 'Rack Locked' : 'Unlocked'}
                </button>
                <button
                  type="button"
                  onClick={() => setSanitationMode(sanitationMode === 'OFF' ? 'MIST' : 'OFF')}
                  style={{
                    padding: '9px',
                    borderRadius: '8px',
                    background: sanitationMode !== 'OFF' ? '#8b5cf6' : '#001e34',
                    color: '#fff',
                    fontWeight: '800',
                    fontSize: '12px',
                    border: `1px solid ${sanitationMode !== 'OFF' ? '#c084fc' : '#00426b'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Sparkles size={14} />
                  {sanitationMode !== 'OFF' ? 'Sanitation ON' : 'Sanitation'}
                </button>
              </div>
            )}

            {/* Collapsible Tech Details (Hidden by default for layman simplicity!) */}
            {!isHmi && (
              <div style={{ background: '#001e34', borderRadius: '10px', border: '1px solid #00426b', overflow: 'hidden', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setShowTech(prev => !prev)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    background: 'transparent',
                    color: '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    fontWeight: '700',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Wrench size={13} /> Tech Details &amp; Logs
                  </span>
                  {showTech ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {showTech && (
                  <div style={{ padding: '0 10px 10px 10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '10.5px' }}>
                      <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                        <div style={{ color: '#94a3b8', fontSize: '9px' }}>POSITION (41×38cm)</div>
                        <div style={{ fontWeight: '700', color: '#00c885', fontFamily: "'JetBrains Mono', monospace" }}>
                          X:{Math.round(position.x)} Y:{Math.round(position.y)}
                        </div>
                      </div>
                      <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                        <div style={{ color: '#94a3b8', fontSize: '9px' }}>SPEED / HDG</div>
                        <div style={{ fontWeight: '700' }}>{speed.toFixed(2)} m/s ({heading}°)</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleSimulateStuck}
                      style={{
                        width: '100%',
                        padding: '6px',
                        borderRadius: '6px',
                        background: isStuck ? '#00c885' : 'rgba(239,68,68,0.2)',
                        border: `1px solid ${isStuck ? '#00c885' : '#ef4444'}`,
                        color: isStuck ? '#002b49' : '#fca5a5',
                        fontSize: '10.5px',
                        fontWeight: '700',
                      }}
                    >
                      {isStuck ? 'Clear Simulated Obstacle' : 'Simulate Stuck Obstacle'}
                    </button>
                    <div style={{
                      background: '#02121f',
                      borderRadius: '6px',
                      padding: '7px',
                      maxHeight: '105px',
                      overflowY: 'auto',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '9.5px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                    }}>
                      {(logs || []).slice(0, 12).map((l, idx) => (
                        <div key={l?.id ? `${l.id}-${idx}` : idx} style={{ color: l?.type === 'danger' ? '#ef4444' : l?.type === 'warning' ? '#f59e0b' : l?.type === 'success' ? '#00c885' : '#cbd5e1' }}>
                          [{l?.ts || '00:00:00'}] {l?.text || ''}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ═══════════════ TAB 2: TASKS (SIMPLE GO + START ALL!) ═══════════════ */}
        {activeTab === 'tasks' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.07em' }}>
                TASKS ({medicineOrders.filter(o => o.status !== 'DELIVERED').length})
              </span>
              <div style={{ display: 'flex', gap: '5px' }}>
                {hasDelivered && (
                  <button
                    type="button"
                    onClick={clearDeliveredOrders}
                    style={{
                      padding: '4px 7px',
                      borderRadius: '5px',
                      background: '#001e34',
                      border: '1px solid #00426b',
                      color: '#94a3b8',
                      fontSize: '10px',
                      fontWeight: '700',
                    }}
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowMedModal(true)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: '#002845',
                    border: '1px solid #00426b',
                    color: '#e2e8f0',
                    fontSize: '11px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  <Plus size={13} /> New
                </button>
              </div>
            </div>

            {/* Overall START ALL & PAUSE ALL Controls */}
            {medicineOrders.some(o => o.status !== 'DELIVERED') && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={startAllTasks}
                  style={{
                    padding: '9px 10px',
                    borderRadius: '8px',
                    background: '#00c885',
                    color: '#002b49',
                    fontSize: '12px',
                    fontWeight: '900',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 12px rgba(0,200,133,0.22)',
                  }}
                >
                  <Play size={13} fill="#002b49" />
                  {status === 'PAUSED' || isAllPaused ? 'RESUME ALL' : 'START ALL'}
                </button>
                <button
                  type="button"
                  onClick={togglePauseAll}
                  style={{
                    padding: '9px 10px',
                    borderRadius: '8px',
                    background: status === 'PAUSED' || isAllPaused ? '#f59e0b' : 'rgba(245, 158, 11, 0.16)',
                    color: status === 'PAUSED' || isAllPaused ? '#002b49' : '#fbbf24',
                    border: '1.5px solid #f59e0b',
                    fontSize: '12px',
                    fontWeight: '900',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Pause size={13} />
                  {status === 'PAUSED' || isAllPaused ? 'PAUSED' : 'PAUSE ALL'}
                </button>
              </div>
            )}

            {/* Dynamic Rack Status (1 • 2 • 3 Bottom) */}
            <div style={{ background: '#001e34', borderRadius: '10px', border: '1px solid #00426b', padding: '9px', flexShrink: 0 }}>
              <div style={{ fontSize: '9.5px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.08em', marginBottom: '5px' }}>
                ROBOT RACKS (1 • 2 • 3)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {AVAILABLE_RACKS.map(r => {
                  const activeOrd = medicineOrders.find(o => o.rack === r.id && o.status !== 'DELIVERED');
                  const statusLabel = !activeOrd
                    ? 'FREE'
                    : activeOrd.status === 'LOADED'
                      ? `ON WAY → ${activeOrd.to?.name}`
                      : activeOrd.status === 'READY'
                        ? `READY @ ${activeOrd.from?.name}`
                        : `WAIT @ ${activeOrd.from?.name}`;
                  const accent = !activeOrd
                    ? '#00c885'
                    : activeOrd.status === 'LOADED'
                      ? '#818cf8'
                      : activeOrd.status === 'READY'
                        ? '#38bdf8'
                        : '#f59e0b';
                  return (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '5px 8px',
                        borderRadius: '6px',
                        background: !activeOrd ? 'rgba(0,200,133,0.08)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${!activeOrd ? 'rgba(0,200,133,0.35)' : accent}`,
                        fontSize: '11px',
                      }}
                    >
                      <span style={{ fontWeight: '800', color: '#fff' }}>
                        {r.id} <span style={{ fontSize: '9.5px', color: '#94a3b8', fontWeight: '600' }}>({r.pos})</span>
                      </span>
                      <span style={{ fontSize: '9.5px', fontWeight: '800', color: accent, maxWidth: '175px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Type Filter Pills */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', flexShrink: 0 }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'medicine', label: 'Meds' },
                { id: 'report', label: 'Reports' },
                { id: 'sample', label: 'Samples' },
              ].map(f => {
                const active = taskFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTaskFilter(f.id)}
                    style={{
                      padding: '4px 6px',
                      borderRadius: '6px',
                      fontSize: '10.5px',
                      fontWeight: '700',
                      background: active ? '#00426b' : '#001e34',
                      color: active ? '#fff' : '#94a3b8',
                      border: `1px solid ${active ? '#38bdf8' : '#003a5c'}`,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {filteredOrders.length === 0 ? (
              <div style={{
                background: '#001e34',
                borderRadius: '10px',
                border: '1px dashed #00426b',
                padding: '22px 14px',
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: '12px',
                lineHeight: 1.5,
              }}>
                <ClipboardList size={22} color="#00426b" style={{ marginBottom: '6px' }} />
                <div style={{ fontWeight: '700', color: '#cbd5e1', marginBottom: '4px' }}>No delivery tasks here</div>
                Send medicines, lab reports, or samples from the <strong>Send</strong> tab — they show up here live!
              </div>
            ) : (
              filteredOrders.map((order, idx) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.SENT_TO_PHARMACY;
                const isScheduled = order.source === 'SCHEDULE';
                const tMeta = getTaskMeta(order.taskType);
                const TypeIcon = TYPE_ICONS[tMeta.id] || Pill;
                const accentColor = isScheduled ? '#f59e0b' : tMeta.color;
                const isUrgent = order.priority === 'Urgent';
                const isDelivered = order.status === 'DELIVERED';
                const isActiveTask = order.id === activeOrderId && !isDelivered;
                const isTaskPaused = Boolean(order.isPaused) || (isActiveTask && status === 'PAUSED');
                const globalIdx = medicineOrders.findIndex(o => o.id === order.id);
                return (
                  <div
                    key={order.id}
                    style={{
                      background: isDelivered
                        ? 'rgba(51, 65, 85, 0.5)'
                        : isScheduled
                          ? 'rgba(245, 158, 11, 0.10)'
                          : (meta.cardBg || '#001e34'),
                      borderRadius: '10px',
                      border: `1.5px solid ${isDelivered ? '#64748b' : (isActiveTask ? accentColor : (isUrgent ? '#ef4444' : (isScheduled ? 'rgba(245,158,11,0.55)' : (meta.cardBorder || '#00426b'))))}`,
                      borderLeft: `4px solid ${isDelivered ? '#94a3b8' : (isUrgent ? '#ef4444' : accentColor)}`,
                      padding: '11px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      flexShrink: 0,
                      opacity: isDelivered ? 0.65 : (isTaskPaused && !isActiveTask ? 0.72 : 1),
                      transition: 'all 0.25s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', marginBottom: '2px' }}>
                          <span style={{
                            fontSize: '9px',
                            fontWeight: '900',
                            padding: '1px 5px',
                            borderRadius: '4px',
                            background: isDelivered ? '#475569' : (isTaskPaused ? '#f59e0b' : (isActiveTask ? accentColor : '#002b49')),
                            color: isDelivered ? '#e2e8f0' : (isTaskPaused || isActiveTask ? '#002b49' : '#94a3b8'),
                          }}>
                            {isDelivered ? 'DONE' : (isTaskPaused ? 'PAUSED' : (isActiveTask ? 'ACTIVE' : `#${idx + 1}`))}
                          </span>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            fontSize: '9.5px',
                            fontWeight: '800',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: isDelivered ? 'rgba(148,163,184,0.18)' : (isScheduled ? 'rgba(245,158,11,0.2)' : tMeta.bg),
                            color: isDelivered ? '#cbd5e1' : accentColor,
                            border: `1px solid ${isDelivered ? '#64748b' : (isScheduled ? 'rgba(245,158,11,0.5)' : tMeta.border)}`,
                          }}>
                            {isScheduled ? <Clock size={10} /> : <TypeIcon size={10} />}
                            {isScheduled ? `Sched ${order.scheduleTime}` : tMeta.short}
                          </span>
                          <span style={{ fontSize: '9.5px', fontWeight: '800', padding: '1px 6px', borderRadius: '4px', background: '#002b49', border: '1px solid #00426b', color: isDelivered ? '#94a3b8' : '#00c885' }}>
                            {order.rack}
                          </span>
                          {isUrgent && !isDelivered && (
                            <span style={{ fontSize: '9px', fontWeight: '800', padding: '1px 5px', borderRadius: '4px', background: '#ef4444', color: '#fff' }}>
                              URGENT
                            </span>
                          )}
                        </div>
                        <div style={{
                          marginTop: '4px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                          fontSize: '11.5px',
                          color: isDelivered ? '#cbd5e1' : '#fff',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '9px', fontWeight: '800', color: '#00c885', width: '34px' }}>FROM</span>
                            <strong style={{ fontWeight: '800' }}>{order.from?.name || 'Pickup'}</strong>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '9px', fontWeight: '800', color: '#38bdf8', width: '34px' }}>TO</span>
                            <strong style={{ fontWeight: '800' }}>{order.to?.name}</strong>
                          </div>
                        </div>
                        <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '3px' }}>
                          {isScheduled ? `Scheduled Task (${tMeta.short})` : 'Manual Request'} • {order.createdAt}
                        </div>
                      </div>

                      {/* Reorder & Delete Controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                        {!isDelivered && (
                          <>
                            <button
                              type="button"
                              onClick={() => moveOrderUp(order.id)}
                              disabled={globalIdx <= 0}
                              title="Move Up"
                              style={{ background: '#002845', color: '#cbd5e1', border: '1px solid #00426b', borderRadius: '4px', width: '21px', height: '21px', fontSize: '10.5px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveOrderDown(order.id)}
                              disabled={globalIdx < 0 || globalIdx >= medicineOrders.length - 1}
                              title="Move Down"
                              style={{ background: '#002845', color: '#cbd5e1', border: '1px solid #00426b', borderRadius: '4px', width: '21px', height: '21px', fontSize: '10.5px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              ↓
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => deleteOrder(order.id)} title="Delete task" style={{ background: 'transparent', color: '#64748b', padding: '2px' }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {order.medicines.map((m, i) => (
                        <span key={`${m.name}-${i}`} style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '5px', background: isDelivered ? '#334155' : '#002845', color: isDelivered ? '#cbd5e1' : '#e2e8f0', border: `1px solid ${isDelivered ? '#475569' : '#003a5c'}` }}>
                          {m.name} <strong style={{ color: isDelivered ? '#94a3b8' : accentColor }}>×{m.qty}</strong>
                        </span>
                      ))}
                    </div>

                    {order.notes && (
                      <div style={{ fontSize: '10.5px', color: '#94a3b8', fontStyle: 'italic' }}>Note: {order.notes}</div>
                    )}

                    {/* Actions: GO + PAUSE (queued) or PAUSE/RESUME + DONE (active) */}
                    {!isDelivered && !isActiveTask && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => startOrderNow(order.id)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '7px',
                            background: accentColor,
                            color: '#002b49',
                            fontSize: '11.5px',
                            fontWeight: '900',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                          }}
                        >
                          <Play size={12} fill="#002b49" /> GO ({order.from?.name || 'Pickup'} → {order.to?.name})
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePauseOrder(order.id)}
                          title={isTaskPaused ? 'Resume task' : 'Pause / skip task'}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '7px',
                            background: isTaskPaused ? '#f59e0b' : 'rgba(245, 158, 11, 0.16)',
                            color: isTaskPaused ? '#002b49' : '#fbbf24',
                            border: '1px solid #f59e0b',
                            fontSize: '11px',
                            fontWeight: '800',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isTaskPaused ? <Play size={12} /> : <Pause size={12} />}
                          {isTaskPaused ? 'Resume' : 'Pause'}
                        </button>
                      </div>
                    )}

                    {isActiveTask && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span style={{ fontSize: '11px', color: isTaskPaused ? '#fbbf24' : accentColor, fontWeight: '800' }}>
                          {isTaskPaused
                            ? 'Paused mid-task'
                            : (order.status === 'LOADED'
                              ? `Going to ${order.to?.name}…`
                              : `Going to ${order.from?.name || 'Pickup'}…`)}
                        </span>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button
                            type="button"
                            onClick={() => togglePauseOrder(order.id)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              background: isTaskPaused ? '#00c885' : 'rgba(245, 158, 11, 0.18)',
                              border: `1px solid ${isTaskPaused ? '#00c885' : '#f59e0b'}`,
                              color: isTaskPaused ? '#002b49' : '#fbbf24',
                              fontSize: '10.5px',
                              fontWeight: '800',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            {isTaskPaused ? <Play size={11} /> : <Pause size={11} />}
                            {isTaskPaused ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={() => markOrderDelivered(order.id)}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              background: 'rgba(0,200,133,0.18)',
                              border: '1px solid #00c885',
                              color: '#00c885',
                              fontSize: '10.5px',
                              fontWeight: '800',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <CheckCircle2 size={12} /> Done
                          </button>
                        </div>
                      </div>
                    )}

                    {isDelivered && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 9px', borderRadius: '6px', background: 'rgba(100, 116, 139, 0.3)', border: '1px solid #64748b', color: '#cbd5e1', fontSize: '11px', fontWeight: '800' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><CheckCircle2 size={13} color="#94a3b8" /> COMPLETED</span>
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>{order.rack} free • Removing…</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Upcoming Scheduled Tasks shown right inside Tasks in distinct Amber/Gold color */}
            {scheduledDeliveries.filter(sc => sc.enabled).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0, marginTop: '2px' }}>
                <div style={{ fontSize: '9.5px', fontWeight: '800', color: '#f59e0b', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Clock size={11} /> UPCOMING SCHEDULED ({scheduledDeliveries.filter(sc => sc.enabled).length})
                </div>
                {scheduledDeliveries.filter(sc => sc.enabled).map(sc => {
                  const tMeta = getTaskMeta(sc.taskType);
                  return (
                    <div
                      key={`upcoming-${sc.id}`}
                      style={{
                        background: 'rgba(245, 158, 11, 0.09)',
                        borderRadius: '10px',
                        border: '1px dashed rgba(245, 158, 11, 0.55)',
                        borderLeft: '4px solid #f59e0b',
                        padding: '9px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '2px' }}>
                            <span style={{ fontSize: '9.5px', fontWeight: '900', padding: '1px 6px', borderRadius: '4px', background: '#f59e0b', color: '#002b49' }}>
                              ⏰ {sc.time}
                            </span>
                            <span style={{ fontSize: '9.5px', fontWeight: '700', color: '#fde68a' }}>
                              {tMeta.short} • {sc.rack}
                            </span>
                          </div>
                          <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#ffffff' }}>
                            {sc.from?.name || 'Pickup'} → {sc.to?.name}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => runScheduleNow(sc.id)}
                          title="Queue & run now"
                          style={{
                            padding: '5px 9px',
                            borderRadius: '6px',
                            background: '#f59e0b',
                            color: '#002b49',
                            fontSize: '10.5px',
                            fontWeight: '900',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            flexShrink: 0,
                          }}
                        >
                          <Play size={11} fill="#002b49" /> Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ═══════════════ TAB 3: SCHEDULE (ANY TYPE, ANY FROM → TO) ═══════════════ */}
        {activeTab === 'schedule' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#38bdf8', letterSpacing: '0.07em' }}>
                AUTOMATIC TIMED RUNS
              </span>
              <button
                type="button"
                onClick={() => setShowSchedModal(true)}
                style={{ padding: '5px 10px', borderRadius: '6px', background: '#38bdf8', color: '#002b49', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <Plus size={13} /> New Time
              </button>
            </div>

            {scheduledDeliveries.length === 0 ? (
              <div style={{ background: '#001e34', borderRadius: '10px', border: '1px dashed #00426b', padding: '22px 14px', textAlign: 'center', color: '#94a3b8', fontSize: '12px', lineHeight: 1.5 }}>
                <Clock size={22} color="#00426b" style={{ marginBottom: '6px' }} />
                <div style={{ fontWeight: '700', color: '#cbd5e1', marginBottom: '4px' }}>No timed runs set</div>
                Schedule daily medicine deliveries, lab report pickups, or routine ward rounds.
              </div>
            ) : (
              scheduledDeliveries.map(sc => {
                const tMeta = getTaskMeta(sc.taskType);
                const TypeIcon = TYPE_ICONS[tMeta.id] || Pill;
                return (
                  <div
                    key={sc.id}
                    style={{
                      background: '#001e34',
                      borderRadius: '10px',
                      border: `1px solid ${sc.enabled ? '#00426b' : '#002845'}`,
                      borderLeft: `4px solid ${sc.enabled ? tMeta.color : '#334155'}`,
                      padding: '11px',
                      opacity: sc.enabled ? 1 : 0.6,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <span style={{ fontSize: '17px', fontWeight: '900', color: sc.enabled ? tMeta.color : '#64748b', fontFamily: "'JetBrains Mono', monospace" }}>
                          {sc.time}
                        </span>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '800' }}>
                            {sc.from?.name || 'Pickup'} → {sc.to?.name}
                          </div>
                          <div style={{ fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <TypeIcon size={10} color={tMeta.color} /> {tMeta.short} • {sc.rack}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSchedule(sc.id)}
                        style={{
                          padding: '3px 9px',
                          borderRadius: '12px',
                          fontSize: '10px',
                          fontWeight: '800',
                          background: sc.enabled ? 'rgba(0,200,133,0.18)' : '#002845',
                          color: sc.enabled ? '#00c885' : '#64748b',
                          border: `1px solid ${sc.enabled ? '#00c885' : '#003a5c'}`,
                        }}
                      >
                        {sc.enabled ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {sc.medicines.map((m, i) => (
                        <span key={`${m.name}-${i}`} style={{ fontSize: '11px', padding: '2px 7px', borderRadius: '5px', background: '#002845', color: '#e2e8f0' }}>
                          {m.name} <strong style={{ color: tMeta.color }}>×{m.qty}</strong>
                        </span>
                      ))}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => {
                          runScheduleNow(sc.id);
                          setActiveTab('tasks');
                        }}
                        style={{ padding: '5px 10px', borderRadius: '6px', background: '#00426b', color: '#fff', fontSize: '11px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Play size={11} /> Run Now
                      </button>
                      <button type="button" onClick={() => deleteSchedule(sc.id)} style={{ background: 'transparent', color: '#ef4444', padding: '4px', display: 'flex' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {/* ═══════════════ TAB 4: VISUAL (50% LIDAR + 50% DEPTH CAMERA) ═══════════════ */}
        {activeTab === 'visual' && (
          <VisualSensorPane
            floor={floor}
            position={position}
            heading={heading}
            dynamicObstacles={dynamicObstacles}
          />
        )}
      </div>

      {/* Pinned E-Stop on HMI */}
      {isHmi && (
        <button
          type="button"
          onClick={toggleEStop}
          style={{
            padding: '12px',
            borderRadius: '10px',
            background: isEStop ? '#00c885' : '#ef4444',
            color: isEStop ? '#002b49' : '#ffffff',
            fontWeight: '900',
            fontSize: '13px',
            flexShrink: 0,
            boxShadow: isEStop ? '0 0 14px rgba(0,200,133,0.4)' : '0 0 14px rgba(239,68,68,0.4)',
          }}
        >
          {isEStop ? '✔ RESUME BOT' : '🛑 EMERGENCY STOP'}
        </button>
      )}

      {/* Modals */}
      <MedicineOrderModal
        open={showMedModal}
        onClose={() => setShowMedModal(false)}
        floor={floor}
        initialTaskType={taskType}
        fromPoint={fromPoint}
        toPoint={toPoint}
        defaultWaitSec={routeWaitSec}
        defaultMode={routeMode}
        activeOrders={medicineOrders}
        onSubmit={(order) => {
          const created = createMedicineOrder(order);
          if (created) setActiveTab('tasks');
        }}
      />

      <ScheduleDeliveryModal
        open={showSchedModal}
        onClose={() => setShowSchedModal(false)}
        floor={floor}
        fromPoint={fromPoint}
        toPoint={toPoint}
        onSave={addSchedule}
      />
    </aside>
  );
}
