/**
 * AdminDashboard.jsx — Fleet Overview & Live Tracking Console (Port :5000)
 * Image 3 Theme: Light Hospital Canvas + Deep Navy Header/Sidebar + Emerald Accents
 * Real-Time Sync of Localization, Live Robot Position, 3rd Floor Beds 1-12 & Blue Walkways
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

function AdminDashboardContent() {
  const {
    floorId, changeFloor, position, heading, isStuck,
    waypoints, currentWpIndex, currentPath, trail,
    status, isEStop, toggleEStop, battery, signalStrength,
    dynamicObstacles, fromPoint, toPoint, setFromPoint, setToPoint,
    medicineOrders, movementHistory, clearMovementHistory,
  } = useRobot();

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [pickMode, setPickMode] = useState(null); // 'from' | 'to' | null
  const [showHistory, setShowHistory] = useState(false);
  const dragOriginRef = useRef({ x: 0, y: 0 });
  const svgRef = useRef(null);

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.ground;
  const pharmacyRect = getPharmacyRoomRect(floor);
  const pendingFloorOrders = medicineOrders.filter(
    o => o.floorId === floorId && (o.status === 'SENT_TO_PHARMACY' || o.status === 'READY')
  );

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  const handleMouseMove = (e) => {
    if (dragging) setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  const handleMouseUp = () => setDragging(false);
  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.88;
    setZoom(z => Math.max(0.5, Math.min(3.5, z * factor)));
  };

  const handleSvgClick = (e) => {
    if (!pickMode) return;
    const moved = Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y);
    if (moved > 5) return;

    const svg = svgRef.current;
    if (!svg) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const svgPt = pt.matrixTransform(ctm.inverse());
    const x = Math.round(svgPt.x);
    const y = Math.round(svgPt.y);
    if (x < 20 || x > 980 || y < 20 || y > 480) return;
    const name = getLocationLabel(floor, x, y);

    if (pickMode === 'from') {
      setFromPoint({ x, y, name, floorId });
      setPickMode('to');
    } else {
      setToPoint({ x, y, name, floorId });
      setPickMode(null);
    }
  };

  const statusColor = isEStop ? '#ef4444' : isStuck ? '#ef4444' : status === 'NAVIGATING' ? '#0099cc' : '#00c885';

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#f4f8fb',
      color: '#0f172a',
      fontFamily: "'Outfit', sans-serif",
      overflow: 'hidden'
    }}>
      {/* ── TOP HEADER (Deep Navy Teal with Emerald Accents) ── */}
      <header style={{
        height: '56px',
        background: '#002b49',
        borderBottom: '3px solid #00c885',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        color: '#ffffff',
        boxShadow: '0 2px 10px rgba(0,43,73,0.15)',
        position: 'relative',
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: '#00c885',
            clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '900',
            color: '#002b49',
            fontSize: '14px'
          }}>
            A
          </div>
          <div>
            <h1 style={{ fontSize: '16px', fontWeight: '700', letterSpacing: '0.04em', margin: 0, color: '#ffffff' }}>
              ADMIN FLEET MISSION MONITORING
            </h1>
            <span style={{ fontSize: '11px', color: '#94a3b8', letterSpacing: '0.05em' }}>
              PORT :5000 — REAL-TIME LOCALIZATION SYNC &amp; OVERVIEW
            </span>
          </div>
        </div>

        {/* Map Selector Dropdown */}
        <MapSelectorDropdown floorId={floorId} onSelectMap={changeFloor} size="md" />

        {/* Status Indicators & E-Stop */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#001e34', padding: '6px 12px', borderRadius: '20px', border: '1px solid #00426b' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: statusColor, boxShadow: `0 0 8px ${statusColor}` }}></span>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#ffffff', letterSpacing: '0.05em' }}>
              {isEStop ? 'E-STOPPED' : isStuck ? 'ROBOT STUCK' : status}
            </span>
          </div>

          <div style={{ fontSize: '12px', color: '#cbd5e1', fontFamily: "'JetBrains Mono', monospace" }}>
            BATTERY: <strong style={{ color: '#00c885' }}>{battery}%</strong> | SIGNAL: <strong style={{ color: '#00c885' }}>{signalStrength}%</strong>
          </div>

          <button
            type="button"
            onClick={() => setShowHistory(true)}
            title="Movement & Battery History Calendar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 11px',
              borderRadius: '7px',
              background: '#001e34',
              border: '1px solid #00426b',
              color: '#00c885',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <Calendar size={15} />
          </button>

          <button
            onClick={toggleEStop}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              background: isEStop ? '#00c885' : '#ef4444',
              color: '#ffffff',
              fontWeight: '800',
              fontSize: '12px',
              letterSpacing: '0.05em',
              border: 'none',
              cursor: 'pointer',
              boxShadow: isEStop ? '0 0 12px rgba(0,200,133,0.4)' : '0 0 12px rgba(239,68,68,0.4)'
            }}
          >
            {isEStop ? 'RESUME SYSTEM' : '🛑 EMERGENCY STOP'}
          </button>
        </div>
      </header>

      {/* ── MAIN BODY (MAP LEFT + OVERVIEW SIDEBAR RIGHT) ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* LIVE MAP VIEWPORT (LEFT) */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            background: '#ffffff',
            overflow: 'hidden',
            borderRight: '2px solid #d0dce5'
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          {/* Zoom/Pan & FROM/TO Picker Overlay */}
          <div style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(0, 43, 73, 0.9)',
            padding: '6px 10px',
            borderRadius: '8px',
            color: '#ffffff',
            fontSize: '12px'
          }}>
            <button onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }} style={{ background: '#00426b', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>Reset</button>
            <button onClick={() => setZoom(z => Math.min(3, z + 0.2))} style={{ background: '#00426b', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>+</button>
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.2))} style={{ background: '#00426b', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>-</button>
            <span style={{ width: '1px', height: '16px', background: '#00426b', margin: '0 2px' }} />
            <button
              onClick={() => setPickMode(pickMode === 'from' ? null : 'from')}
              style={{
                background: pickMode === 'from' ? '#00c885' : '#001e34',
                color: pickMode === 'from' ? '#002b49' : '#00c885',
                border: '1px solid #00c885',
                padding: '4px 9px',
                borderRadius: '5px',
                fontSize: '11px',
                fontWeight: '800',
              }}
            >
              Set FROM
            </button>
            <button
              onClick={() => setPickMode(pickMode === 'to' ? null : 'to')}
              style={{
                background: pickMode === 'to' ? '#38bdf8' : '#001e34',
                color: pickMode === 'to' ? '#002b49' : '#38bdf8',
                border: '1px solid #38bdf8',
                padding: '4px 9px',
                borderRadius: '5px',
                fontSize: '11px',
                fontWeight: '800',
              }}
            >
              Set TO
            </button>
            {pickMode && (
              <span style={{ fontSize: '11px', color: '#fbbf24', fontWeight: '700', marginLeft: '4px' }}>
                Click map for {pickMode.toUpperCase()}
              </span>
            )}
          </div>

          <svg
            ref={svgRef}
            viewBox="-8 -8 1016 520"
            onClick={handleSvgClick}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              cursor: pickMode ? 'crosshair' : (dragging ? 'grabbing' : 'grab'),
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
              transition: dragging ? 'none' : 'transform 0.05s ease-out'
            }}
          >
            <defs>
              <radialGradient id="adminLidarScan" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(0,200,133,0.35)" />
                <stop offset="100%" stopColor="rgba(0,200,133,0)" />
              </radialGradient>
            </defs>

            {/* White Walkable Corridor */}
            <rect x="20" y="20" width="960" height="460" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" rx="6" />

            {/* Outer 1-ft Ruler Grid Lines & Scale Calibration */}
            <MapRulerOverlay />

            {/* Render 3rd Floor Blue Walkways if present */}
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
                    setPickMode(null);
                  } : undefined}
                >
                  {isBed && <title>{o.name} (8×4 ft) — Click to set as destination</title>}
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
                <path d="M0,0 L50,-25 A55 55 0 0 1 50 25 Z" fill="url(#adminLidarScan)" />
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
        <RightPanePanel variant="admin" pickMode={pickMode} setPickMode={setPickMode} />
      </div>

      <MovementHistoryModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        history={movementHistory}
        onClear={clearMovementHistory}
      />
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <RobotProvider>
      <AdminDashboardContent />
    </RobotProvider>
  );
}
