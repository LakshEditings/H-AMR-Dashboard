// Helper utilities for hospital map locations, universal task types & rack defaults

export const AVAILABLE_RACKS = [
  { id: 'Rack 1', short: '1', pos: 'Top', label: 'Rack 1 (Top)', desc: 'Rack 1 — Top Compartment' },
  { id: 'Rack 2', short: '2', pos: 'Mid', label: 'Rack 2 (Mid)', desc: 'Rack 2 — Middle Compartment' },
  { id: 'Rack 3', short: '3', pos: 'Bottom', label: 'Rack 3 (Bottom)', desc: 'Rack 3 — Bottom Compartment' },
];

export const TASK_TYPES = {
  medicine: {
    id: 'medicine',
    label: 'Medicine',
    plural: 'Medicines',
    short: 'Med',
    color: '#00c885',
    bg: 'rgba(0, 200, 133, 0.14)',
    border: 'rgba(0, 200, 133, 0.45)',
    placeholder: 'e.g. Paracetamol 500mg',
    defaultSuggestions: [
      'Paracetamol 500mg',
      'Amoxicillin 250mg',
      'Insulin Glargine Vial',
      'Normal Saline IV 500ml',
      'Azithromycin 500mg',
      'Ibuprofen 400mg',
      'Omeprazole 20mg',
      'Ceftriaxone 1g Inj',
      'Dextrose 5% IV',
      'Aspirin 75mg',
      'Ondansetron 4mg',
    ],
  },
  report: {
    id: 'report',
    label: 'Report / File',
    plural: 'Reports',
    short: 'Report',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.45)',
    placeholder: 'e.g. Blood Test Report',
    defaultSuggestions: [
      'Blood Test Report',
      'X-Ray Film & Sheet',
      'ECG Printout',
      'CT Scan Report',
      'Patient Case File',
      'Discharge Summary',
      'Prescription Sheet',
      'Consent Form',
      'Lab Culture Report',
    ],
  },
  sample: {
    id: 'sample',
    label: 'Sample / Item',
    plural: 'Samples',
    short: 'Sample',
    color: '#c084fc',
    bg: 'rgba(192, 132, 252, 0.14)',
    border: 'rgba(192, 132, 252, 0.45)',
    placeholder: 'e.g. Blood Sample Vial',
    defaultSuggestions: [
      'Blood Sample Vial',
      'Urine Sample Cup',
      'Swab Test Kit',
      'Biopsy Container',
      'Bandage & Dressing Kit',
      'Sterile Gloves Box',
      'IV Cannula Pack',
      'Syringe Pack',
    ],
  },
};

export const COMMON_MEDICINES = TASK_TYPES.medicine.defaultSuggestions;

export function getTaskMeta(taskType) {
  return TASK_TYPES[taskType] || TASK_TYPES.medicine;
}

export function getPharmacyPoint(floor) {
  if (!floor) return { x: 580, y: 355, name: 'Pharmacy' };

  if (floor.spawnPoint?.label?.toLowerCase().includes('pharm')) {
    return { x: floor.spawnPoint.x, y: floor.spawnPoint.y, name: 'Pharmacy' };
  }

  const pharmDoor = (floor.doors || []).find(
    d => d.roomId?.toLowerCase().includes('pharm') || d.name?.toLowerCase().includes('pharm')
  );
  if (pharmDoor?.inside) {
    return { x: pharmDoor.inside.x, y: pharmDoor.inside.y, name: 'Pharmacy' };
  }

  const pharmRoom = (floor.rooms || []).find(
    r => r.id?.toLowerCase().includes('pharm') || r.name?.toLowerCase().includes('pharm')
  );
  if (pharmRoom) {
    return {
      x: Math.round(pharmRoom.x + pharmRoom.w / 2),
      y: Math.round(pharmRoom.y + pharmRoom.h / 2),
      name: 'Pharmacy',
    };
  }

  const sp = floor.spawnPoint || { x: 500, y: 250, label: 'Home Station' };
  return { x: sp.x, y: sp.y, name: sp.label || 'Home Station' };
}

export function getPharmacyRoomRect(floor) {
  if (!floor) return null;
  return (floor.rooms || []).find(
    r => r.id?.toLowerCase().includes('pharm') || r.name?.toLowerCase().includes('pharm')
  ) || null;
}

export function getLocationLabel(floor, x, y) {
  if (!floor) return `(${Math.round(x)}, ${Math.round(y)})`;

  if (floor.spawnPoint && Math.hypot(x - floor.spawnPoint.x, y - floor.spawnPoint.y) <= 22) {
    return floor.spawnPoint.label || 'Home';
  }

  for (const obs of floor.obstacles || []) {
    if (obs.num || obs.name?.toLowerCase().includes('bed')) {
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2;
      if (Math.hypot(x - cx, y - cy) <= 50) {
        return obs.name || `Bed ${obs.num}`;
      }
    }
  }

  for (const r of floor.rooms || []) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r.name;
    }
  }

  return `Spot (${Math.round(x)}, ${Math.round(y)})`;
}

// All selectable FROM / TO locations grouped for easy dropdown selection
export function getFloorLocations(floor) {
  if (!floor) return { rooms: [], beds: [] };
  const rooms = [];
  const beds = [];
  const seen = new Set();

  // Rooms (skip restrooms/stairs/ward background containers)
  const skipRoomIds = ['stairs', 'restroom', 'icu_ward_3f', 'girls_bed_side', 'boys_bed_side', 'test_arena'];
  for (const r of floor.rooms || []) {
    const rid = (r.id || '').toLowerCase();
    const rname = (r.name || '').toLowerCase();
    if (skipRoomIds.some(sk => rid.includes(sk) || rname.includes('restroom') || rname.includes('stairs'))) {
      continue;
    }
    if (seen.has(r.name)) continue;
    seen.add(r.name);

    const door = (floor.doors || []).find(d => d.roomId === r.id);
    let x, y;
    if (rname.includes('pharm') && floor.spawnPoint?.label?.toLowerCase().includes('pharm')) {
      x = floor.spawnPoint.x;
      y = floor.spawnPoint.y;
    } else if (door?.inside) {
      x = door.inside.x;
      y = door.inside.y;
    } else {
      x = Math.round(r.x + r.w / 2);
      y = Math.round(r.y + r.h / 2);
    }
    rooms.push({ name: r.name, x: Math.round(x), y: Math.round(y), kind: 'room' });
  }

  // Ensure Home / Spawn is available if not already listed
  if (floor.spawnPoint && !rooms.some(r => r.name === floor.spawnPoint.label)) {
    rooms.unshift({
      name: floor.spawnPoint.label || 'Home Station',
      x: Math.round(floor.spawnPoint.x),
      y: Math.round(floor.spawnPoint.y),
      kind: 'room',
    });
  }

  // Beds (stand adjacent on the open corridor side so robot reaches cleanly)
  for (const o of floor.obstacles || []) {
    if (!o.num && !o.name?.toLowerCase().includes('bed')) continue;
    const label = o.name || `Bed ${o.num}`;
    if (seen.has(label)) continue;
    seen.add(label);

    const cx = Math.round(o.x + o.w / 2);
    const cy = Math.round(o.y + o.h / 2);
    const dx = cx < 500 ? 1 : -1;
    const dy = cy < 250 ? 1 : -1;
    const tx = Math.max(35, Math.min(965, o.x + (dx > 0 ? o.w + 14 : -14)));
    const ty = Math.max(35, Math.min(465, o.y + (dy > 0 ? o.h + 14 : -14)));
    beds.push({ name: label, x: Math.round(tx), y: Math.round(ty), kind: 'bed' });
  }

  // Presets on Test map or if beds empty
  if (beds.length === 0 && rooms.length <= 1) {
    beds.push(
      { name: 'Point A', x: 250, y: 200, kind: 'bed' },
      { name: 'Point B', x: 750, y: 200, kind: 'bed' },
      { name: 'Point C', x: 500, y: 380, kind: 'bed' },
    );
  }

  return { rooms, beds };
}

export function getBedDestinations(floor) {
  const { rooms, beds } = getFloorLocations(floor);
  return [...beds, ...rooms];
}

export const ORDER_STATUS_META = {
  SENT_TO_PHARMACY: {
    label: 'Requested',
    short: 'Preparing',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.16)',
    cardBg: '#001e34',
    cardBorder: '#00426b',
    step: 1,
  },
  READY: {
    label: 'Ready for Pickup',
    short: 'Kept Ready',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.16)',
    cardBg: '#00223b',
    cardBorder: 'rgba(56, 189, 248, 0.45)',
    step: 2,
  },
  LOADED: {
    label: 'Loaded in Rack',
    short: 'On the Way',
    color: '#818cf8',
    bg: 'rgba(129, 140, 248, 0.18)',
    cardBg: '#091f3a',
    cardBorder: 'rgba(129, 140, 248, 0.5)',
    step: 3,
  },
  DELIVERED: {
    label: 'Completed',
    short: 'Completed',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.16)',
    cardBg: 'rgba(51, 65, 85, 0.45)',
    cardBorder: '#64748b',
    step: 4,
  },
};
