/**
 * HmiScreen.jsx — On-Bot Embedded HMI Console (Port :5001)
 * Image 3 Theme: Light Hospital Canvas + Deep Navy Header/Sidebar + Emerald Accents
 * Real-Time Localization Sync with Admin (:5000), 3rd Floor Beds 1-12 & Blue Walkways, Tap-to-Add Waypoints
 */
import React, { useState, useRef } from 'react';
import { RobotProvider, useRobot } from '../context/RobotContext';
import { MAP_DIMENSIONS, FLOORS_DATA } from '../data/mapsData';
import { getLocationLabel, getPharmacyRoomRect } from '../utils/floorHelpers';
import MapSelectorDropdown from '../components/MapSelectorDropdown';
import RightPanePanel from '../components/RightPanePanel';
import '../index.css';

function HmiScreenContent() {
  const {
    floorId, changeFloor, position, heading, isStuck,
    waypoints, currentWpIndex, currentPath, trail,
    status, isEStop, toggleEStop, battery,
    hmiModalOpen, activeHmiWaypoint, activeOrderId, medicineOrders, triggerHmiStart,
    dynamicObstacles, fromPoint, toPoint, setFromPoint, setToPoint,
  } = useRobot();

  const [pickMode, setPickMode] = useState('to'); // 'from' | 'to' | null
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
    const rc = svg.getBoundingClientRect();
    const clickX = Math.round((e.clientX - rc.left) * (MAP_DIMENSIONS.width / rc.width));
    const clickY = Math.round((e.clientY - rc.top) * (MAP_DIMENSIONS.height / rc.height));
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
            viewBox={`0 0 ${MAP_DIMENSIONS.width} ${MAP_DIMENSIONS.height}`}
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

            {/* Static Obstacles & Numbered Beds 1 to 12 */}
            {floor.obstacles.map(o => (
              <g key={o.id}>
                <rect x={o.x} y={o.y} width={o.w} height={o.h} fill={o.color || '#ffffff'} stroke={o.border || '#ef4444'} strokeWidth={o.strokeWidth || 2} rx={3} />
                {o.num && (
                  <text x={o.x + o.w / 2} y={o.y + o.h / 2} textAnchor="middle" dominantBaseline="middle" fill={o.numColor || '#ef4444'} fontSize={16} fontWeight="900">
                    {o.num}
                  </text>
                )}
              </g>
            ))}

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

            {/* Pharmacy Alert Badge when Medicine Order is Pending */}
            {pharmacyRect && pendingFloorOrders.length > 0 && (
              <g transform={`translate(${pharmacyRect.x + pharmacyRect.w / 2}, ${pharmacyRect.y + 22})`} style={{ pointerEvents: 'none' }}>
                <rect x="-48" y="-11" width="96" height="22" rx="11" fill="#f59e0b" stroke="#002b49" strokeWidth="1.5">
                  <animate attributeName="opacity" values="1;0.65;1" dur="1.4s" repeatCount="indefinite" />
                </rect>
                <text textAnchor="middle" dominantBaseline="middle" fill="#002b49" fontSize="10" fontWeight="900">
                  RX PREP ({pendingFloorOrders.length})
                </text>
              </g>
            )}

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

            {/* SMALLER LIVE BOT MARKER (Radius 9px) */}
            <g transform={`translate(${position.x},${position.y})`}>
              <g transform={`rotate(${heading})`}>
                <path d="M0,0 L50,-25 A55 55 0 0 1 50 25 Z" fill="url(#hmiLidarScan)" />
                <line x1="0" y1="0" x2="16" y2="0" stroke="#00c885" strokeWidth="2" />
              </g>
              <circle r="9" fill="#002b49" stroke={isStuck ? '#ef4444' : statusColor} strokeWidth="2.5" />
              <circle r="3" fill="#00c885" />
              <circle r="14" fill="none" stroke={statusColor} strokeWidth="1.2" opacity="0.7">
                <animate attributeName="r" values="9;16;9" dur="2s" repeatCount="indefinite" />
              </circle>
            </g>
          </svg>
        </div>

        {/* CLEAN TABBED RIGHT PANE (Route / Pharmacy / Schedule) */}
        <RightPanePanel variant="hmi" pickMode={pickMode} setPickMode={setPickMode} />
      </div>

      {/* ── ARRIVED / PHARMACY PICKUP TOUCH MODAL ── */}
      {(hmiModalOpen || status === 'WAITING_HMI_START') && (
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
            border: `4px solid ${isPharmacyPickup ? '#f59e0b' : '#00c885'}`,
            textAlign: 'center',
            color: '#002b49'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: isPharmacyPickup ? 'rgba(245,158,11,0.16)' : 'rgba(0,200,133,0.15)',
              color: isPharmacyPickup ? '#d97706' : '#00c885',
              fontSize: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px auto'
            }}>
              {isPharmacyPickup ? '💊' : '📍'}
            </div>

            <h2 style={{ fontSize: '21px', fontWeight: '800', marginBottom: '6px', color: '#002b49' }}>
              {isPharmacyPickup ? 'PHARMACY PICKUP READY?' : 'ARRIVED AT DESTINATION'}
            </h2>
            <p style={{ fontSize: '15px', fontWeight: '800', color: isPharmacyPickup ? '#d97706' : '#00c885', marginBottom: '12px' }}>
              {isPharmacyPickup
                ? `Load into ${activeOrder?.rack || 'Designated Rack'} → ${activeOrder?.to?.name || 'Patient Bed'}`
                : (activeHmiWaypoint?.name || currentWaypoint?.name || 'Staff Handover Station')}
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
                  {isPharmacyPickup ? `LOAD INTO ${activeOrder.rack.toUpperCase()}:` : `COLLECT FROM ${activeOrder.rack.toUpperCase()}:`}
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
                ? 'Please place the prepared medicines into the designated rack and press below to lock and dispatch to the patient bed.'
                : 'Robot is waiting for hospital staff handover. Press START below once medicines are collected.'}
            </div>

            <button
              onClick={triggerHmiStart}
              style={{
                width: '100%',
                padding: '15px',
                borderRadius: '10px',
                background: isPharmacyPickup ? '#f59e0b' : '#00c885',
                color: '#002b49',
                fontWeight: '900',
                fontSize: '15px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(0,200,133,0.35)'
              }}
            >
              {isPharmacyPickup
                ? `✔ LOADED IN ${activeOrder?.rack || 'RACK'} → DISPATCH`
                : '▶ PRESS START TO RESUME MISSION'}
            </button>
          </div>
        </div>
      )}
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
