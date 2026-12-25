import React, { useState, useEffect } from 'react';
import { Clock, Plus, Trash2, X, CalendarClock, Pill, FileText, FlaskConical } from 'lucide-react';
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

export default function ScheduleDeliveryModal({ open, onClose, floor, fromPoint, toPoint, onSave }) {
  const { rooms, beds } = getFloorLocations(floor);
  const allLocs = [...rooms, ...beds];
  const pharm = getPharmacyPoint(floor);

  const [taskType, setTaskType] = useState('medicine');
  const [time, setTime] = useState(() => {
    const d = new Date(Date.now() + 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [selectedFrom, setSelectedFrom] = useState(fromPoint || pharm);
  const [selectedTo, setSelectedTo] = useState(toPoint || allLocs[0] || null);
  const [rack, setRack] = useState('Rack 2');
  const [waitSec, setWaitSec] = useState(5);
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!open) return;
    const d = new Date(Date.now() + 60000);
    setTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    setTaskType('medicine');
    setSelectedFrom(fromPoint || pharm);
    setSelectedTo(toPoint || allLocs[0] || null);
    setItems([]);
    setItemName('');
    setItemQty(1);
    setWaitSec(5);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const handleAddItem = () => {
    const trimmed = itemName.trim();
    if (!trimmed) return;
    setItems(prev => [...prev, { name: trimmed, qty: Math.max(1, Number(itemQty) || 1) }]);
    setItemName('');
    setItemQty(1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalItems = items;
    if (itemName.trim()) {
      finalItems = [...finalItems, { name: itemName.trim(), qty: Math.max(1, Number(itemQty) || 1) }];
    }
    if (!selectedFrom || !selectedTo || !time || finalItems.length === 0) return;

    onSave({
      taskType,
      time,
      floorId: floor?.id,
      from: selectedFrom,
      to: selectedTo,
      rack,
      medicines: finalItems,
      waitSec: Math.max(0, Number(waitSec) || 0),
      mode: 'Timer',
    });
    onClose();
  };

  const canSave = Boolean(selectedFrom && selectedTo && time && (items.length > 0 || itemName.trim().length > 0));

  const renderOptions = (selected) => (
    <>
      {selected && !allLocs.some(d => d.name === selected.name && d.x === selected.x) && (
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
          maxWidth: '440px',
          background: '#002b49',
          color: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #00426b',
          borderTop: `4px solid ${meta.color}`,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          fontFamily: "'Outfit', sans-serif",
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: meta.bg,
              border: `1px solid ${meta.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <CalendarClock size={18} color={meta.color} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800' }}>Schedule Automatic Run</h2>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Bot automatically goes to Pickup &amp; delivers on time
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

        {/* Task Type Picker */}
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
                  padding: '7px 6px',
                  borderRadius: '8px',
                  background: active ? t.bg : '#001e34',
                  color: active ? t.color : '#94a3b8',
                  border: `1.5px solid ${active ? t.color : '#00426b'}`,
                  fontSize: '11.5px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                }}
              >
                <Icon size={13} /> {t.short}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            PICKUP (FROM)
            <select
              value={selectedFrom ? `${selectedFrom.name}|${selectedFrom.x}|${selectedFrom.y}` : ''}
              onChange={e => {
                const [name, x, y] = e.target.value.split('|');
                setSelectedFrom({ name, x: Number(x), y: Number(y) });
              }}
              style={{
                padding: '8px 8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            >
              {renderOptions(selectedFrom)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            DROP-OFF (TO)
            <select
              value={selectedTo ? `${selectedTo.name}|${selectedTo.x}|${selectedTo.y}` : ''}
              onChange={e => {
                const [name, x, y] = e.target.value.split('|');
                setSelectedTo({ name, x: Number(x), y: Number(y) });
              }}
              style={{
                padding: '8px 8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            >
              {renderOptions(selectedTo)}
            </select>
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px', gap: '8px' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            TIME
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              style={{
                padding: '7px 8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#38bdf8',
                fontSize: '12.5px',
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
                padding: '7px 8px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: '600',
              }}
            >
              {AVAILABLE_RACKS.map(r => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>
            WAIT (S)
            <input
              type="number"
              min="0"
              value={waitSec}
              onChange={e => setWaitSec(e.target.value)}
              style={{
                padding: '7px',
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
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '700' }}>{meta.plural.toUpperCase()} TO CARRY</span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              list="hamr-sched-items"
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
                padding: '7px 10px',
                borderRadius: '7px',
                background: '#001e34',
                border: '1px solid #00426b',
                color: '#ffffff',
                fontSize: '12px',
              }}
            />
            <datalist id="hamr-sched-items">
              {meta.defaultSuggestions.map(m => <option key={m} value={m} />)}
            </datalist>
            <input
              type="number"
              min="1"
              value={itemQty}
              onChange={e => setItemQty(e.target.value)}
              style={{
                width: '48px',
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
              onClick={handleAddItem}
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
          {items.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
              {items.map((m, i) => (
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
                  {m.name} <strong style={{ color: meta.color }}>×{m.qty}</strong>
                  <button
                    type="button"
                    onClick={() => setItems(prev => prev.filter((_, idx) => idx !== i))}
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
              background: meta.color,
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
