import React, { useState, useEffect } from 'react';
import {
  Pill,
  FileText,
  FlaskConical,
  Plus,
  Trash2,
  X,
  Send,
  Package,
  AlertTriangle,
} from 'lucide-react';
import {
  AVAILABLE_RACKS,
  TASK_TYPES,
  getFloorLocations,
  getPharmacyPoint,
  getTaskMeta,
} from '../utils/floorHelpers';

const TYPE_ICONS = {
  medicine: Pill,
  report: FileText,
  sample: FlaskConical,
};

export default function MedicineOrderModal({
  open,
  onClose,
  floor,
  initialTaskType = 'medicine',
  fromPoint,
  toPoint,
  defaultWaitSec = 5,
  defaultMode = 'Timer',
  activeOrders = [],
  onSubmit,
}) {
  const { rooms, beds } = getFloorLocations(floor);
  const allLocs = [...rooms, ...beds];
  const pharm = getPharmacyPoint(floor);

  const [taskType, setTaskType] = useState(initialTaskType);
  const [selectedFrom, setSelectedFrom] = useState(fromPoint || pharm);
  const [selectedTo, setSelectedTo] = useState(toPoint || allLocs[0] || null);
  const [rack, setRack] = useState('Rack 1');
  const [priority, setPriority] = useState('Routine');
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState('');
  const [waitSec, setWaitSec] = useState(defaultWaitSec);
  const [mode, setMode] = useState(defaultMode);

  useEffect(() => {
    if (!open) return;
    setTaskType(initialTaskType || 'medicine');
    setSelectedFrom(fromPoint || (initialTaskType === 'medicine' ? pharm : rooms[0] || allLocs[0] || null));
    setSelectedTo(toPoint || beds[0] || allLocs[0] || null);
    setWaitSec(defaultWaitSec);
    setMode(defaultMode);
    setItemName('');
    setItemQty(1);
    setNotes('');
    setPriority('Routine');
    const busyRacks = new Set(
      activeOrders.filter(o => o.status !== 'DELIVERED').map(o => o.rack)
    );
    const free = AVAILABLE_RACKS.find(r => !busyRacks.has(r.id));
    setRack(free ? free.id : AVAILABLE_RACKS[0].id);
    setItems([]);
  }, [open, initialTaskType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const meta = getTaskMeta(taskType);
  const HeaderIcon = TYPE_ICONS[taskType] || Pill;
  const busyRackSet = new Set(
    activeOrders.filter(o => o.status !== 'DELIVERED').map(o => o.rack)
  );

  const handleAddItem = () => {
    const trimmed = itemName.trim();
    if (!trimmed) return;
    const qty = Math.max(1, Number(itemQty) || 1);
    setItems(prev => {
      const idx = prev.findIndex(m => m.name.toLowerCase() === trimmed.toLowerCase());
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { name: trimmed, qty }];
    });
    setItemName('');
    setItemQty(1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalItems = items;
    if (itemName.trim()) {
      finalItems = [...finalItems, { name: itemName.trim(), qty: Math.max(1, Number(itemQty) || 1) }];
    }
    if (!selectedFrom || !selectedTo) return;
    if (finalItems.length === 0) {
      finalItems = [{ name: meta.label, qty: 1 }];
    }

    onSubmit({
      taskType,
      floorId: floor?.id,
      from: selectedFrom,
      to: selectedTo,
      rack,
      priority,
      medicines: finalItems,
      notes: notes.trim(),
      waitSec: Math.max(0, Number(waitSec) || 0),
      mode,
      source: 'DOCTOR',
    });
    onClose();
  };

  const renderOptions = (selected) => (
    <>
      {selected && !allLocs.some(d => d.name === selected.name && Math.round(d.x) === Math.round(selected.x)) && (
        <option value={`${selected.name}|${selected.x}|${selected.y}`}>{selected.name}</option>
      )}
      {rooms.length > 0 && (
        <optgroup label="Rooms & Labs">
          {rooms.map(r => (
            <option key={`r-${r.name}-${r.x}`} value={`${r.name}|${r.x}|${r.y}`}>{r.name}</option>
          ))}
        </optgroup>
      )}
      {beds.length > 0 && (
        <optgroup label="Patient Beds">
          {beds.map(b => (
            <option key={`b-${b.name}-${b.x}`} value={`${b.name}|${b.x}|${b.y}`}>{b.name}</option>
          ))}
        </optgroup>
      )}
    </>
  );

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
          maxWidth: '470px',
          background: '#002b49',
          color: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #00426b',
          borderTop: `4px solid ${meta.color}`,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '13px',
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
              background: meta.bg,
              border: `1px solid ${meta.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <HeaderIcon size={18} color={meta.color} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '800' }}>New Delivery Request</h2>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Send medicines, reports, or samples between any two rooms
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

        {/* 1. What are you sending? */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
          {Object.values(TASK_TYPES).map(t => {
            const Icon = TYPE_ICONS[t.id];
            const active = taskType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTaskType(t.id);
                  if (t.id === 'medicine') setSelectedFrom(pharm);
                }}
                style={{
                  padding: '8px 6px',
                  borderRadius: '8px',
                  background: active ? t.bg : '#001e34',
                  color: active ? t.color : '#94a3b8',
                  border: `1.5px solid ${active ? t.color : '#00426b'}`,
                  fontSize: '12px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* 2. FROM -> TO */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            PICKUP (FROM)
            <select
              value={selectedFrom ? `${selectedFrom.name}|${selectedFrom.x}|${selectedFrom.y}` : ''}
              onChange={e => {
                const [name, x, y] = e.target.value.split('|');
                setSelectedFrom({ name, x: Number(x), y: Number(y) });
              }}
              style={{
                padding: '8px 9px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12.5px',
                fontWeight: '600',
              }}
            >
              {renderOptions(selectedFrom)}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            DROP-OFF (TO)
            <select
              value={selectedTo ? `${selectedTo.name}|${selectedTo.x}|${selectedTo.y}` : ''}
              onChange={e => {
                const [name, x, y] = e.target.value.split('|');
                setSelectedTo({ name, x: Number(x), y: Number(y) });
              }}
              style={{
                padding: '8px 9px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12.5px',
                fontWeight: '600',
              }}
            >
              {renderOptions(selectedTo)}
            </select>
          </label>
        </div>

        {/* 3. Rack Selector (1 / 2 / 3) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Package size={12} color={meta.color} /> ROBOT RACK (1 • 2 • 3)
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
                  style={{
                    padding: '8px 6px',
                    borderRadius: '8px',
                    background: selected ? meta.color : '#001e34',
                    color: selected ? '#002b49' : '#e2e8f0',
                    border: `1.5px solid ${selected ? meta.color : (busy ? '#f59e0b' : '#00426b')}`,
                    fontSize: '11.5px',
                    fontWeight: '800',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '1px',
                  }}
                >
                  <span>{r.label}</span>
                  <span style={{ fontSize: '9px', fontWeight: '700', color: selected ? '#002b49' : (busy ? '#f59e0b' : '#00c885') }}>
                    {busy ? 'In Use' : 'Free'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Items List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            {meta.plural.toUpperCase()} LIST
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              list="hamr-task-items"
              value={itemName}
              onChange={e => setItemName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddItem();
                }
              }}
              placeholder={meta.placeholder}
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
            <datalist id="hamr-task-items">
              {meta.defaultSuggestions.map(m => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <input
              type="number"
              min="1"
              value={itemQty}
              onChange={e => setItemQty(e.target.value)}
              style={{
                width: '50px',
                padding: '8px 4px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: meta.color,
                fontSize: '12.5px',
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
            <button
              type="button"
              onClick={handleAddItem}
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

          {items.length > 0 && (
            <div style={{
              background: '#001e34',
              borderRadius: '8px',
              border: '1px solid #003859',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              maxHeight: '100px',
              overflowY: 'auto',
            }}>
              {items.map((m, i) => (
                <div
                  key={`${m.name}-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: '#002845',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ fontWeight: '600', color: '#e2e8f0' }}>{m.name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: meta.color, fontWeight: '800', fontSize: '11.5px' }}>×{m.qty}</span>
                    <button
                      type="button"
                      onClick={() => setItems(prev => prev.filter((_, idx) => idx !== i))}
                      style={{ background: 'transparent', color: '#ef4444', display: 'flex', padding: '2px' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 5. Priority, Wait & Note */}
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 72px', gap: '8px', alignItems: 'end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            PRIORITY
            <div style={{ display: 'flex', background: '#001e34', padding: '3px', borderRadius: '7px', border: '1px solid #00426b' }}>
              {['Routine', 'Urgent'].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  style={{
                    padding: '5px 8px',
                    borderRadius: '5px',
                    fontSize: '11px',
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

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            NOTE (OPTIONAL)
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Handle carefully"
              style={{
                padding: '7px 9px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.5px', color: '#94a3b8', fontWeight: '700' }}>
            WAIT (S)
            <input
              type="number"
              min="0"
              value={waitSec}
              onChange={e => setWaitSec(e.target.value)}
              style={{
                padding: '7px 6px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#00c885',
                fontSize: '12px',
                fontWeight: '700',
                textAlign: 'center',
              }}
            />
          </label>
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
            padding: '6px 10px',
            borderRadius: '7px',
          }}>
            <AlertTriangle size={13} /> Highlighted as <strong>Urgent</strong> in Tasks queue.
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '2px' }}>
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
            disabled={!selectedFrom || !selectedTo}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              background: meta.color,
              color: '#002b49',
              fontSize: '12.5px',
              fontWeight: '900',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Send size={14} /> Add to Tasks ({selectedFrom?.name || 'Pickup'} → {selectedTo?.name || 'Drop-off'})
          </button>
        </div>
      </form>
    </div>
  );
}
