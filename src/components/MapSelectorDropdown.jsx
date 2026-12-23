import React, { useState, useRef, useEffect } from 'react';
import {
  Map as MapIcon,
  Building2,
  BedDouble,
  Hospital,
  FlaskConical,
  Radar,
  ChevronDown,
  ChevronRight,
  Check,
  X,
} from 'lucide-react';

const HOSPITAL_FLOORS = [
  { id: 'ground', label: 'Ground', badge: 'G' },
  { id: 'first', label: 'First', badge: '1F' },
  { id: 'second', label: 'Second', badge: '2F' },
];

const STANDALONE_MAPS = [
  { id: 'third', label: 'ICU Bed Ward', badge: 'ICU', icon: BedDouble },
  { id: 'bitmap', label: 'BIT Hospital', badge: 'BIT', icon: Hospital },
  { id: 'test', label: 'Test', badge: 'TST', icon: FlaskConical },
];

function getActiveDisplay(floorId) {
  const hospitalMatch = HOSPITAL_FLOORS.find(f => f.id === floorId);
  if (hospitalMatch) {
    return { parent: 'Hospital', label: hospitalMatch.label, badge: hospitalMatch.badge };
  }
  const mapMatch = STANDALONE_MAPS.find(m => m.id === floorId);
  if (mapMatch) {
    return { parent: null, label: mapMatch.label, badge: mapMatch.badge };
  }
  return { parent: null, label: 'Select Map', badge: 'MAP' };
}

export default function MapSelectorDropdown({ floorId, onSelectMap, size = 'md' }) {
  const [open, setOpen] = useState(false);
  const isHospitalActive = HOSPITAL_FLOORS.some(f => f.id === floorId);
  const [hospitalExpanded, setHospitalExpanded] = useState(isHospitalActive);
  const [showNewMapModal, setShowNewMapModal] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (isHospitalActive) setHospitalExpanded(true);
  }, [isHospitalActive]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (!showNewMapModal) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setShowNewMapModal(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [showNewMapModal]);

  const active = getActiveDisplay(floorId);
  const isLg = size === 'lg';

  const handleChooseMap = (id) => {
    onSelectMap(id);
    setOpen(false);
  };

  const handleOpenNewMap = () => {
    setOpen(false);
    setShowNewMapModal(true);
  };

  return (
    <>
      <div ref={containerRef} style={{ position: 'relative', zIndex: 200 }}>
        {/* Dropdown Trigger */}
        <button
          type="button"
          onClick={() => setOpen(prev => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            minWidth: isLg ? '260px' : '240px',
            justifyContent: 'space-between',
            padding: isLg ? '8px 14px' : '7px 13px',
            background: '#001e34',
            color: '#ffffff',
            border: `1px solid ${open ? '#00c885' : '#00426b'}`,
            borderRadius: '8px',
            fontSize: isLg ? '13px' : '12px',
            fontWeight: '700',
            cursor: 'pointer',
            boxShadow: open ? '0 0 0 2px rgba(0,200,133,0.22)' : 'none',
            transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <MapIcon size={isLg ? 16 : 15} color="#00c885" style={{ flexShrink: 0 }} />
            <span
              style={{
                padding: '2px 6px',
                borderRadius: '4px',
                background: '#00c885',
                color: '#002b49',
                fontSize: '10px',
                fontWeight: '800',
                letterSpacing: '0.04em',
                flexShrink: 0,
              }}
            >
              {active.badge}
            </span>
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {active.parent ? (
                <>
                  <span style={{ color: '#94a3b8', fontWeight: '600' }}>{active.parent} / </span>
                  <span>{active.label}</span>
                </>
              ) : (
                active.label
              )}
            </span>
          </span>
          <ChevronDown
            size={16}
            color="#94a3b8"
            style={{
              flexShrink: 0,
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.18s ease',
            }}
          />
        </button>

        {/* Dropdown Menu Panel */}
        {open && (
          <div
            role="menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: '50%',
              transform: 'translateX(-50%)',
              width: isLg ? '290px' : '270px',
              background: '#001e34',
              border: '1px solid #00426b',
              borderRadius: '10px',
              padding: '6px',
              boxShadow: '0 14px 36px rgba(0, 15, 28, 0.45)',
              zIndex: 1000,
              color: '#e2e8f0',
            }}
          >
            {/* Option 1: Hospital (Ground / First / Second) */}
            <div>
              <button
                type="button"
                onClick={() => setHospitalExpanded(prev => !prev)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: isLg ? '10px 11px' : '8px 10px',
                  borderRadius: '7px',
                  background: isHospitalActive ? 'rgba(0, 200, 133, 0.12)' : 'transparent',
                  color: isHospitalActive ? '#ffffff' : '#e2e8f0',
                  border: 'none',
                  fontSize: isLg ? '13px' : '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={e => {
                  if (!isHospitalActive) e.currentTarget.style.background = '#002b49';
                }}
                onMouseLeave={e => {
                  if (!isHospitalActive) e.currentTarget.style.background = 'transparent';
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <Building2 size={15} color={isHospitalActive ? '#00c885' : '#94a3b8'} />
                  <span>Hospital</span>
                  <span
                    style={{
                      fontSize: '10px',
                      color: '#94a3b8',
                      fontWeight: '600',
                      background: '#002b49',
                      padding: '1px 6px',
                      borderRadius: '10px',
                    }}
                  >
                    3 Floors
                  </span>
                </span>
                <ChevronRight
                  size={15}
                  color="#94a3b8"
                  style={{
                    transform: hospitalExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                    transition: 'transform 0.15s ease',
                  }}
                />
              </button>

              {hospitalExpanded && (
                <div
                  style={{
                    margin: '3px 0 4px 16px',
                    paddingLeft: '8px',
                    borderLeft: '2px solid #00426b',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  {HOSPITAL_FLOORS.map(f => {
                    const selected = floorId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleChooseMap(f.id)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: isLg ? '8px 10px' : '7px 10px',
                          borderRadius: '6px',
                          background: selected ? '#00c885' : 'transparent',
                          color: selected ? '#002b49' : '#cbd5e1',
                          border: 'none',
                          fontSize: isLg ? '12.5px' : '12px',
                          fontWeight: selected ? '800' : '600',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                        onMouseEnter={e => {
                          if (!selected) e.currentTarget.style.background = '#002b49';
                        }}
                        onMouseLeave={e => {
                          if (!selected) e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              width: '24px',
                              textAlign: 'center',
                              fontSize: '10px',
                              fontWeight: '800',
                              padding: '1px 0',
                              borderRadius: '4px',
                              background: selected ? 'rgba(0,43,73,0.16)' : '#002b49',
                              color: selected ? '#002b49' : '#94a3b8',
                            }}
                          >
                            {f.badge}
                          </span>
                          <span>{f.label}</span>
                        </span>
                        {selected && <Check size={14} color="#002b49" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Options 2, 3, 4: ICU Bed Ward, BIT Hospital, Test */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '2px' }}>
              {STANDALONE_MAPS.map(m => {
                const Icon = m.icon;
                const selected = floorId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleChooseMap(m.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: isLg ? '10px 11px' : '8px 10px',
                      borderRadius: '7px',
                      background: selected ? '#00c885' : 'transparent',
                      color: selected ? '#002b49' : '#e2e8f0',
                      border: 'none',
                      fontSize: isLg ? '13px' : '12.5px',
                      fontWeight: selected ? '800' : '700',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={e => {
                      if (!selected) e.currentTarget.style.background = '#002b49';
                    }}
                    onMouseLeave={e => {
                      if (!selected) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                      <Icon size={15} color={selected ? '#002b49' : '#94a3b8'} />
                      <span>{m.label}</span>
                    </span>
                    {selected ? (
                      <Check size={14} color="#002b49" strokeWidth={3} />
                    ) : (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          color: '#64748b',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {m.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Divider */}
            <div style={{ height: '1px', background: '#003859', margin: '6px 4px' }} />

            {/* Option 5: New Map (LiDAR) */}
            <button
              type="button"
              role="menuitem"
              onClick={handleOpenNewMap}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: isLg ? '10px 11px' : '8px 10px',
                borderRadius: '7px',
                background: 'rgba(0, 200, 133, 0.1)',
                color: '#00c885',
                border: '1px dashed rgba(0, 200, 133, 0.5)',
                fontSize: isLg ? '13px' : '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
                textAlign: 'left',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(0, 200, 133, 0.2)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(0, 200, 133, 0.1)';
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <Radar size={15} color="#00c885" />
                <span>New Map</span>
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '800',
                  color: '#002b49',
                  background: '#00c885',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  letterSpacing: '0.03em',
                }}
              >
                LiDAR
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Option 5 Placeholder Modal: LiDAR Mapping UI */}
      {showNewMapModal && (
        <div
          onClick={() => setShowNewMapModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 18, 34, 0.65)',
            backdropFilter: 'blur(3px)',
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
              maxWidth: '420px',
              background: '#002b49',
              color: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #00426b',
              borderTop: '4px solid #00c885',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
              padding: '22px',
              fontFamily: "'Outfit', sans-serif",
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'rgba(0, 200, 133, 0.16)',
                    border: '1px solid rgba(0, 200, 133, 0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Radar size={20} color="#00c885" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: '800' }}>
                    New Map — LiDAR Scan
                  </h2>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    Option 5 UI Preview (Setup Pending)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNewMapModal(false)}
                aria-label="Close"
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
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                marginTop: '16px',
                padding: '16px',
                borderRadius: '10px',
                background: '#001e34',
                border: '1px dashed #00426b',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: '700', color: '#00c885', marginBottom: '6px' }}>
                LiDAR Mapping Workflow Placeholder
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#cbd5e1', lineHeight: 1.55 }}>
                This will trigger LiDAR scanning to capture the environment and save it as a new stored map. Share the workflow details when you&apos;re ready to wire it up.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '18px' }}>
              <button
                type="button"
                onClick={() => setShowNewMapModal(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '7px',
                  background: '#00c885',
                  color: '#002b49',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
