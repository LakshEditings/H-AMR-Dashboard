import React, { useState } from 'react';
import {
  MapPin,
  ArrowUpDown,
  Pill,
  Clock,
  Timer,
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  PackageCheck,
  Play,
  Lock,
  Unlock,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useRobot } from '../context/RobotContext';
import { FLOORS_DATA } from '../data/mapsData';
import { ORDER_STATUS_META, AVAILABLE_RACKS } from '../utils/floorHelpers';
import MedicineOrderModal from './MedicineOrderModal';
import ScheduleDeliveryModal from './ScheduleDeliveryModal';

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
    toggleEStop,
    toggleSimulateStuck,
    fromPoint,
    toPoint,
    swapFromTo,
    routeWaitSec,
    routeMode,
    setRouteConfig,
    dispatchFromTo,
    remainingWaitSec,
    waypoints,
    currentWpIndex,
    clearWaypoints,
    removeWaypoint,
    updateWaypoint,
    moveWaypointUp,
    moveWaypointDown,
    startMission,
    compartmentLocked,
    setCompartmentLocked,
    sanitationMode,
    setSanitationMode,
    medicineOrders,
    createMedicineOrder,
    markOrderReady,
    markOrderLoadedAndDispatch,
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

  const [activeTab, setActiveTab] = useState('route'); // 'route' | 'pharmacy' | 'schedule'
  const [showMedModal, setShowMedModal] = useState(false);
  const [showSchedModal, setShowSchedModal] = useState(false);
  const [showQueue, setShowQueue] = useState(false);

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.bitmap;
  const pendingOrdersCount = medicineOrders.filter(
    o => o.status === 'SENT_TO_PHARMACY' || o.status === 'READY'
  ).length;
  const activeSchedulesCount = scheduledDeliveries.filter(s => s.enabled).length;
  const hasDelivered = medicineOrders.some(o => o.status === 'DELIVERED');
  const activeWp = waypoints[currentWpIndex] || null;
  const isWaitingTimer = status === 'WAITING_TIMER' && remainingWaitSec > 0;

  const isHmi = variant === 'hmi';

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
      {/* ── CLEAN 3-TAB BAR ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '4px',
          background: '#001e34',
          padding: '4px',
          borderRadius: '10px',
          border: '1px solid #00426b',
          flexShrink: 0,
        }}
      >
        {[
          { id: 'route', label: 'Route', icon: MapPin, badge: 0 },
          { id: 'pharmacy', label: 'Pharmacy', icon: Pill, badge: pendingOrdersCount, badgeColor: '#f59e0b' },
          { id: 'schedule', label: 'Schedule', icon: Clock, badge: activeSchedulesCount, badgeColor: '#38bdf8' },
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
                gap: '5px',
                padding: '8px 6px',
                borderRadius: '7px',
                background: active ? '#00c885' : 'transparent',
                color: active ? '#002b49' : '#cbd5e1',
                fontSize: '12px',
                fontWeight: '800',
                position: 'relative',
              }}
            >
              <Icon size={13} />
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span
                  style={{
                    minWidth: '17px',
                    height: '17px',
                    padding: '0 4px',
                    borderRadius: '10px',
                    background: active ? '#002b49' : t.badgeColor,
                    color: active ? '#00c885' : '#001e34',
                    fontSize: '10px',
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

      {/* ── SCROLLABLE TAB CONTENT ── */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '2px' }}>
        {/* ═══════════════ TAB 1: ROUTE (FROM → TO + WAIT TIMER) ═══════════════ */}
        {activeTab === 'route' && (
          <>
            {/* Live Wait Timer Banner when robot is waiting */}
            {isWaitingTimer && (
              <div
                style={{
                  background: 'rgba(0, 200, 133, 0.14)',
                  border: '1px solid #00c885',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Timer size={16} color="#00c885" />
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.04em' }}>
                      WAIT TIMER ACTIVE
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#e2e8f0' }}>
                      At {activeWp?.name || 'Stop'}
                    </div>
                  </div>
                </div>
                <div style={{
                  fontSize: '20px',
                  fontWeight: '900',
                  color: '#00c885',
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  {remainingWaitSec}s
                </div>
              </div>
            )}

            {/* FROM → TO CARD */}
            <div style={{ background: '#001e34', borderRadius: '11px', padding: '13px', border: '1px solid #00426b', display: 'flex', flexDirection: 'column', gap: '10px', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10.5px', fontWeight: '800', color: '#00c885', letterSpacing: '0.09em' }}>
                  ROUTE PLANNER
                </span>
                <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                  Click field, then tap map
                </span>
              </div>

              {/* FROM Box */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setPickMode(pickMode === 'from' ? null : 'from')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 11px',
                    borderRadius: '8px',
                    background: pickMode === 'from' ? 'rgba(0, 200, 133, 0.14)' : '#002845',
                    border: `1.5px solid ${pickMode === 'from' ? '#00c885' : '#003a5c'}`,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <span style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#00c885',
                      flexShrink: 0,
                      boxShadow: '0 0 8px rgba(0,200,133,0.6)',
                    }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '9.5px', fontWeight: '800', color: '#00c885', letterSpacing: '0.08em' }}>
                        FROM {pickMode === 'from' ? '• TAP MAP' : ''}
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {fromPoint ? fromPoint.name : 'Select start point'}
                      </div>
                    </div>
                  </div>
                  {fromPoint && (
                    <span style={{ fontSize: '10px', color: '#94a3b8', fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }}>
                      {Math.round(fromPoint.x)},{Math.round(fromPoint.y)}
                    </span>
                  )}
                </button>

                {/* Swap Button */}
                <button
                  type="button"
                  onClick={swapFromTo}
                  title="Swap FROM and TO"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '26px',
                    height: '26px',
                    borderRadius: '50%',
                    background: '#001e34',
                    border: '1px solid #00426b',
                    color: '#cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2,
                  }}
                >
                  <ArrowUpDown size={13} />
                </button>

                {/* TO Box */}
                <button
                  type="button"
                  onClick={() => setPickMode(pickMode === 'to' ? null : 'to')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 11px',
                    borderRadius: '8px',
                    background: pickMode === 'to' ? 'rgba(56, 189, 248, 0.14)' : '#002845',
                    border: `1.5px solid ${pickMode === 'to' ? '#38bdf8' : '#003a5c'}`,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    <span style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '3px',
                      background: '#38bdf8',
                      flexShrink: 0,
                      boxShadow: '0 0 8px rgba(56,189,248,0.6)',
                    }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '9.5px', fontWeight: '800', color: '#38bdf8', letterSpacing: '0.08em' }}>
                        TO {pickMode === 'to' ? '• TAP MAP' : ''}
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {toPoint ? toPoint.name : 'Select destination'}
                      </div>
                    </div>
                  </div>
                  {toPoint && (
                    <span style={{ fontSize: '10px', color: '#94a3b8', fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }}>
                      {Math.round(toPoint.x)},{Math.round(toPoint.y)}
                    </span>
                  )}
                </button>
              </div>

              {/* Wait Timer & Handover Mode */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                background: '#002845',
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #003a5c',
              }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[
                    { id: 'Timer', label: 'Timer' },
                    { id: 'Start', label: 'Start Btn' },
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setRouteConfig({ mode: m.id })}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '5px',
                        fontSize: '11px',
                        fontWeight: '700',
                        background: routeMode === m.id ? (m.id === 'Timer' ? '#00c885' : '#8b5cf6') : '#001e34',
                        color: routeMode === m.id ? (m.id === 'Timer' ? '#002b49' : '#fff') : '#94a3b8',
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {routeMode === 'Timer' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#cbd5e1' }}>
                    <Timer size={13} color="#00c885" />
                    <span>Wait:</span>
                    <input
                      type="number"
                      min="0"
                      value={routeWaitSec}
                      onChange={e => setRouteConfig({ waitSec: e.target.value })}
                      style={{
                        width: '44px',
                        padding: '3px 4px',
                        borderRadius: '5px',
                        background: '#001e34',
                        border: '1px solid #00426b',
                        color: '#00c885',
                        fontSize: '12px',
                        fontWeight: '800',
                        textAlign: 'center',
                      }}
                    />
                    <span style={{ color: '#94a3b8' }}>s</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowMedModal(true)}
                  style={{
                    padding: '9px 10px',
                    borderRadius: '8px',
                    background: 'rgba(245, 158, 11, 0.16)',
                    color: '#fbbf24',
                    border: '1px solid rgba(245, 158, 11, 0.45)',
                    fontSize: '12px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Pill size={14} /> Add Medicines
                </button>
                <button
                  type="button"
                  onClick={dispatchFromTo}
                  disabled={!toPoint}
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
                  }}
                >
                  <Send size={14} /> Dispatch
                </button>
              </div>
            </div>

            {/* Collapsible Multi-Stop Queue (keeps UI uncluttered) */}
            <div style={{ background: '#001e34', borderRadius: '10px', border: '1px solid #00426b', overflow: 'hidden', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setShowQueue(prev => !prev)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  background: 'transparent',
                  color: '#e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  fontWeight: '800',
                  letterSpacing: '0.07em',
                }}
              >
                <span style={{ color: '#94a3b8' }}>ACTIVE STOPS ({waypoints.length})</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#00c885' }}>
                  {showQueue ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </span>
              </button>

              {showQueue && (
                <div style={{ padding: '0 10px 10px 10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                    {isHmi && (
                      <button
                        type="button"
                        onClick={startMission}
                        style={{
                          background: '#00c885',
                          color: '#002b49',
                          padding: '3px 9px',
                          borderRadius: '5px',
                          fontSize: '10.5px',
                          fontWeight: '800',
                        }}
                      >
                        Run Queue
                      </button>
                    )}
                    {waypoints.length > 0 && (
                      <button
                        type="button"
                        onClick={clearWaypoints}
                        style={{
                          marginLeft: 'auto',
                          background: 'rgba(239, 68, 68, 0.16)',
                          border: '1px solid rgba(239,68,68,0.4)',
                          color: '#fca5a5',
                          padding: '2px 8px',
                          borderRadius: '5px',
                          fontSize: '10px',
                          fontWeight: '700',
                        }}
                      >
                        Clear &amp; Return Home
                      </button>
                    )}
                  </div>
                  {waypoints.length === 0 ? (
                    <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'center', padding: '8px 0' }}>
                      No active stops queued.
                    </div>
                  ) : (
                    waypoints.map((wp, idx) => {
                      const active = idx === currentWpIndex;
                      return (
                        <div
                          key={wp.id}
                          style={{
                            background: active ? 'rgba(0,200,133,0.14)' : '#002845',
                            border: `1px solid ${active ? '#00c885' : '#003a5c'}`,
                            borderRadius: '6px',
                            padding: '6px 8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            fontSize: '11.5px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                            <span style={{
                              width: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              background: wp.color || '#00c885',
                              color: '#002b49',
                              fontSize: '10px',
                              fontWeight: '900',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}>
                              {idx + 1}
                            </span>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {wp.name}
                              </div>
                              <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                                {wp.mode === 'Start' ? 'Wait for Start' : `${wp.waitSec}s wait`}
                              </div>
                            </div>
                          </div>
                          {!isHmi ? (
                            <div style={{ display: 'flex', gap: '3px' }}>
                              <button
                                type="button"
                                onClick={() => moveWaypointUp(idx)}
                                disabled={idx === 0}
                                style={{ background: '#00426b', color: '#fff', borderRadius: '4px', width: '22px', height: '22px', fontSize: '11px' }}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moveWaypointDown(idx)}
                                disabled={idx === waypoints.length - 1}
                                style={{ background: '#00426b', color: '#fff', borderRadius: '4px', width: '22px', height: '22px', fontSize: '11px' }}
                              >
                                ↓
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              {wp.mode === 'Timer' && (
                                <input
                                  type="number"
                                  min="0"
                                  value={wp.waitSec}
                                  onChange={e => updateWaypoint(wp.id, { waitSec: Number(e.target.value) || 0 })}
                                  style={{ width: '34px', padding: '2px', borderRadius: '4px', background: '#001e34', border: '1px solid #00426b', color: '#00c885', fontSize: '10px', textAlign: 'center' }}
                                />
                              )}
                              <button
                                type="button"
                                onClick={() => removeWaypoint(wp.id)}
                                style={{ background: 'transparent', color: '#ef4444', fontSize: '13px', fontWeight: '800' }}
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Admin Compact Telemetry + Logs */}
            {!isHmi && (
              <>
                <div style={{ background: '#001e34', borderRadius: '10px', padding: '11px', border: '1px solid #00426b', flexShrink: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px' }}>
                    <span style={{ fontSize: '10px', fontWeight: '800', color: '#00c885', letterSpacing: '0.09em' }}>TELEMETRY</span>
                    <button
                      type="button"
                      onClick={toggleSimulateStuck}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '5px',
                        background: isStuck ? '#00c885' : 'rgba(239,68,68,0.2)',
                        border: `1px solid ${isStuck ? '#00c885' : '#ef4444'}`,
                        color: isStuck ? '#002b49' : '#fca5a5',
                        fontSize: '10px',
                        fontWeight: '700',
                      }}
                    >
                      {isStuck ? 'Clear Stuck' : 'Sim Stuck'}
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '11px' }}>
                    <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '9.5px' }}>MAP</div>
                      <div style={{ fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{floor.name}</div>
                    </div>
                    <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '9.5px' }}>SPEED / HDG</div>
                      <div style={{ fontWeight: '700' }}>{speed.toFixed(2)} m/s ({heading}°)</div>
                    </div>
                    <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '9.5px' }}>POSITION</div>
                      <div style={{ fontWeight: '700', color: '#00c885', fontFamily: "'JetBrains Mono', monospace" }}>
                        {Math.round(position.x)}, {Math.round(position.y)}
                      </div>
                    </div>
                    <div style={{ background: '#002845', padding: '6px 8px', borderRadius: '6px' }}>
                      <div style={{ color: '#94a3b8', fontSize: '9.5px' }}>STATUS</div>
                      <div style={{ fontWeight: '700', color: isStuck ? '#ef4444' : '#00c885' }}>{isStuck ? 'STUCK' : status}</div>
                    </div>
                  </div>
                </div>

                <div style={{ background: '#001e34', borderRadius: '10px', padding: '10px', border: '1px solid #00426b', minHeight: '95px', maxHeight: '140px', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
                  <div style={{ fontSize: '10px', fontWeight: '800', color: '#00c885', letterSpacing: '0.09em', marginBottom: '5px' }}>LOGS</div>
                  <div style={{ flex: 1, overflowY: 'auto', fontFamily: "'JetBrains Mono', monospace", fontSize: '9.5px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {(logs || []).slice(0, 12).map((l, idx) => (
                      <div key={l?.id ? `${l.id}-${idx}` : idx} style={{ color: l?.type === 'danger' ? '#ef4444' : l?.type === 'warning' ? '#f59e0b' : l?.type === 'success' ? '#00c885' : '#cbd5e1' }}>
                        [{l?.ts || '00:00:00'}] {l?.text || ''}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* HMI Hardware Controls */}
            {isHmi && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setCompartmentLocked(!compartmentLocked)}
                  style={{
                    padding: '10px',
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
                    padding: '10px',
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
          </>
        )}

        {/* ═══════════════ TAB 2: PHARMACY ORDERS ═══════════════ */}
        {activeTab === 'pharmacy' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.08em' }}>
                PHARMACY PREP QUEUE
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                {hasDelivered && (
                  <button
                    type="button"
                    onClick={clearDeliveredOrders}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '5px',
                      background: '#001e34',
                      border: '1px solid #00426b',
                      color: '#94a3b8',
                      fontSize: '10px',
                      fontWeight: '700',
                    }}
                  >
                    Clear Done
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowMedModal(true)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '6px',
                    background: '#00c885',
                    color: '#002b49',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Plus size={13} /> New
                </button>
              </div>
            </div>

            {/* Dynamic Robot Rack Status (1 • 2 • 3 Bottom) */}
            <div style={{
              background: '#001e34',
              borderRadius: '10px',
              border: '1px solid #00426b',
              padding: '9px',
              flexShrink: 0,
            }}>
              <div style={{ fontSize: '9.5px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.09em', marginBottom: '6px' }}>
                LIVE RACK STATUS (1 • 2 • 3)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {AVAILABLE_RACKS.map(r => {
                  const activeOrd = medicineOrders.find(
                    o => o.rack === r.id && o.status !== 'DELIVERED'
                  );
                  const statusLabel = !activeOrd
                    ? 'FREE'
                    : activeOrd.status === 'LOADED'
                      ? `EN ROUTE • ${activeOrd.to?.name}`
                      : activeOrd.status === 'READY'
                        ? `READY • ${activeOrd.to?.name}`
                        : `PREP • ${activeOrd.to?.name}`;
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
                      <span style={{ fontWeight: '800', color: '#ffffff' }}>
                        {r.id}{' '}
                        <span style={{ fontSize: '9.5px', color: '#94a3b8', fontWeight: '600' }}>
                          ({r.pos})
                        </span>
                      </span>
                      <span style={{
                        fontSize: '9.5px',
                        fontWeight: '800',
                        color: accent,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '175px',
                      }}>
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {medicineOrders.length === 0 ? (
              <div style={{
                background: '#001e34',
                borderRadius: '10px',
                border: '1px dashed #00426b',
                padding: '24px 16px',
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: '12px',
                lineHeight: 1.5,
              }}>
                <Pill size={24} color="#00426b" style={{ marginBottom: '8px' }} />
                <div style={{ fontWeight: '700', color: '#cbd5e1', marginBottom: '4px' }}>No medicine orders yet</div>
                When a Doctor prescribes medicines (or a Schedule fires), the alert appears here immediately so Pharmacy keeps them ready.
              </div>
            ) : (
              medicineOrders.map(order => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.SENT_TO_PHARMACY;
                const isUrgent = order.priority === 'Urgent';
                const isDelivered = order.status === 'DELIVERED';
                return (
                  <div
                    key={order.id}
                    style={{
                      background: meta.cardBg || '#001e34',
                      borderRadius: '10px',
                      border: `1px solid ${isUrgent && !isDelivered ? '#ef4444' : (meta.cardBorder || '#00426b')}`,
                      borderLeft: `4px solid ${isUrgent && !isDelivered ? '#ef4444' : meta.color}`,
                      padding: '11px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      flexShrink: 0,
                      transition: 'background 0.25s ease, border-color 0.25s ease',
                    }}
                  >
                    {/* Header row */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '13px', fontWeight: '800', color: '#fff' }}>{order.to?.name}</span>
                          <span style={{
                            fontSize: '10px',
                            fontWeight: '800',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background: '#002b49',
                            border: '1px solid #00426b',
                            color: '#00c885',
                          }}>
                            {order.rack}
                          </span>
                          {isUrgent && (
                            <span style={{ fontSize: '9.5px', fontWeight: '800', padding: '1px 6px', borderRadius: '4px', background: '#ef4444', color: '#fff' }}>
                              URGENT
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
                          {order.source === 'SCHEDULE' ? `Auto @ ${order.scheduleTime}` : 'Doctor Rx'} • {order.createdAt}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteOrder(order.id)}
                        title="Remove order"
                        style={{ background: 'transparent', color: '#64748b', padding: '2px' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {/* Medicines pills */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {order.medicines.map((m, i) => (
                        <span
                          key={`${m.name}-${i}`}
                          style={{
                            fontSize: '11px',
                            padding: '2px 7px',
                            borderRadius: '5px',
                            background: '#002845',
                            color: '#e2e8f0',
                            border: '1px solid #003a5c',
                          }}
                        >
                          {m.name} <strong style={{ color: '#00c885' }}>×{m.qty}</strong>
                        </span>
                      ))}
                    </div>

                    {order.notes && (
                      <div style={{ fontSize: '10.5px', color: '#94a3b8', fontStyle: 'italic' }}>
                        Note: {order.notes}
                      </div>
                    )}

                    {/* 3-Step Workflow Strip */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', fontSize: '9.5px', textAlign: 'center', fontWeight: '700' }}>
                      {[
                        { label: 'Sent', s: 1 },
                        { label: 'Kept Ready', s: 2 },
                        { label: 'In Rack', s: 3 },
                      ].map(st => {
                        const done = meta.step >= st.s;
                        return (
                          <div
                            key={st.s}
                            style={{
                              padding: '3px 0',
                              borderRadius: '4px',
                              background: done ? meta.bg : '#002845',
                              color: done ? meta.color : '#64748b',
                              border: `1px solid ${done ? meta.color : '#003a5c'}`,
                            }}
                          >
                            {st.label}
                          </div>
                        );
                      })}
                    </div>

                    {/* Nurse Action Buttons */}
                    {order.status === 'SENT_TO_PHARMACY' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => markOrderReady(order.id)}
                          style={{
                            padding: '7px 8px',
                            borderRadius: '6px',
                            background: 'rgba(56,189,248,0.18)',
                            border: '1px solid #38bdf8',
                            color: '#38bdf8',
                            fontSize: '11px',
                            fontWeight: '800',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                          }}
                        >
                          <CheckCircle2 size={13} /> Mark Ready
                        </button>
                        <button
                          type="button"
                          onClick={() => markOrderLoadedAndDispatch(order.id)}
                          style={{
                            padding: '7px 8px',
                            borderRadius: '6px',
                            background: '#00c885',
                            color: '#002b49',
                            fontSize: '11px',
                            fontWeight: '800',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                          }}
                        >
                          <PackageCheck size={13} /> Load &amp; Send
                        </button>
                      </div>
                    )}

                    {order.status === 'READY' && (
                      <button
                        type="button"
                        onClick={() => markOrderLoadedAndDispatch(order.id)}
                        style={{
                          width: '100%',
                          padding: '8px',
                          borderRadius: '6px',
                          background: '#00c885',
                          color: '#002b49',
                          fontSize: '11.5px',
                          fontWeight: '900',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                        }}
                      >
                        <PackageCheck size={14} /> Loaded in {order.rack} → Dispatch to Bed
                      </button>
                    )}

                    {order.status === 'LOADED' && (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span style={{ fontSize: '11px', color: '#a5b4fc', fontWeight: '700' }}>
                          En route ({order.rack} locked)
                        </span>
                        <button
                          type="button"
                          onClick={() => markOrderDelivered(order.id)}
                          style={{
                            padding: '5px 9px',
                            borderRadius: '6px',
                            background: 'rgba(0,200,133,0.18)',
                            border: '1px solid #00c885',
                            color: '#00c885',
                            fontSize: '10.5px',
                            fontWeight: '800',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <CheckCircle2 size={12} /> Mark Delivered
                        </button>
                      </div>
                    )}

                    {order.status === 'DELIVERED' && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '5px 9px',
                        borderRadius: '6px',
                        background: 'rgba(0, 200, 133, 0.2)',
                        border: '1px solid rgba(0, 200, 133, 0.5)',
                        color: '#00c885',
                        fontSize: '11px',
                        fontWeight: '800',
                      }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <CheckCircle2 size={13} /> DELIVERED
                        </span>
                        <span style={{ fontSize: '10px', color: '#6ee7b7' }}>
                          {order.rack} is now FREE
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}

        {/* ═══════════════ TAB 3: TIME-BASED SCHEDULES ═══════════════ */}
        {activeTab === 'schedule' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#38bdf8', letterSpacing: '0.08em' }}>
                AUTO-DELIVERY SCHEDULE
              </span>
              <button
                type="button"
                onClick={() => setShowSchedModal(true)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  background: '#38bdf8',
                  color: '#002b49',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Plus size={13} /> New Time
              </button>
            </div>

            {scheduledDeliveries.length === 0 ? (
              <div style={{
                background: '#001e34',
                borderRadius: '10px',
                border: '1px dashed #00426b',
                padding: '24px 16px',
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: '12px',
                lineHeight: 1.5,
              }}>
                <Clock size={24} color="#00426b" style={{ marginBottom: '8px' }} />
                <div style={{ fontWeight: '700', color: '#cbd5e1', marginBottom: '4px' }}>No schedules configured</div>
                Set a delivery time and the robot will automatically head to the Pharmacy and request the medicine for that bed.
              </div>
            ) : (
              scheduledDeliveries.map(sc => (
                <div
                  key={sc.id}
                  style={{
                    background: '#001e34',
                    borderRadius: '10px',
                    border: `1px solid ${sc.enabled ? '#00426b' : '#002845'}`,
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
                      <span style={{
                        fontSize: '17px',
                        fontWeight: '900',
                        color: sc.enabled ? '#38bdf8' : '#64748b',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {sc.time}
                      </span>
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: '700' }}>{sc.to?.name}</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                          {sc.rack} • {sc.waitSec}s wait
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
                        {m.name} <strong style={{ color: '#38bdf8' }}>×{m.qty}</strong>
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        runScheduleNow(sc.id);
                        setActiveTab('pharmacy');
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        background: '#00426b',
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Play size={11} /> Trigger Now
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSchedule(sc.id)}
                      style={{ background: 'transparent', color: '#ef4444', padding: '4px', display: 'flex' }}
                      title="Delete schedule"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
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
        fromPoint={fromPoint}
        toPoint={toPoint}
        defaultWaitSec={routeWaitSec}
        defaultMode={routeMode}
        activeOrders={medicineOrders}
        onSubmit={(order) => {
          const created = createMedicineOrder(order);
          if (created) setActiveTab('pharmacy');
        }}
      />

      <ScheduleDeliveryModal
        open={showSchedModal}
        onClose={() => setShowSchedModal(false)}
        floor={floor}
        toPoint={toPoint}
        onSave={addSchedule}
      />
    </aside>
  );
}
