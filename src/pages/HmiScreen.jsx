/**
 * HmiScreen.jsx — On-Bot Embedded HMI Console (Port :5001)
 * Image 3 Theme: Light Hospital Canvas + Deep Navy Header/Sidebar + Emerald Accents
 * Real-Time Localization Sync with Admin (:5000), 3rd Floor Beds 1-12 & Blue Walkways, Tap-to-Add Waypoints
 */
import React, { useState, useRef } from 'react';
import { Calendar } from 'lucide-react';
import { RobotProvider, useRobot } from '../context/RobotContext';
import { MAP_DIMENSIONS, FLOORS_DATA, BOT_DIMENSIONS_PX } from '../data/mapsData';
import { getLocationLabel, getPharmacyRoomRect } from '../utils/floorHelpers';
import MapSelectorDropdown from '../components/MapSelectorDropdown';
import MapRulerOverlay from '../components/MapRulerOverlay';
import RightPanePanel from '../components/RightPanePanel';
import MovementHistoryModal from '../components/MovementHistoryModal';
import '../index.css';

function HmiScreenContent() {
  const {
    floorId, changeFloor, position, heading, isStuck,
    waypoints, currentWpIndex, currentPath, trail,
    status, isEStop, toggleEStop, battery,
    hmiModalOpen, activeHmiWaypoint, activeOrderId, medicineOrders, triggerHmiStart,
    dynamicObstacles, fromPoint, toPoint, setFromPoint, setToPoint,
    movementHistory, clearMovementHistory,
  } = useRobot();

  const [pickMode, setPickMode] = useState('to'); // 'from' | 'to' | null
  const [showHistory, setShowHistory] = useState(false);
  const svgRef = useRef(null);

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.ground;
  const pharmacyRect = getPharmacyRoomRect(floor);
  const pendingFloorOrders = medicineOrders.filter(
    o => o.floorId === floorId && (o.status === 'SENT_TO_PHARMACY' || o.status === 'READY')
  );
  const activeOrder = medicineOrders.find(o => o.id === activeOrderId) || null;
  const isPharmacyPickup = activeHmiWaypoint?.legType === 'PHARMACY_PICKUP';
  const currentWaypoint = waypoints[currentWpIndex] || waypoints[0];
  const statusColor = isEStop ? '#ef4444' : isStuck ? '#ef4444' : status === 'NAVIGATING' ? '#0099cc' : '#00c885';

  const handleMapClick = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const svgPt = pt.matrixTransform(ctm.inverse());
    const clickX = Math.round(svgPt.x);
    const clickY = Math.round(svgPt.y);
    if (clickX < 20 || clickX > 980 || clickY < 20 || clickY > 480) return;
    const name = getLocationLabel(floor, clickX, clickY);

    if (pickMode === 'from') {
      setFromPoint({ x: clickX, y: clickY, name, floorId });
      setPickMode('to');
    } else {
      setToPoint({ x: clickX, y: clickY, name, floorId });
    }
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#f4f8fb',
      color: '#0f172a',
      fontFamily: "'Outfit', sans-serif",
      overflow: 'hidden',
      userSelect: 'none'
    }}>
      {/* ── TOP HEADER ── */}
      <header style={{
        height: '60px',
        background: '#002b49',
        borderBottom: '3px solid #00c885',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        color: '#ffffff',
        boxShadow: '0 2px 10px rgba(0,43,73,0.15)',
        position: 'relative',
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            background: '#00c885',
            clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '900',
            color: '#002b49',
            fontSize: '16px'
          }}>
            H
          </div>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '0.04em', margin: 0, color: '#ffffff' }}>
              H-AMR ON-BOT HMI CONSOLE
            </h1>
            <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.05em' }}>
              PORT :5001 — EMBEDDED TOUCH SCREEN &amp; LIVE LOCALIZATION
            </span>
          </div>
        </div>

        {/* Map Selector Dropdown */}
        <MapSelectorDropdown floorId={floorId} onSelectMap={changeFloor} size="lg" />

        {/* Vitals & E-stop */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#001e34', padding: '6px 14px', borderRadius: '20px', border: '1px solid #00426b' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: statusColor, boxShadow: `0 0 8px ${statusColor}` }}></span>
            <span style={{ fontSize: '13px', fontWeight: '800', color: '#ffffff', letterSpacing: '0.05em' }}>
              {isEStop ? 'E-STOPPED' : isStuck ? 'STUCK' : status}
            </span>
          </div>

          <div style={{ fontSize: '13px', color: '#cbd5e1', fontFamily: "'JetBrains Mono', monospace" }}>
            BATTERY: <strong style={{ color: '#00c885' }}>{battery}%</strong>
          </div>

          <button
            type="button"
            onClick={() => setShowHistory(true)}
            title="Movement & Battery History Calendar"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px 11px',
              borderRadius: '8px',
              background: '#001e34',
              border: '1px solid #00426b',
              color: '#00c885',
              cursor: 'pointer',
            }}
          >
            <Calendar size={16} />
          </button>

          <button
            onClick={toggleEStop}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              background: isEStop ? '#00c885' : '#ef4444',
              color: '#ffffff',
              fontWeight: '900',
              fontSize: '13px',
              letterSpacing: '0.05em',
              border: 'none',
              cursor: 'pointer',
              boxShadow: isEStop ? '0 0 12px rgba(0,200,133,0.4)' : '0 0 12px rgba(239,68,68,0.4)'
            }}
          >
            {isEStop ? 'RESUME BOT' : '🛑 EMERGENCY STOP'}
          </button>
        </div>
      </header>

      {/* ── MAIN BODY ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* MAP DISPLAY (TAP TO ADD WAYPOINTS) */}
        <div style={{ flex: 1, position: 'relative', background: '#ffffff', borderRight: '2px solid #d0dce5' }}>
          
          {/* Top FROM/TO Tap Hint Overlay */}
          <div style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            zIndex: 10,
            background: 'rgba(0, 43, 73, 0.92)',
            color: '#ffffff',
            padding: '7px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ fontWeight: '800', color: '#94a3b8', fontSize: '11px' }}>TAP MAP FOR:</span>
            <button
              onClick={() => setPickMode('from')}
              style={{
                padding: '4px 10px',
                borderRadius: '5px',
                border: '1px solid #00c885',
                fontSize: '11px',
                fontWeight: '800',
                background: pickMode === 'from' ? '#00c885' : '#001e34',
                color: pickMode === 'from' ? '#002b49' : '#00c885',
                cursor: 'pointer'
              }}
            >
              FROM
            </button>
            <button
              onClick={() => setPickMode('to')}
              style={{
                padding: '4px 10px',
                borderRadius: '5px',
                border: '1px solid #38bdf8',
                fontSize: '11px',
                fontWeight: '800',
                background: pickMode === 'to' ? '#38bdf8' : '#001e34',
                color: pickMode === 'to' ? '#002b49' : '#38bdf8',
                cursor: 'pointer'
              }}
            >
              TO
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox="-8 -8 1016 520"
            style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair' }}
            onClick={handleMapClick}
          >
            <defs>
              <radialGradient id="hmiLidarScan" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(0,200,133,0.35)" />
                <stop offset="100%" stopColor="rgba(0,200,133,0)" />
              </radialGradient>
            </defs>

            {/* White Walkable Corridor */}
            <rect x="20" y="20" width="960" height="460" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" rx="6" />

            {/* Outer 1-ft Ruler Grid Lines & Scale Calibration */}
            <MapRulerOverlay />

            {/* Render 3rd Floor Blue Walkway Strips */}
            {floor.blueWalkways && floor.blueWalkways.map(b => (
              <rect key={b.id} x={b.x} y={b.y} width={b.w} height={b.h} fill={b.color} stroke="#002b49" strokeWidth="2" rx="3" />
            ))}

            {/* Rooms */}
            {floor.rooms.map(r => (
              <g key={r.id}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.color} stroke={floor.wallColor || "#002b49"} strokeWidth="1.5" />
                {r.isVerticalLetters ? (
                  <text
                    x={r.labelPos.x}
                    y={r.labelPos.y - (r.name.length * 8)}
                    textAnchor="middle"
                    fill={r.labelColor || "#002b49"}
                    fontSize={r.fontSize || 13}
                    fontWeight="800"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {r.name.split('').map((char, ci) => (
                      <tspan key={ci} x={r.labelPos.x} dy={ci === 0 ? 0 : '1.15em'}>
                        {char}
                      </tspan>
                    ))}
                  </text>
                ) : (
                  <text
                    x={r.labelPos.x}
                    y={r.labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={r.labelColor || "#002b49"}
                    fontSize={r.fontSize || 13}
                    fontWeight="800"
                    transform={r.isVerticalText ? `rotate(90 ${r.labelPos.x} ${r.labelPos.y})` : undefined}
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {r.name}
                  </text>
                )}
              </g>
            ))}

            {/* Static Obstacles & Clickable Numbered Beds (8ft x 4ft) */}
            {floor.obstacles.map(o => {
              const isBed = Boolean(o.num || o.name?.toLowerCase().includes('bed'));
              return (
                <g
                  key={o.id}
                  style={{ cursor: isBed ? 'pointer' : 'default' }}
                  onClick={isBed ? (e) => {
                    e.stopPropagation();
                    const cx = o.x + o.w / 2;
                    const cy = o.y + o.h / 2;
                    const tx = Math.max(35, Math.min(965, o.x + (cx < 500 ? o.w + 14 : -14)));
                    const ty = Math.max(35, Math.min(465, o.y + (cy < 250 ? o.h + 14 : -14)));
                    setToPoint({ x: Math.round(tx), y: Math.round(ty), name: o.name || `Bed ${o.num}`, floorId });
                  } : undefined}
                >
                  {isBed && <title>{o.name} (8×4 ft) — Tap to set as destination</title>}
                  <rect x={o.x} y={o.y} width={o.w} height={o.h} fill={o.color || '#ffffff'} stroke={o.border || '#ef4444'} strokeWidth={o.strokeWidth || 2} rx={3} />
                  {o.num && (
                    <text x={o.x + o.w / 2} y={o.y + o.h / 2} textAnchor="middle" dominantBaseline="middle" fill={o.numColor || '#ef4444'} fontSize={15} fontWeight="900" style={{ pointerEvents: 'none' }}>
                      {o.num}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Dynamic Obstacles */}
            {dynamicObstacles.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r={d.radius} fill="rgba(239,68,68,0.3)" stroke="#ef4444" strokeWidth="2" />
            ))}

            {/* Walls (Black on BIT Map, Red on others) */}
            {floor.walls.map((w, i) => (
              <line key={i} x1={w[0]} y1={w[1]} x2={w[2]} y2={w[3]} stroke={floor.wallColor || "#ef4444"} strokeWidth={floor.wallWidth || 4} strokeLinecap="square" />
            ))}

            {/* Doors (Red on BIT Map, Green on others) */}
            {floor.doors.map(d => (
              <line key={d.id} x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} stroke={d.color || floor.doorColor || "#00c885"} strokeWidth={6} strokeLinecap="round" />
            ))}

            {/* GREEN HOME STATION CIRCLE (Rendered on ALL Floors) */}
            {floor.spawnPoint && (
              <g transform={`translate(${floor.spawnPoint.x}, ${floor.spawnPoint.y})`}>
                <circle r="14" fill="#00c885" stroke="#002b49" strokeWidth="2.5" />
                <circle r="6" fill="#002b49" />
                <text y="-18" textAnchor="middle" fill="#002b49" fontSize="11" fontWeight="800">
                  HOME
                </text>
              </g>
            )}

            {/* Path & Trail */}
            {trail.length > 1 && <polyline points={trail.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="rgba(0,153,204,0.3)" strokeWidth="2" strokeDasharray="4 4" />}
            {currentPath.length > 1 && (
              <polyline
                points={currentPath.map(p => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={floorId === 'bitmap' ? '#6366f1' : '#0099cc'}
                strokeWidth={floorId === 'bitmap' ? 4 : 3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Waypoint Pins */}
            {waypoints.filter(w => w.floorId === floorId).map((wp, i) => {
              const active = i === currentWpIndex;
              const isBit = floorId === 'bitmap';
              const color = wp.color || (isBit ? '#f97316' : (wp.mode === 'Start' ? '#8b5cf6' : '#00c885'));
              return (
                <g key={wp.id} transform={`translate(${wp.x},${wp.y})`}>
                  {active && <circle r={isBit ? 14 : 16} fill="none" stroke={color} strokeWidth="2"><animate attributeName="r" values="8;18;8" dur="1.5s" repeatCount="indefinite" opacity="0.6" /></circle>}
                  <circle r={isBit ? 7 : 9} fill={color} stroke="#ffffff" strokeWidth={isBit ? 1.5 : 2} />
                  {!isBit && <text textAnchor="middle" dominantBaseline="middle" fill="#ffffff" fontSize="9" fontWeight="800">{i + 1}</text>}
                  {!isBit && <text y="-14" textAnchor="middle" fill="#002b49" fontSize="10" fontWeight="700">{wp.name}</text>}
                </g>
              );
            })}

            {/* Dynamic Pickup Alert Badges on ANY room/point with pending task */}
            {pendingFloorOrders.map((ord) => {
              const px = ord.from?.x ?? (pharmacyRect ? pharmacyRect.x + pharmacyRect.w / 2 : 500);
              const py = ord.from?.y ?? (pharmacyRect ? pharmacyRect.y + 22 : 250);
              const badgeColor = ord.taskType === 'report' ? '#38bdf8' : ord.taskType === 'sample' ? '#c084fc' : '#f59e0b';
              const badgeLabel = ord.taskType === 'report' ? 'REPORT' : ord.taskType === 'sample' ? 'SAMPLE' : 'PICKUP';
              return (
                <g key={`badge-${ord.id}`} transform={`translate(${px}, ${py - 46})`} style={{ pointerEvents: 'none' }}>
                  <rect x="-34" y="-9" width="68" height="18" rx="9" fill={badgeColor} stroke="#002b49" strokeWidth="1.2">
                    <animate attributeName="opacity" values="1;0.6;1" dur="1.4s" repeatCount="indefinite" />
                  </rect>
                  <text textAnchor="middle" dominantBaseline="middle" fill="#002b49" fontSize="8.5" fontWeight="900">
                    {badgeLabel}
                  </text>
                </g>
              );
            })}

            {/* FROM → TO Preview Line (when idle) */}
            {fromPoint && toPoint && fromPoint.floorId === floorId && toPoint.floorId === floorId && currentPath.length < 2 && (
              <line
                x1={fromPoint.x}
                y1={fromPoint.y}
                x2={toPoint.x}
                y2={toPoint.y}
                stroke="rgba(56, 189, 248, 0.55)"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                style={{ pointerEvents: 'none' }}
              />
            )}

            {/* FROM Pin */}
            {fromPoint && fromPoint.floorId === floorId && (
              <g transform={`translate(${fromPoint.x}, ${fromPoint.y})`} style={{ pointerEvents: 'none' }}>
                <circle r="16" fill="none" stroke="#00c885" strokeWidth="1.8" strokeDasharray="3 3" opacity="0.85" />
                <circle r="6" fill="#00c885" stroke="#002b49" strokeWidth="2" />
                <rect x="-20" y="-31" width="40" height="14" rx="4" fill="#00c885" />
                <text y="-24" textAnchor="middle" dominantBaseline="middle" fill="#002b49" fontSize="8.5" fontWeight="900">
                  FROM
                </text>
              </g>
            )}

            {/* TO Pin */}
            {toPoint && toPoint.floorId === floorId && (
              <g transform={`translate(${toPoint.x}, ${toPoint.y})`} style={{ pointerEvents: 'none' }}>
                <circle r="16" fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.85">
                  <animate attributeName="r" values="11;20;11" dur="1.8s" repeatCount="indefinite" opacity="0.7" />
                </circle>
                <rect x="-6" y="-6" width="12" height="12" rx="3" fill="#38bdf8" stroke="#002b49" strokeWidth="2" />
                <rect x="-15" y="-31" width="30" height="14" rx="4" fill="#002b49" stroke="#38bdf8" strokeWidth="1" />
                <text y="-24" textAnchor="middle" dominantBaseline="middle" fill="#38bdf8" fontSize="8.5" fontWeight="900">
                  TO
                </text>
              </g>
            )}

            {/* CALIBRATED BOT MARKER: 41 cm x 38 cm (13.5 x 12.5 px @ 10 px/ft) */}
            <g transform={`translate(${position.x},${position.y})`}>
              <g transform={`rotate(${heading})`}>
                <path d="M0,0 L50,-25 A55 55 0 0 1 50 25 Z" fill="url(#hmiLidarScan)" />
                <rect
                  x={-BOT_DIMENSIONS_PX.length / 2}
                  y={-BOT_DIMENSIONS_PX.width / 2}
                  width={BOT_DIMENSIONS_PX.length}
                  height={BOT_DIMENSIONS_PX.width}
                  rx="2.5"
                  fill="#002b49"
                  stroke={isStuck ? '#ef4444' : statusColor}
                  strokeWidth="1.8"
                />
                {/* Front bumper direction indicator */}
                <line
                  x1={BOT_DIMENSIONS_PX.length / 2 - 1}
                  y1={-BOT_DIMENSIONS_PX.width / 2 + 2}
                  x2={BOT_DIMENSIONS_PX.length / 2 - 1}
                  y2={BOT_DIMENSIONS_PX.width / 2 - 2}
                  stroke="#00c885"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* Top YDLIDAR X2 puck */}
                <circle cx="0" cy="0" r="2.8" fill="#00c885" />
              </g>
              <circle r="11" fill="none" stroke={statusColor} strokeWidth="1" opacity="0.55">
                <animate attributeName="r" values="8;15;8" dur="2s" repeatCount="indefinite" />
              </circle>
              <title>H-AMR • 41×38 cm (1.35×1.25 ft)</title>
            </g>
          </svg>
        </div>

        {/* CLEAN TABBED RIGHT PANE (Send / Tasks / Schedule / Visual) */}
        <RightPanePanel variant="hmi" pickMode={pickMode} setPickMode={setPickMode} />
      </div>

      <MovementHistoryModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        history={movementHistory}
        onClear={clearMovementHistory}
      />

      {/* ── UNIVERSAL PICKUP / HANDOVER TOUCH MODAL ── */}
      {(hmiModalOpen || status === 'WAITING_HMI_START') && (() => {
        const orderType = activeOrder?.taskType || 'medicine';
        const emoji = orderType === 'report' ? '📄' : orderType === 'sample' ? '🧪' : '💊';
        const accent = isPharmacyPickup
          ? (orderType === 'report' ? '#38bdf8' : orderType === 'sample' ? '#c084fc' : '#f59e0b')
          : '#00c885';
        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 43, 73, 0.85)',
            backdropFilter: 'blur(8px)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              width: '460px',
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
              border: `4px solid ${accent}`,
              textAlign: 'center',
              color: '#002b49'
            }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                background: `${accent}26`,
                fontSize: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px auto'
              }}>
                {isPharmacyPickup ? emoji : '📍'}
              </div>

              <h2 style={{ fontSize: '21px', fontWeight: '800', marginBottom: '6px', color: '#002b49' }}>
                {isPharmacyPickup
                  ? `PICKUP AT ${(activeOrder?.from?.name || 'STATION').toUpperCase()}`
                  : `ARRIVED AT ${(activeOrder?.to?.name || activeHmiWaypoint?.name || currentWaypoint?.name || 'DESTINATION').toUpperCase()}`}
              </h2>
              <p style={{ fontSize: '15px', fontWeight: '800', color: accent, marginBottom: '12px' }}>
                {isPharmacyPickup
                  ? `Load into ${activeOrder?.rack || 'Rack'} → Send to ${activeOrder?.to?.name || 'Destination'}`
                  : `Please collect from ${activeOrder?.rack || 'the robot'}`}
              </p>

              {activeOrder && (
                <div style={{
                  background: '#f8fafc',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  marginBottom: '14px',
                  textAlign: 'left',
                  fontSize: '12.5px',
                }}>
                  <div style={{ fontWeight: '800', color: '#002b49', marginBottom: '6px', fontSize: '11px', letterSpacing: '0.05em' }}>
                    {isPharmacyPickup ? `PUT IN ${activeOrder.rack.toUpperCase()}:` : `TAKE FROM ${activeOrder.rack.toUpperCase()}:`}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {activeOrder.medicines.map((m, i) => (
                      <span key={`${m.name}-${i}`} style={{ background: '#002b49', color: '#fff', padding: '3px 8px', borderRadius: '6px', fontSize: '11.5px', fontWeight: '600' }}>
                        {m.name} <strong style={{ color: '#00c885' }}>×{m.qty}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{
                background: '#f4f8fb',
                padding: '11px 14px',
                borderRadius: '10px',
                fontSize: '12.5px',
                color: '#475569',
                marginBottom: '18px',
                border: '1px solid #d0dce5'
              }}>
                {isPharmacyPickup
                  ? `Place the items inside ${activeOrder?.rack || 'the rack'} and tap the button below to send the robot to ${activeOrder?.to?.name || 'its destination'}.`
                  : 'Tap Done once you have collected the items from the robot.'}
              </div>

              <button
                onClick={triggerHmiStart}
                style={{
                  width: '100%',
                  padding: '15px',
                  borderRadius: '10px',
                  background: accent,
                  color: '#002b49',
                  fontWeight: '900',
                  fontSize: '15px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 6px 16px rgba(0,200,133,0.3)'
                }}
              >
                {isPharmacyPickup
                  ? `✔ LOADED IN ${activeOrder?.rack || 'RACK'} → GO TO ${(activeOrder?.to?.name || 'DROP-OFF').toUpperCase()}`
                  : '✔ COLLECTED — DONE'}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function HmiScreen() {
  return (
    <RobotProvider>
      <HmiScreenContent />
    </RobotProvider>
  );
}
