import React, { useState, useEffect } from 'react';
import { Pill, Plus, Trash2, X, Send, Package, AlertTriangle } from 'lucide-react';
import {
  AVAILABLE_RACKS,
  COMMON_MEDICINES,
  getBedDestinations,
} from '../utils/floorHelpers';

export default function MedicineOrderModal({
  open,
  onClose,
  floor,
  fromPoint,
  toPoint,
  defaultWaitSec = 5,
  defaultMode = 'Timer',
  activeOrders = [],
  onSubmit,
}) {
  const destinations = getBedDestinations(floor);

  const [selectedTo, setSelectedTo] = useState(toPoint || destinations[0] || null);
  const [rack, setRack] = useState('Rack 1');
  const [priority, setPriority] = useState('Routine');
  const [medName, setMedName] = useState('');
  const [medQty, setMedQty] = useState(1);
  const [medicines, setMedicines] = useState([]);
  const [notes, setNotes] = useState('');
  const [waitSec, setWaitSec] = useState(defaultWaitSec);
  const [mode, setMode] = useState(defaultMode);

  useEffect(() => {
    if (!open) return;
    setSelectedTo(toPoint || destinations[0] || null);
    setWaitSec(defaultWaitSec);
    setMode(defaultMode);
    setMedName('');
    setMedQty(1);
    setNotes('');
    setPriority('Routine');
    // Pick first unoccupied rack by default
    const busyRacks = new Set(
      activeOrders.filter(o => o.status !== 'DELIVERED').map(o => o.rack)
    );
    const free = AVAILABLE_RACKS.find(r => !busyRacks.has(r.id));
    setRack(free ? free.id : AVAILABLE_RACKS[0].id);
    setMedicines([]);
  }, [open, toPoint, defaultWaitSec, defaultMode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const busyRackSet = new Set(
    activeOrders.filter(o => o.status !== 'DELIVERED').map(o => o.rack)
  );

  const handleAddMedicine = () => {
    const trimmed = medName.trim();
    if (!trimmed) return;
    const qty = Math.max(1, Number(medQty) || 1);
    setMedicines(prev => {
      const idx = prev.findIndex(m => m.name.toLowerCase() === trimmed.toLowerCase());
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { name: trimmed, qty }];
    });
    setMedName('');
    setMedQty(1);
  };

  const handleRemoveMedicine = (idx) => {
    setMedicines(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalMeds = medicines;
    if (medName.trim()) {
      finalMeds = [...finalMeds, { name: medName.trim(), qty: Math.max(1, Number(medQty) || 1) }];
    }
    if (!selectedTo || finalMeds.length === 0) return;

    onSubmit({
      floorId: floor?.id,
      from: fromPoint,
      to: selectedTo,
      rack,
      priority,
      medicines: finalMeds,
      notes: notes.trim(),
      waitSec: Math.max(0, Number(waitSec) || 0),
      mode,
      source: 'DOCTOR',
    });
    onClose();
  };

  const canSubmit = Boolean(selectedTo && (medicines.length > 0 || medName.trim().length > 0));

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
          maxWidth: '460px',
          background: '#002b49',
          color: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #00426b',
          borderTop: '4px solid #00c885',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          maxHeight: '92vh',
          overflowY: 'auto',
          fontFamily: "'Outfit', sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
              <Pill size={18} color="#00c885" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>Prescribe &amp; Add Medicines</h2>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Alert sent to Pharmacy immediately while robot heads to pick up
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

        {/* Destination & Priority Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '10px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            DELIVER TO (BED / ROOM)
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
                fontWeight: '600',
              }}
            >
              {selectedTo && !destinations.some(d => d.name === selectedTo.name && d.x === selectedTo.x) && (
                <option value={`${selectedTo.name}|${selectedTo.x}|${selectedTo.y}`}>
                  {selectedTo.name} ({Math.round(selectedTo.x)}, {Math.round(selectedTo.y)})
                </option>
              )}
              {destinations.map(d => (
                <option key={`${d.name}-${d.x}-${d.y}`} value={`${d.name}|${d.x}|${d.y}`}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            PRIORITY
            <div style={{ display: 'flex', background: '#001e34', padding: '3px', borderRadius: '7px', border: '1px solid #00426b' }}>
              {['Routine', 'Urgent'].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '5px',
                    fontSize: '11.5px',
                    fontWeight: '700',
                    background: priority === p ? (p === 'Urgent' ? '#ef4444' : '#00c885') : 'transparent',
                    color: priority === p ? (p === 'Urgent' ? '#fff' : '#002b49') : '#94a3b8',
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Rack Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Package size={12} color="#00c885" /> DESIGNATED ROBOT RACK (1 • 2 • 3)
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {AVAILABLE_RACKS.map(r => {
              const selected = rack === r.id;
              const busy = busyRackSet.has(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRack(r.id)}
                  title={`${r.desc}${busy ? ' (Active order assigned)' : ''}`}
                  style={{
                    padding: '9px 6px',
                    borderRadius: '8px',
                    background: selected ? '#00c885' : '#001e34',
                    color: selected ? '#002b49' : '#e2e8f0',
                    border: `1.5px solid ${selected ? '#00c885' : (busy ? '#f59e0b' : '#00426b')}`,
                    fontSize: '12px',
                    fontWeight: '800',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                  }}
                >
                  <span>{r.label}</span>
                  <span style={{ fontSize: '9.5px', fontWeight: '700', opacity: selected ? 0.9 : 0.85, color: selected ? '#002b49' : (busy ? '#f59e0b' : '#00c885') }}>
                    {busy ? 'In Use' : 'Free'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Medicine Row */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>MEDICINES LIST</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              list="hamr-common-medicines"
              value={medName}
              onChange={e => setMedName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMedicine();
                }
              }}
              placeholder="Search or type medicine name…"
              style={{
                flex: 1,
                padding: '8px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12.5px',
              }}
            />
            <datalist id="hamr-common-medicines">
              {COMMON_MEDICINES.map(m => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <input
              type="number"
              min="1"
              value={medQty}
              onChange={e => setMedQty(e.target.value)}
              title="Quantity"
              style={{
                width: '54px',
                padding: '8px 6px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#00c885',
                fontSize: '12.5px',
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
            <button
              type="button"
              onClick={handleAddMedicine}
              style={{
                padding: '0 12px',
                borderRadius: '7px',
                background: '#00426b',
                color: '#ffffff',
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

          {medicines.length > 0 ? (
            <div style={{
              background: '#001e34',
              borderRadius: '8px',
              border: '1px solid #003859',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              maxHeight: '110px',
              overflowY: 'auto',
            }}>
              {medicines.map((m, i) => (
                <div
                  key={`${m.name}-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: '6px',
                    background: '#002845',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ fontWeight: '600', color: '#e2e8f0' }}>{m.name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#00c885', fontWeight: '800', fontSize: '11.5px' }}>×{m.qty}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMedicine(i)}
                      style={{ background: 'transparent', color: '#ef4444', display: 'flex', padding: '2px' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>
              No medicines added yet. Type a name and press Enter or click Add.
            </div>
          )}
        </div>

        {/* Wait Timer & Handover Mode at Patient Bed */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '10px', alignItems: 'end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            NOTES FOR PHARMACY / NURSE
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional (e.g. Keep chilled, urgent)"
              style={{
                padding: '7px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            />
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            BED WAIT (SEC)
            <input
              type="number"
              min="0"
              value={waitSec}
              onChange={e => setWaitSec(e.target.value)}
              style={{
                width: '72px',
                padding: '7px 8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#00c885',
                fontSize: '12.5px',
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
          </div>
        </div>

        {priority === 'Urgent' && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11px',
            color: '#fca5a5',
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.35)',
            padding: '7px 10px',
            borderRadius: '7px',
          }}>
            <AlertTriangle size={14} /> Marked <strong>Urgent</strong> — highlighted in red on Pharmacy screen.
          </div>
        )}

        {/* Footer Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              background: '#001e34',
              color: '#cbd5e1',
              border: '1px solid #00426b',
              fontSize: '12.5px',
              fontWeight: '700',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              background: '#00c885',
              color: '#002b49',
              fontSize: '12.5px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Send size={14} /> Send to Pharmacy &amp; Dispatch
          </button>
        </div>
      </form>
    </div>
  );
}
