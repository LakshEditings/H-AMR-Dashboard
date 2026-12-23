/**
 * AdminDashboard.jsx — Fleet Overview & Live Tracking Console (Port :5000)
 * Image 3 Theme: Light Hospital Canvas + Deep Navy Header/Sidebar + Emerald Accents
 * Real-Time Sync of Localization, Live Robot Position, 3rd Floor Beds 1-12 & Blue Walkways
 */
import React, { useState, useRef } from 'react';
import { RobotProvider, useRobot } from '../context/RobotContext';
import { MAP_DIMENSIONS, FLOORS_DATA } from '../data/mapsData';
import '../index.css';

function AdminDashboardContent() {
  const {
    floorId, changeFloor, position, heading, isStuck, toggleSimulateStuck,
    waypoints, clearWaypoints, currentWpIndex, currentPath, trail,
    status, isEStop, toggleEStop, battery, signalStrength, speed,
    moveWaypointUp, moveWaypointDown, dynamicObstacles, logs
  } = useRobot();

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.ground;

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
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
        boxShadow: '0 2px 10px rgba(0,43,73,0.15)'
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

        {/* Floor Switcher (Ground, 1F, 2F, 3F) */}
        <div style={{ display: 'flex', gap: '6px', background: '#001e34', padding: '4px', borderRadius: '8px', border: '1px solid #00426b' }}>
          {[
            { id: 'ground', label: 'Ground' },
            { id: 'first', label: '1st Floor' },
            { id: 'second', label: '2nd Floor' },
            { id: 'third', label: '3rd Floor (ICU Bed Ward)' },
            { id: 'bitmap', label: 'BIT Map' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => changeFloor(f.id)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '700',
                background: floorId === f.id ? '#00c885' : 'transparent',
                color: floorId === f.id ? '#002b49' : '#cbd5e1',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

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
          {/* Zoom/Pan overlay */}
          <div style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            zIndex: 10,
            display: 'flex',
            gap: '8px',
            background: 'rgba(0, 43, 73, 0.85)',
            padding: '6px 12px',
            borderRadius: '8px',
            color: '#ffffff',
            fontSize: '12px'
          }}>
            <button onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }} style={{ background: '#00c885', border: 'none', color: '#002b49', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>Reset View</button>
            <button onClick={() => setZoom(z => Math.min(3, z + 0.2))} style={{ background: '#00426b', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>+</button>
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.2))} style={{ background: '#00426b', border: 'none', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontWeight: '700', cursor: 'pointer' }}>-</button>
            <span style={{ display: 'flex', alignItems: 'center', marginLeft: '8px', color: '#94a3b8' }}>Live Bot Localization Active</span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_DIMENSIONS.width} ${MAP_DIMENSIONS.height}`}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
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

            {/* SMALLER LIVE BOT MARKER (Radius 9px) */}
            <g transform={`translate(${position.x},${position.y})`}>
              <g transform={`rotate(${heading})`}>
                <path d="M0,0 L50,-25 A55 55 0 0 1 50 25 Z" fill="url(#adminLidarScan)" />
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

        {/* OVERVIEW & MONITORING SIDEBAR (RIGHT) */}
        <div style={{
          width: '350px',
          background: '#002b49',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          padding: '16px',
          gap: '14px',
          overflowY: 'auto'
        }}>

          {/* TELEMETRY READOUT CARD */}
          <div style={{ background: '#001e34', borderRadius: '10px', padding: '14px', border: '1px solid #00426b' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.1em' }}>LIVE BOT TELEMETRY SYNC</span>
              <span style={{ fontSize: '10px', background: 'rgba(0,200,133,0.15)', color: '#00c885', padding: '2px 8px', borderRadius: '12px', fontWeight: '700' }}>LIVE SYNC</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
              <div style={{ background: '#002845', padding: '8px', borderRadius: '6px' }}>
                <div style={{ color: '#94a3b8', fontSize: '10px' }}>CURRENT FLOOR</div>
                <div style={{ fontWeight: '700', color: '#ffffff' }}>{floor.name}</div>
              </div>
              <div style={{ background: '#002845', padding: '8px', borderRadius: '6px' }}>
                <div style={{ color: '#94a3b8', fontSize: '10px' }}>SPEED / HEADING</div>
                <div style={{ fontWeight: '700', color: '#ffffff' }}>{speed.toFixed(2)} m/s ({heading}°)</div>
              </div>
              <div style={{ background: '#002845', padding: '8px', borderRadius: '6px' }}>
                <div style={{ color: '#94a3b8', fontSize: '10px' }}>MAP POSITION</div>
                <div style={{ fontWeight: '700', color: '#00c885', fontFamily: "'JetBrains Mono', monospace" }}>
                  X:{Math.round(position.x)} Y:{Math.round(position.y)}
                </div>
              </div>
              <div style={{ background: '#002845', padding: '8px', borderRadius: '6px' }}>
                <div style={{ color: '#94a3b8', fontSize: '10px' }}>SYSTEM MODE</div>
                <div style={{ fontWeight: '700', color: isStuck ? '#ef4444' : '#00c885' }}>
                  {isStuck ? 'STUCK ALERT' : status}
                </div>
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <button
                onClick={toggleSimulateStuck}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '6px',
                  background: isStuck ? '#00c885' : '#ef4444',
                  color: '#fff',
                  fontWeight: '700',
                  fontSize: '11px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                {isStuck ? '✔ CLEAR STUCK OBSTACLE' : '⚠ SIMULATE STUCK OBSTACLE'}
              </button>
            </div>
          </div>

          {/* WAYPOINTS QUEUE & REORDERING */}
          <div style={{ background: '#001e34', borderRadius: '10px', padding: '14px', border: '1px solid #00426b', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.1em' }}>ACTIVE WAYPOINT QUEUE</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{waypoints.length} Stops</span>
                {waypoints.length > 0 && (
                  <button
                    onClick={clearWaypoints}
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid #ef4444',
                      color: '#ef4444',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {waypoints.map((wp, idx) => {
                const isActive = idx === currentWpIndex;
                return (
                  <div
                    key={wp.id}
                    style={{
                      background: isActive ? 'rgba(0, 200, 133, 0.15)' : '#002845',
                      border: isActive ? '1px solid #00c885' : '1px solid #003a5c',
                      borderRadius: '6px',
                      padding: '8px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: wp.color || (wp.mode === 'Start' ? '#8b5cf6' : '#00c885'),
                        color: '#fff',
                        fontSize: '10px',
                        fontWeight: '800',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {idx + 1}
                      </span>
                      <div>
                        <div style={{ fontWeight: '700', color: '#ffffff' }}>{wp.name}</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                          Mode: <span style={{ color: wp.mode === 'Start' ? '#c084fc' : '#34d399', fontWeight: '700' }}>{wp.mode === 'Start' ? 'Start Button' : `Timer (${wp.waitSec}s)`}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        onClick={() => moveWaypointUp(idx)}
                        disabled={idx === 0}
                        style={{ background: '#00426b', color: '#fff', border: 'none', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', opacity: idx === 0 ? 0.3 : 1 }}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveWaypointDown(idx)}
                        disabled={idx === waypoints.length - 1}
                        style={{ background: '#00426b', color: '#fff', border: 'none', borderRadius: '4px', width: '24px', height: '24px', cursor: 'pointer', opacity: idx === waypoints.length - 1 ? 0.3 : 1 }}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* LOGS */}
          <div style={{ background: '#001e34', borderRadius: '10px', padding: '12px', border: '1px solid #00426b', height: '130px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '10px', fontWeight: '800', color: '#00c885', letterSpacing: '0.1em', marginBottom: '6px' }}>SYSTEM LOGS</div>
            <div style={{ flex: 1, overflowY: 'auto', fontFamily: "'JetBrains Mono', monospace", fontSize: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {(logs || []).slice(0, 15).map((l, idx) => (
                <div key={l?.id ? `${l.id}-${idx}` : idx} style={{ color: l?.type === 'danger' ? '#ef4444' : l?.type === 'warning' ? '#f59e0b' : l?.type === 'success' ? '#00c885' : '#cbd5e1' }}>
                  [{l?.ts || '00:00:00'}] {l?.text || ''}
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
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
