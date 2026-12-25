import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Radar, Camera, Link2 } from 'lucide-react';
import {
  buildFloorSegments,
  castRay,
  LIDAR_MAX_RANGE_M,
  LIDAR_MAX_RANGE_PX,
  pxToCm,
  pxToMeters,
} from '../utils/sensorSim';

function depthToColor(norm) {
  // 0 (very close) -> bright red/orange -> yellow -> cyan -> deep blue (far)
  const t = Math.max(0, Math.min(1, norm));
  let r, g, b;
  if (t < 0.25) {
    const k = t / 0.25;
    r = 239;
    g = Math.round(68 + k * 140);
    b = Math.round(48 * (1 - k));
  } else if (t < 0.5) {
    const k = (t - 0.25) / 0.25;
    r = Math.round(239 - k * 185);
    g = Math.round(208 + k * 15);
    b = Math.round(k * 120);
  } else if (t < 0.75) {
    const k = (t - 0.5) / 0.25;
    r = Math.round(54 - k * 40);
    g = Math.round(223 - k * 90);
    b = Math.round(120 + k * 120);
  } else {
    const k = (t - 0.75) / 0.25;
    r = Math.round(14 - k * 10);
    g = Math.round(133 - k * 95);
    b = Math.round(240 - k * 130);
  }
  return `rgb(${r},${g},${b})`;
}

export default function VisualSensorPane({ floor, position, heading, dynamicObstacles = [] }) {
  const lidarCanvasRef = useRef(null);
  const depthCanvasRef = useRef(null);
  const sweepRef = useRef(0);
  const [camMode, setCamMode] = useState('depth'); // 'depth' | 'rgbd' | 'stream'
  const [streamUrl, setStreamUrl] = useState('');
  const [streamError, setStreamError] = useState(false);

  const [lidarStats, setLidarStats] = useState({ front: 0, right: 0, rear: 0, left: 0, hits: 0 });
  const [centerDepthM, setCenterDepthM] = useState('—');

  const segments = useMemo(() => buildFloorSegments(floor), [floor]);

  // Keep latest robot pose in ref for smooth 60fps/15fps animation without re-subscribing
  const poseRef = useRef({ position, heading, dynamicObstacles, segments });
  poseRef.current = { position, heading, dynamicObstacles, segments };

  // ── TOP HALF: LIVE 360° LIDAR DATA MAP ──
  useEffect(() => {
    let rafId;
    let lastDraw = 0;

    const render = (ts) => {
      rafId = requestAnimationFrame(render);
      if (ts - lastDraw < 65) return; // ~15 Hz smooth LiDAR update
      lastDraw = ts;

      const canvas = lidarCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) - 18;

      const { position: pos, heading: hdg, dynamicObstacles: dyn, segments: segs } = poseRef.current;
      const baseRad = (hdg * Math.PI) / 180;
      sweepRef.current = (sweepRef.current + 0.22) % (Math.PI * 2);

      // Background
      ctx.fillStyle = '#02121f';
      ctx.fillRect(0, 0, w, h);

      // Polar range rings (2m, 4m, 6m, 8m)
      ctx.strokeStyle = 'rgba(0, 200, 133, 0.16)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const rr = (radius * i) / 4;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.font = '9px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${i * 2}m`, cx + 3, cy - rr + 9);
      }

      // Crosshair axes
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      // Rotating sweep wedge
      const sw = sweepRef.current - Math.PI / 2;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
      grad.addColorStop(0, 'rgba(0, 200, 133, 0.22)');
      grad.addColorStop(1, 'rgba(0, 200, 133, 0.02)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, sw - 0.55, sw);
      ctx.closePath();
      ctx.fill();

      // Cast 120 rays around the bot (robot-relative: 0° = UP / Front)
      const numRays = 120;
      let hitCount = 0;
      let frontPx = LIDAR_MAX_RANGE_PX;
      let rightPx = LIDAR_MAX_RANGE_PX;
      let rearPx = LIDAR_MAX_RANGE_PX;
      let leftPx = LIDAR_MAX_RANGE_PX;

      for (let i = 0; i < numRays; i++) {
        const relDeg = (i * 360) / numRays; // 0 = front, 90 = right, 180 = rear, 270 = left
        const relRad = (relDeg * Math.PI) / 180;
        const worldRad = baseRad + relRad;
        const res = castRay(pos.x, pos.y, worldRad, segs, dyn, LIDAR_MAX_RANGE_PX);

        if (relDeg <= 15 || relDeg >= 345) frontPx = Math.min(frontPx, res.distPx);
        else if (relDeg >= 75 && relDeg <= 105) rightPx = Math.min(rightPx, res.distPx);
        else if (relDeg >= 165 && relDeg <= 195) rearPx = Math.min(rearPx, res.distPx);
        else if (relDeg >= 255 && relDeg <= 285) leftPx = Math.min(leftPx, res.distPx);

        if (res.hit) {
          hitCount++;
          const rNorm = res.distPx / LIDAR_MAX_RANGE_PX;
          const pr = rNorm * radius;
          // Draw front UP (-PI/2)
          const drawAngle = relRad - Math.PI / 2;
          const px = cx + Math.cos(drawAngle) * pr;
          const py = cy + Math.sin(drawAngle) * pr;

          ctx.fillStyle =
            res.kind === 'dynamic'
              ? '#ef4444'
              : res.kind === 'bed'
                ? '#38bdf8'
                : res.distPx < 25
                  ? '#f59e0b'
                  : '#00c885';
          ctx.beginPath();
          ctx.arc(px, py, res.kind === 'dynamic' ? 2.8 : 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Direction labels
      ctx.fillStyle = '#00c885';
      ctx.font = 'bold 9.5px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('F', cx, cy - radius - 4);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('B', cx, cy + radius + 11);
      ctx.textAlign = 'left';
      ctx.fillText('R', cx + radius + 5, cy + 3);
      ctx.textAlign = 'right';
      ctx.fillText('L', cx - radius - 5, cy + 3);

      // Center bot icon (41x38 cm indicator)
      ctx.fillStyle = '#002b49';
      ctx.strokeStyle = '#00c885';
      ctx.lineWidth = 1.8;
      ctx.fillRect(cx - 5, cy - 5.5, 10, 11);
      ctx.strokeRect(cx - 5, cy - 5.5, 10, 11);

      setLidarStats({
        front: pxToCm(frontPx),
        right: pxToCm(rightPx),
        rear: pxToCm(rearPx),
        left: pxToCm(leftPx),
        hits: hitCount,
      });
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // ── BOTTOM HALF: DEPTH CAMERA LIVE STREAM (Simulated FOV or Live URL) ──
  useEffect(() => {
    if (camMode === 'stream') return;
    let rafId;
    let lastDraw = 0;

    const render = (ts) => {
      rafId = requestAnimationFrame(render);
      if (ts - lastDraw < 75) return;
      lastDraw = ts;

      const canvas = depthCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const horizon = h * 0.5;

      const { position: pos, heading: hdg, dynamicObstacles: dyn, segments: segs } = poseRef.current;
      const baseRad = (hdg * Math.PI) / 180;
      const fovRad = (62 * Math.PI) / 180;
      const cols = 80;
      const sliceW = w / cols;

      // Sky / ceiling & floor gradient
      if (camMode === 'depth') {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#071c45');
        bgGrad.addColorStop(0.48, '#0c3b6e');
        bgGrad.addColorStop(0.52, '#1e6e8f');
        bgGrad.addColorStop(1, '#c2410c');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
      } else {
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, horizon);
        ceilGrad.addColorStop(0, '#0b1e33');
        ceilGrad.addColorStop(1, '#1a3652');
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, w, horizon);

        const flrGrad = ctx.createLinearGradient(0, horizon, 0, h);
        flrGrad.addColorStop(0, '#1e293b');
        flrGrad.addColorStop(1, '#334155');
        ctx.fillStyle = flrGrad;
        ctx.fillRect(0, horizon, w, h - horizon);
      }

      let midDist = LIDAR_MAX_RANGE_PX;

      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1) - 0.5; // -0.5 .. +0.5
        const rayAngle = baseRad + u * fovRad;
        const res = castRay(pos.x, pos.y, rayAngle, segs, dyn, LIDAR_MAX_RANGE_PX);
        // Fisheye correction
        const corrected = Math.max(8, res.distPx * Math.cos(u * fovRad));
        if (c === Math.floor(cols / 2)) midDist = corrected;

        const norm = Math.min(1, corrected / LIDAR_MAX_RANGE_PX);
        const wallH = Math.min(h * 0.96, (h * 0.65) / (norm * 5.2 + 0.35));
        const yTop = horizon - wallH / 2;

        if (camMode === 'depth') {
          ctx.fillStyle = depthToColor(norm);
        } else {
          const shade = Math.max(0.2, 1 - norm * 0.8);
          if (res.kind === 'dynamic') {
            ctx.fillStyle = `rgba(239, 68, 68, ${shade})`;
          } else if (res.kind === 'bed') {
            ctx.fillStyle = `rgba(56, 189, 248, ${shade})`;
          } else {
            const v = Math.round(215 * shade);
            ctx.fillStyle = `rgb(${Math.round(v * 0.82)}, ${Math.round(v * 0.92)}, ${v})`;
          }
        }
        ctx.fillRect(c * sliceW, yTop, sliceW + 0.8, wallH);
      }

      // Subtle center crosshair
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 8, h / 2);
      ctx.lineTo(w / 2 + 8, h / 2);
      ctx.moveTo(w / 2, h / 2 - 8);
      ctx.lineTo(w / 2, h / 2 + 8);
      ctx.stroke();

      // Depth color scale bar (right side)
      if (camMode === 'depth') {
        for (let y = 12; y < h - 12; y += 2) {
          const t = (y - 12) / (h - 24);
          ctx.fillStyle = depthToColor(1 - t);
          ctx.fillRect(w - 9, y, 5, 2.5);
        }
      }

      setCenterDepthM(pxToMeters(midDist).toFixed(2));
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [camMode]);

  const warnColor = (cm) => (cm < 45 ? '#ef4444' : cm < 90 ? '#f59e0b' : '#00c885');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0 }}>
      {/* ── TOP HALF (50%): LIVE LIDAR VALUES DATA MAP ── */}
      <div
        style={{
          flex: 1,
          minHeight: '215px',
          background: '#001e34',
          borderRadius: '10px',
          border: '1px solid #00426b',
          padding: '9px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', fontWeight: '800', color: '#00c885', letterSpacing: '0.08em' }}>
            <Radar size={13} /> LIDAR DATA MAP
          </span>
          <span style={{ fontSize: '9px', color: '#94a3b8', fontFamily: "'JetBrains Mono', monospace" }}>
            YDLIDAR X2 • {LIDAR_MAX_RANGE_M}m • {lidarStats.hits} pts
          </span>
        </div>

        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#02121f', borderRadius: '8px', overflow: 'hidden' }}>
          <canvas
            ref={lidarCanvasRef}
            width={280}
            height={200}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        </div>

        {/* Live 4-Way Clearance Readout */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', fontFamily: "'JetBrains Mono', monospace" }}>
          {[
            { label: 'FRONT', val: lidarStats.front },
            { label: 'LEFT', val: lidarStats.left },
            { label: 'RIGHT', val: lidarStats.right },
            { label: 'REAR', val: lidarStats.rear },
          ].map(d => (
            <div
              key={d.label}
              style={{
                background: '#002845',
                borderRadius: '5px',
                padding: '3px 4px',
                textAlign: 'center',
                border: `1px solid ${d.val < 45 ? 'rgba(239,68,68,0.6)' : '#003a5c'}`,
              }}
            >
              <div style={{ fontSize: '8px', color: '#94a3b8', fontWeight: '700' }}>{d.label}</div>
              <div style={{ fontSize: '10.5px', fontWeight: '800', color: warnColor(d.val) }}>
                {d.val}cm
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── BOTTOM HALF (50%): DEPTH CAMERA LIVE STREAM ── */}
      <div
        style={{
          flex: 1,
          minHeight: '195px',
          background: '#001e34',
          borderRadius: '10px',
          border: '1px solid #00426b',
          padding: '9px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', fontWeight: '800', color: '#38bdf8', letterSpacing: '0.08em' }}>
            <Camera size={13} /> DEPTH CAMERA
          </span>
          <div style={{ display: 'flex', gap: '3px', background: '#002845', padding: '2px', borderRadius: '5px' }}>
            {[
              { id: 'depth', label: 'Depth' },
              { id: 'rgbd', label: 'RGB-D' },
              { id: 'stream', label: 'URL' },
            ].map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setCamMode(m.id);
                  setStreamError(false);
                }}
                style={{
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '9px',
                  fontWeight: '800',
                  background: camMode === m.id ? '#38bdf8' : 'transparent',
                  color: camMode === m.id ? '#002b49' : '#94a3b8',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0, position: 'relative', background: '#02121f', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {camMode === 'stream' ? (
            streamUrl && !streamError ? (
              <img
                src={streamUrl}
                alt="Live Depth Camera Stream"
                onError={() => setStreamError(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ padding: '12px', textAlign: 'center', width: '100%' }}>
                <Link2 size={20} color="#38bdf8" style={{ marginBottom: '4px' }} />
                <div style={{ fontSize: '10.5px', color: '#cbd5e1', fontWeight: '700', marginBottom: '6px' }}>
                  {streamError ? 'Stream unreachable — check URL' : 'Connect RPi Camera Stream'}
                </div>
                <input
                  type="text"
                  value={streamUrl}
                  onChange={e => {
                    setStreamUrl(e.target.value);
                    setStreamError(false);
                  }}
                  placeholder="http://<rpi-ip>:8080/video_feed"
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '5px',
                    background: '#001e34',
                    border: '1px solid #00426b',
                    color: '#ffffff',
                    fontSize: '10px',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                />
              </div>
            )
          ) : (
            <>
              <canvas
                ref={depthCanvasRef}
                width={300}
                height={155}
                style={{ width: '100%', height: '100%', display: 'block' }}
              />
              <div style={{
                position: 'absolute',
                top: '6px',
                left: '6px',
                background: 'rgba(0, 18, 34, 0.78)',
                color: '#38bdf8',
                fontSize: '9px',
                fontWeight: '800',
                padding: '2px 6px',
                borderRadius: '4px',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                SIM • 62° FOV
              </div>
              <div style={{
                position: 'absolute',
                bottom: '6px',
                left: '6px',
                background: 'rgba(0, 18, 34, 0.78)',
                color: '#ffffff',
                fontSize: '9.5px',
                fontWeight: '800',
                padding: '2px 7px',
                borderRadius: '4px',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                Center: <span style={{ color: '#00c885' }}>{centerDepthM} m</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
