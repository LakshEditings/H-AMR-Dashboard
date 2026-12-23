import React, { useState, useEffect } from 'react';
import { Clock, Plus, Trash2, X, CalendarClock } from 'lucide-react';
import {
  AVAILABLE_RACKS,
  COMMON_MEDICINES,
  getBedDestinations,
} from '../utils/floorHelpers';

export default function ScheduleDeliveryModal({ open, onClose, floor, toPoint, onSave }) {
  const destinations = getBedDestinations(floor);

  const [time, setTime] = useState(() => {
    const d = new Date(Date.now() + 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [selectedTo, setSelectedTo] = useState(toPoint || destinations[0] || null);
  const [rack, setRack] = useState('Rack 2');
  const [waitSec, setWaitSec] = useState(5);
  const [medName, setMedName] = useState('');
  const [medQty, setMedQty] = useState(1);
  const [medicines, setMedicines] = useState([]);

  useEffect(() => {
    if (!open) return;
    const d = new Date(Date.now() + 60000);
    setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    setSelectedTo(toPoint || destinations[0] || null);
    setMedicines([]);
    setMedName('');
    setMedQty(1);
    setWaitSec(5);
  }, [open, toPoint]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddMed = () => {
    const trimmed = medName.trim();
    if (!trimmed) return;
    setMedicines(prev => [...prev, { name: trimmed, qty: Math.max(1, Number(medQty) || 1) }]);
    setMedName('');
    setMedQty(1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalMeds = medicines;
    if (medName.trim()) {
      finalMeds = [...finalMeds, { name: medName.trim(), qty: Math.max(1, Number(medQty) || 1) }];
    }
    if (!selectedTo || !time || finalMeds.length === 0) return;

    onSave({
      time,
      floorId: floor?.id,
      to: selectedTo,
      rack,
      medicines: finalMeds,
      waitSec: Math.max(0, Number(waitSec) || 0),
      mode: 'Timer',
    });
    onClose();
  };

  const canSave = Boolean(selectedTo && time && (medicines.length > 0 || medName.trim().length > 0));

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 18, 34, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '430px',
          background: '#002b49',
          color: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #00426b',
          borderTop: '4px solid #38bdf8',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '13px',
          fontFamily: "'Outfit', sans-serif",
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: 'rgba(56, 189, 248, 0.16)',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <CalendarClock size={18} color="#38bdf8" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800' }}>Schedule Auto Delivery</h2>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Bot goes to Pharmacy &amp; requests medicine automatically at set time
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#001e34',
              color: '#cbd5e1',
              border: '1px solid #00426b',
              borderRadius: '7px',
              width: '30px',
              height: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            DELIVERY TIME
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              style={{
                padding: '8px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#38bdf8',
                fontSize: '13px',
                fontWeight: '700',
              }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            RACK
            <select
              value={rack}
              onChange={e => setRack(e.target.value)}
              style={{
                padding: '8px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12.5px',
                fontWeight: '600',
              }}
            >
              {AVAILABLE_RACKS.map(r => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: '10px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            PATIENT BED / TARGET
            <select
              value={selectedTo ? `${selectedTo.name}|${selectedTo.x}|${selectedTo.y}` : ''}
              onChange={e => {
                const [name, x, y] = e.target.value.split('|');
                setSelectedTo({ name, x: Number(x), y: Number(y) });
              }}
              style={{
                padding: '8px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12.5px',
              }}
            >
              {selectedTo && !destinations.some(d => d.name === selectedTo.name && d.x === selectedTo.x) && (
                <option value={`${selectedTo.name}|${selectedTo.x}|${selectedTo.y}`}>{selectedTo.name}</option>
              )}
              {destinations.map(d => (
                <option key={`${d.name}-${d.x}-${d.y}`} value={`${d.name}|${d.x}|${d.y}`}>{d.name}</option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            WAIT (SEC)
            <input
              type="number"
              min="0"
              value={waitSec}
              onChange={e => setWaitSec(e.target.value)}
              style={{
                padding: '8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#00c885',
                fontSize: '12.5px',
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>MEDICINES TO REQUEST</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              list="hamr-sched-medicines"
              value={medName}
              onChange={e => setMedName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMed();
                }
              }}
              placeholder="Medicine name…"
              style={{
                flex: 1,
                padding: '7px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            />
            <datalist id="hamr-sched-medicines">
              {COMMON_MEDICINES.map(m => <option key={m} value={m} />)}
            </datalist>
            <input
              type="number"
              min="1"
              value={medQty}
              onChange={e => setMedQty(e.target.value)}
              style={{
                width: '50px',
                padding: '7px 4px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#00c885',
                fontSize: '12px',
                textAlign: 'center',
                fontWeight: '700',
              }}
            />
            <button
              type="button"
              onClick={handleAddMed}
              style={{
                padding: '0 10px',
                borderRadius: '7px',
                background: '#00426b',
                color: '#fff',
                fontWeight: '700',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Plus size={14} /> Add
            </button>
          </div>
          {medicines.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
              {medicines.map((m, i) => (
                <span
                  key={`${m.name}-${i}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    background: '#001e34',
                    border: '1px solid #00426b',
                    padding: '3px 8px',
                    borderRadius: '14px',
                    fontSize: '11.5px',
                  }}
                >
                  {m.name} <strong style={{ color: '#00c885' }}>×{m.qty}</strong>
                  <button
                    type="button"
                    onClick={() => setMedicines(prev => prev.filter((_, idx) => idx !== i))}
                    style={{ background: 'transparent', color: '#ef4444', display: 'flex' }}
                  >
                    <Trash2 size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: '#001e34',
              color: '#cbd5e1',
              border: '1px solid #00426b',
              fontSize: '12px',
              fontWeight: '700',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSave}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              background: '#38bdf8',
              color: '#002b49',
              fontSize: '12px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Clock size={14} /> Save Schedule
          </button>
        </div>
      </form>
    </div>
  );
}
