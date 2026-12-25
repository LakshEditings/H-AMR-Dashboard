import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, X, Download, Trash2, Battery, MapPin } from 'lucide-react';
import { getTaskMeta } from '../utils/floorHelpers';

function getTodayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateLabel(iso) {
  if (!iso) return 'Unknown';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function MovementHistoryModal({ open, onClose, history = [], onClear }) {
  const [selectedDate, setSelectedDate] = useState(getTodayIso());

  useEffect(() => {
    if (!open) return;
    const available = Array.from(new Set(history.map(h => h.date))).sort().reverse();
    const today = getTodayIso();
    if (available.includes(today)) {
      setSelectedDate(today);
    } else if (available.length > 0) {
      setSelectedDate(available[0]);
    } else {
      setSelectedDate('all');
    }
  }, [open, history.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const dates = useMemo(() => {
    const map = new Map();
    for (const h of history) {
      if (!h.date) continue;
      map.set(h.date, (map.get(h.date) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [history]);

  const filtered = useMemo(() => {
    if (selectedDate === 'all') return history;
    return history.filter(h => h.date === selectedDate);
  }, [history, selectedDate]);

  if (!open) return null;

  const handleExportCsv = () => {
    const header = ['Date', 'Time', 'Map', 'Location', 'Event', 'Type', 'Charge (%)'];
    const rows = filtered.map(h => [
      h.date || '',
      h.time || '',
      h.floorName || '',
      `"${(h.location || '').replace(/"/g, '""')}"`,
      `"${(h.event || '').replace(/"/g, '""')}"`,
      h.taskType || 'system',
      h.battery ?? '',
    ]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hamr-movement-log-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chargeColor = (bat) => (bat <= 20 ? '#ef4444' : bat <= 50 ? '#f59e0b' : '#00c885');

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 15, 28, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '880px',
          height: '78vh',
          maxHeight: '640px',
          background: '#002b49',
          color: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #00426b',
          borderTop: '4px solid #00c885',
          boxShadow: '0 28px 70px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: "'Outfit', sans-serif",
        }}
      >
        {/* Popup Header */}
        <div style={{
          padding: '15px 18px',
          borderBottom: '1px solid #00426b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '9px',
              background: 'rgba(0, 200, 133, 0.16)',
              border: '1px solid rgba(0, 200, 133, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Calendar size={18} color="#00c885" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>
                Robot Movement &amp; Battery History
              </h2>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                {filtered.length} recorded event{filtered.length === 1 ? '' : 's'}
                {selectedDate !== 'all' ? ` on ${formatDateLabel(selectedDate)}` : ' across all dates'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              value={selectedDate === 'all' ? '' : selectedDate}
              onChange={e => setSelectedDate(e.target.value || 'all')}
              style={{
                padding: '6px 9px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '11.5px',
                colorScheme: 'dark',
              }}
            />
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#38bdf8',
                fontSize: '11.5px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Download size={13} /> CSV
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={history.length === 0}
              style={{
                padding: '6px 10px',
                borderRadius: '7px',
                background: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#fca5a5',
                fontSize: '11.5px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Trash2 size={13} /> Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: '#001e34',
                color: '#cbd5e1',
                border: '1px solid #00426b',
                borderRadius: '7px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body: Date Sidebar + Log Table */}
        <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
          {/* Dates list */}
          <div style={{
            width: '180px',
            background: '#001e34',
            borderRight: '1px solid #00426b',
            padding: '10px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
            flexShrink: 0,
          }}>
            <button
              type="button"
              onClick={() => setSelectedDate('all')}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '8px 10px',
                borderRadius: '7px',
                background: selectedDate === 'all' ? '#00c885' : 'transparent',
                color: selectedDate === 'all' ? '#002b49' : '#cbd5e1',
                fontSize: '12px',
                fontWeight: '800',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>All Dates</span>
              <span style={{ fontSize: '10px', opacity: 0.85 }}>{history.length}</span>
            </button>

            {dates.length === 0 ? (
              <div style={{ fontSize: '11px', color: '#64748b', padding: '10px 6px' }}>
                No dates logged yet.
              </div>
            ) : (
              dates.map(([dateStr, count]) => {
                const active = selectedDate === dateStr;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: '7px',
                      background: active ? '#00c885' : '#002845',
                      color: active ? '#002b49' : '#e2e8f0',
                      border: `1px solid ${active ? '#00c885' : '#003a5c'}`,
                      fontSize: '11.5px',
                      fontWeight: '700',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>{formatDateLabel(dateStr)}</span>
                    <span style={{
                      fontSize: '9.5px',
                      fontWeight: '800',
                      padding: '1px 6px',
                      borderRadius: '10px',
                      background: active ? 'rgba(0,43,73,0.18)' : '#001e34',
                      color: active ? '#002b49' : '#00c885',
                    }}>
                      {count}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Tabular Movement & Battery Track */}
          <div style={{ flex: 1, overflow: 'auto', background: '#021524' }}>
            {filtered.length === 0 ? (
              <div style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b',
                gap: '8px',
                padding: '24px',
                textAlign: 'center',
              }}>
                <MapPin size={28} color="#00426b" />
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#94a3b8' }}>
                  No movement logs for this date
                </div>
                <div style={{ fontSize: '12px' }}>
                  As the robot moves between locations, every stop and battery level is recorded here.
                </div>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{
                    position: 'sticky',
                    top: 0,
                    background: '#001e34',
                    color: '#94a3b8',
                    fontSize: '10.5px',
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    zIndex: 2,
                  }}>
                    <th style={{ padding: '10px 12px', textAlign: 'left', borderBottom: '1px solid #00426b' }}>Date &amp; Time</th>
                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '1px solid #00426b' }}>Map</th>
                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '1px solid #00426b' }}>Location</th>
                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '1px solid #00426b' }}>Movement / Event</th>
                    <th style={{ padding: '10px 10px', textAlign: 'left', borderBottom: '1px solid #00426b' }}>Type</th>
                    <th style={{ padding: '10px 12px', textAlign: 'right', borderBottom: '1px solid #00426b' }}>Charge</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row, idx) => {
                    const isTask = ['medicine', 'report', 'sample'].includes(row.taskType);
                    const tMeta = isTask ? getTaskMeta(row.taskType) : null;
                    const bat = typeof row.battery === 'number' ? row.battery : 0;
                    const bColor = chargeColor(bat);
                    return (
                      <tr
                        key={row.id || idx}
                        style={{
                          background: idx % 2 === 0 ? 'rgba(0, 43, 73, 0.28)' : 'transparent',
                          borderBottom: '1px solid rgba(0, 66, 107, 0.45)',
                        }}
                      >
                        <td style={{ padding: '9px 12px', whiteSpace: 'nowrap', fontFamily: "'JetBrains Mono', monospace", fontSize: '11px', color: '#cbd5e1' }}>
                          <div>{formatDateLabel(row.date)}</div>
                          <div style={{ fontSize: '10px', color: '#64748b' }}>{row.time}</div>
                        </td>
                        <td style={{ padding: '9px 10px', color: '#e2e8f0', fontWeight: '600', whiteSpace: 'nowrap' }}>
                          {row.floorName || '—'}
                        </td>
                        <td style={{ padding: '9px 10px', color: '#ffffff', fontWeight: '700' }}>
                          {row.location || '—'}
                        </td>
                        <td style={{ padding: '9px 10px', color: '#cbd5e1' }}>
                          {row.event || '—'}
                        </td>
                        <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                          {tMeta ? (
                            <span style={{
                              fontSize: '10px',
                              fontWeight: '800',
                              padding: '2px 7px',
                              borderRadius: '10px',
                              background: tMeta.bg,
                              color: tMeta.color,
                              border: `1px solid ${tMeta.border}`,
                            }}>
                              {tMeta.short}
                            </span>
                          ) : (
                            <span style={{
                              fontSize: '10px',
                              fontWeight: '700',
                              padding: '2px 7px',
                              borderRadius: '10px',
                              background: '#002845',
                              color: '#94a3b8',
                            }}>
                              System
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '9px 12px', whiteSpace: 'nowrap', textAlign: 'right' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: '11.5px',
                            fontWeight: '800',
                            color: bColor,
                          }}>
                            <Battery size={13} color={bColor} />
                            {bat}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
