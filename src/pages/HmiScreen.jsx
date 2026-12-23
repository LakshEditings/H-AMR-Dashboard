/**
 * HmiScreen.jsx — On-Bot Embedded HMI Console (Port :5001)
 * Image 3 Theme: Light Hospital Canvas + Deep Navy Header/Sidebar + Emerald Accents
 * Real-Time Localization Sync with Admin (:5000), 3rd Floor Beds 1-12 & Blue Walkways, Tap-to-Add Waypoints
 */
import React, { useState, useRef } from 'react';
import { RobotProvider, useRobot } from '../context/RobotContext';
import { MAP_DIMENSIONS, FLOORS_DATA } from '../data/mapsData';
import '../index.css';

function HmiScreenContent() {
  const {
    floorId, changeFloor, position, heading, isStuck,
    waypoints, addWaypoint, removeWaypoint, clearWaypoints, updateWaypoint,
    currentWpIndex, currentPath, trail,
    status, isEStop, toggleEStop, battery, speed,
    compartmentLocked, setCompartmentLocked,
    sanitationMode, setSanitationMode,
    startMission, stopMission,
    hmiModalOpen, activeHmiWaypoint, triggerHmiStart,
    dynamicObstacles
  } = useRobot();

  const [pinMode, setPinMode] = useState('Timer');
  const [pinSec, setPinSec] = useState(3);
  const svgRef = useRef(null);

  const floor = FLOORS_DATA[floorId] || FLOORS_DATA.ground;
  const currentWaypoint = waypoints[currentWpIndex] || waypoints[0];
  const statusColor = isEStop ? '#ef4444' : isStuck ? '#ef4444' : status === 'NAVIGATING' ? '#0099cc' : '#00c885';

  const handleMapClick = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rc = svg.getBoundingClientRect();
    const sx = MAP_DIMENSIONS.width / rc.width;
    const sy = MAP_DIMENSIONS.height / rc.height;
    const clickX = Math.round((e.clientX - rc.left) * sx);
    const clickY = Math.round((e.clientY - rc.top) * sy);

    addWaypoint({
      x: clickX,
      y: clickY,
      name: `Stop ${waypoints.length + 1}`,
      floorId,
      mode: pinMode,
      waitSec: Number(pinSec) || 3
    });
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
        boxShadow: '0 2px 10px rgba(0,43,73,0.15)'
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

        {/* Floor Selection Touch Buttons */}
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
                padding: '8px 14px',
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
          
          {/* Top Hint Overlay */}
          <div style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            zIndex: 10,
            background: 'rgba(0, 43, 73, 0.9)',
            color: '#ffffff',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span style={{ fontWeight: '700', color: '#00c885' }}>📍 TAP MAP TO ADD WAYPOINT</span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ color: '#94a3b8' }}>Mode:</span>
              <button
                onClick={() => setPinMode('Timer')}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '11px',
                  fontWeight: '700',
                  background: pinMode === 'Timer' ? '#00c885' : '#003859',
                  color: pinMode === 'Timer' ? '#002b49' : '#fff',
                  cursor: 'pointer'
                }}
              >
                Timer (sec)
              </button>
              <button
                onClick={() => setPinMode('Start')}
                style={{
                  padding: '3px 8px',
                  borderRadius: '4px',
                  border: 'none',
                  fontSize: '11px',
                  fontWeight: '700',
                  background: pinMode === 'Start' ? '#8b5cf6' : '#003859',
                  color: '#fff',
                  cursor: 'pointer'
                }}
              >
                Start Button
              </button>
              <span style={{ color: '#94a3b8', marginLeft: '4px' }}>Wait (s):</span>
              <input
                type="number"
                value={pinSec}
                onChange={e => setPinSec(e.target.value)}
                style={{ width: '40px', padding: '2px 4px', borderRadius: '4px', border: '1px solid #00426b', background: '#001e34', color: '#00c885', fontSize: '11px', textAlign: 'center' }}
              />
            </div>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_DIMENSIONS.width} ${MAP_DIMENSIONS.height}`}
            style={{ width: '100%', height: '100%', display: 'block', cursor: 'pointer' }}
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

        {/* SIDEBAR QUEUE & TOUCH CONTROLS */}
        <div style={{
          width: '380px',
          background: '#002b49',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          padding: '18px',
          gap: '14px',
          overflowY: 'auto'
        }}>

          {/* CURRENT DESTINATION CARD */}
          <div style={{ background: '#001e34', borderRadius: '12px', padding: '14px', border: '1px solid #00426b' }}>
            <div style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.1em', marginBottom: '4px' }}>
              CURRENT MISSION TARGET
            </div>
            <div style={{ fontSize: '17px', fontWeight: '800', color: '#ffffff', marginBottom: '2px' }}>
              {currentWaypoint ? currentWaypoint.name : 'Docking Station'}
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8' }}>
              Stop #{currentWpIndex + 1} of {waypoints.length} • Mode: <strong style={{ color: currentWaypoint?.mode === 'Start' ? '#c084fc' : '#00c885' }}>{currentWaypoint?.mode === 'Start' ? 'Start Button' : `Timer (${currentWaypoint?.waitSec || 0}s)`}</strong>
            </div>
          </div>

          {/* WAYPOINTS LIST & CONFIGURATION */}
          <div style={{ background: '#001e34', borderRadius: '12px', padding: '14px', border: '1px solid #00426b', flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#00c885', letterSpacing: '0.1em' }}>CONFIGURE WAYPOINTS</span>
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

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {waypoints.map((wp, idx) => (
                <div
                  key={wp.id}
                  style={{
                    background: idx === currentWpIndex ? 'rgba(0,200,133,0.15)' : '#002845',
                    border: idx === currentWpIndex ? '1px solid #00c885' : '1px solid #003a5c',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: wp.color || (wp.mode === 'Start' ? '#8b5cf6' : '#00c885'),
                        color: '#fff',
                        fontSize: '11px',
                        fontWeight: '800',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {idx + 1}
                      </span>
                      <strong style={{ fontSize: '13px', color: '#ffffff' }}>{wp.name}</strong>
                    </div>

                    <button
                      onClick={() => removeWaypoint(wp.id)}
                      style={{ background: 'transparent', border: 'none', color: '#ef4444', fontWeight: '800', fontSize: '14px', cursor: 'pointer' }}
                      title="Delete Waypoint"
                    >
                      ✕
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '11px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        onClick={() => updateWaypoint(wp.id, { mode: 'Timer' })}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: 'none',
                          fontSize: '10px',
                          fontWeight: '700',
                          background: wp.mode === 'Timer' ? '#00c885' : '#001e34',
                          color: wp.mode === 'Timer' ? '#002b49' : '#cbd5e1',
                          cursor: 'pointer'
                        }}
                      >
                        ⏱ Timer (sec)
                      </button>
                      <button
                        onClick={() => updateWaypoint(wp.id, { mode: 'Start' })}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: 'none',
                          fontSize: '10px',
                          fontWeight: '700',
                          background: wp.mode === 'Start' ? '#8b5cf6' : '#001e34',
                          color: '#fff',
                          cursor: 'pointer'
                        }}
                      >
                        ▶ Start Button
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#94a3b8' }}>
                      <span>Sec:</span>
                      <input
                        type="number"
                        value={wp.waitSec}
                        onChange={e => updateWaypoint(wp.id, { waitSec: Number(e.target.value) || 0 })}
                        style={{
                          width: '36px',
                          padding: '2px',
                          borderRadius: '4px',
                          border: '1px solid #00426b',
                          background: '#001e34',
                          color: '#00c885',
                          fontSize: '11px',
                          textAlign: 'center'
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={startMission}
              style={{
                padding: '14px',
                borderRadius: '10px',
                background: '#00c885',
                color: '#002b49',
                fontWeight: '900',
                fontSize: '15px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0,200,133,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <span>🚚</span> START / DISPATCH MISSION
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                onClick={() => setCompartmentLocked(!compartmentLocked)}
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  background: compartmentLocked ? '#003859' : '#f59e0b',
                  color: '#ffffff',
                  fontWeight: '700',
                  fontSize: '12px',
                  border: '1px solid #004e7c',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>{compartmentLocked ? '🔒 Locked' : '🔓 Unlocked'}</span>
              </button>

              <button
                onClick={() => setSanitationMode(sanitationMode === 'OFF' ? 'MIST' : 'OFF')}
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  background: sanitationMode !== 'OFF' ? '#8b5cf6' : '#002640',
                  color: '#ffffff',
                  fontWeight: '700',
                  fontSize: '12px',
                  border: sanitationMode !== 'OFF' ? '1px solid #c084fc' : '1px solid #00426b',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>🧪 {sanitationMode !== 'OFF' ? 'Sanitation ON' : 'Sanitation OFF'}</span>
              </button>
            </div>
          </div>

          <button
            onClick={toggleEStop}
            style={{
              padding: '14px',
              borderRadius: '10px',
              background: isEStop ? '#00c885' : '#ef4444',
              color: '#ffffff',
              fontWeight: '900',
              fontSize: '14px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: isEStop ? '0 0 16px rgba(0,200,133,0.4)' : '0 0 16px rgba(239,68,68,0.4)'
            }}
          >
            {isEStop ? '✔ RESUME BOT' : '🛑 EMERGENCY STOP'}
          </button>
        </div>
      </div>

      {/* ── ARRIVED TOUCH MODAL ── */}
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
            border: '4px solid #00c885',
            textAlign: 'center',
            color: '#002b49'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'rgba(0,200,133,0.15)',
              color: '#00c885',
              fontSize: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px auto'
            }}>
              📍
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '6px', color: '#002b49' }}>
              ARRIVED AT DESTINATION
            </h2>
            <p style={{ fontSize: '16px', fontWeight: '800', color: '#00c885', marginBottom: '14px' }}>
              {activeHmiWaypoint?.name || currentWaypoint?.name || 'Staff Handover Station'}
            </p>

            <div style={{
              background: '#f4f8fb',
              padding: '12px 14px',
              borderRadius: '10px',
              fontSize: '13px',
              color: '#475569',
              marginBottom: '20px',
              border: '1px solid #d0dce5'
            }}>
              Robot is waiting for hospital staff handover. Please place or collect medicines/reports and press the <strong>START</strong> button below to authorize the next leg of navigation.
            </div>

            <button
              onClick={triggerHmiStart}
              style={{
                width: '100%',
                padding: '16px',
                borderRadius: '10px',
                background: '#00c885',
                color: '#002b49',
                fontWeight: '900',
                fontSize: '16px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 16px rgba(0,200,133,0.4)'
              }}
            >
              ▶ PRESS START TO RESUME MISSION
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
