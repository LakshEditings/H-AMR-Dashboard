import React from 'react';
import { PIXELS_PER_FOOT } from '../data/mapsData';

// Outer 1-ft ruler lines & subtle 1-ft interior grid calibrated to 8ft x 4ft bed = 80x40 px
export default function MapRulerOverlay() {
  const left = 20;
  const top = 20;
  const right = 980;
  const bottom = 480;
  const widthFt = Math.round((right - left) / PIXELS_PER_FOOT);   // 96 ft
  const heightFt = Math.round((bottom - top) / PIXELS_PER_FOOT);  // 46 ft

  const xTicks = [];
  for (let ft = 0; ft <= widthFt; ft++) {
    xTicks.push(ft);
  }
  const yTicks = [];
  for (let ft = 0; ft <= heightFt; ft++) {
    yTicks.push(ft);
  }

  return (
    <g style={{ pointerEvents: 'none', userSelect: 'none' }}>
      {/* Subtle 1-ft interior grid lines */}
      {xTicks.map(ft => {
        if (ft === 0 || ft === widthFt) return null;
        const x = left + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        return (
          <line
            key={`gx-${ft}`}
            x1={x}
            y1={top}
            x2={x}
            y2={bottom}
            stroke={isMajor ? 'rgba(0, 43, 73, 0.10)' : 'rgba(100, 116, 139, 0.055)'}
            strokeWidth={isMajor ? 0.9 : 0.5}
          />
        );
      })}
      {yTicks.map(ft => {
        if (ft === 0 || ft === heightFt) return null;
        const y = top + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        return (
          <line
            key={`gy-${ft}`}
            x1={left}
            y1={y}
            x2={right}
            y2={y}
            stroke={isMajor ? 'rgba(0, 43, 73, 0.10)' : 'rgba(100, 116, 139, 0.055)'}
            strokeWidth={isMajor ? 0.9 : 0.5}
          />
        );
      })}

      {/* Top outer ruler strip — tick every 1 ft, label every 5 ft */}
      {xTicks.map(ft => {
        const x = left + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        const isMid = ft % 5 === 0;
        const tickLen = isMajor ? 9 : isMid ? 6 : 3.5;
        return (
          <g key={`tx-${ft}`}>
            <line
              x1={x}
              y1={top - tickLen}
              x2={x}
              y2={top}
              stroke={isMajor ? '#002b49' : isMid ? '#334155' : '#64748b'}
              strokeWidth={isMajor ? 1.2 : 0.7}
            />
            {isMid && (
              <text
                x={x}
                y={top - 11}
                textAnchor="middle"
                fill={isMajor ? '#002b49' : '#64748b'}
                fontSize={isMajor ? 7.5 : 6.5}
                fontWeight={isMajor ? '800' : '600'}
                fontFamily="JetBrains Mono, monospace"
              >
                {ft}ft
              </text>
            )}
          </g>
        );
      })}

      {/* Bottom outer ruler ticks (1 ft spacing) */}
      {xTicks.map(ft => {
        const x = left + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        const isMid = ft % 5 === 0;
        const tickLen = isMajor ? 8 : isMid ? 5.5 : 3;
        return (
          <line
            key={`bx-${ft}`}
            x1={x}
            y1={bottom}
            x2={x}
            y2={bottom + tickLen}
            stroke={isMajor ? '#002b49' : isMid ? '#334155' : '#64748b'}
            strokeWidth={isMajor ? 1.1 : 0.65}
          />
        );
      })}

      {/* Left outer ruler strip — tick every 1 ft, label every 5 ft */}
      {yTicks.map(ft => {
        const y = top + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        const isMid = ft % 5 === 0;
        const tickLen = isMajor ? 9 : isMid ? 6 : 3.5;
        return (
          <g key={`ly-${ft}`}>
            <line
              x1={left - tickLen}
              y1={y}
              x2={left}
              y2={y}
              stroke={isMajor ? '#002b49' : isMid ? '#334155' : '#64748b'}
              strokeWidth={isMajor ? 1.2 : 0.7}
            />
            {isMid && (
              <text
                x={left - 11}
                y={y + 2.5}
                textAnchor="end"
                fill={isMajor ? '#002b49' : '#64748b'}
                fontSize={isMajor ? 7 : 6}
                fontWeight={isMajor ? '800' : '600'}
                fontFamily="JetBrains Mono, monospace"
              >
                {ft}
              </text>
            )}
          </g>
        );
      })}

      {/* Right outer ruler ticks (1 ft spacing) */}
      {yTicks.map(ft => {
        const y = top + ft * PIXELS_PER_FOOT;
        const isMajor = ft % 10 === 0;
        const isMid = ft % 5 === 0;
        const tickLen = isMajor ? 8 : isMid ? 5.5 : 3;
        return (
          <line
            key={`ry-${ft}`}
            x1={right}
            y1={y}
            x2={right + tickLen}
            y2={y}
            stroke={isMajor ? '#002b49' : isMid ? '#334155' : '#64748b'}
            strokeWidth={isMajor ? 1.1 : 0.65}
          />
        );
      })}

      {/* Bottom Scale Legend */}
      <text
        x={right}
        y={bottom + 16}
        textAnchor="end"
        fill="#475569"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        {widthFt}ft × {heightFt}ft • 1 tick = 1 ft • Bed = 8×4 ft • Bot = 41×38 cm
      </text>
    </g>
  );
}
