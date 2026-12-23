// Helper utilities for hospital map locations, pharmacy points & rack defaults

export const AVAILABLE_RACKS = [
  { id: 'Rack 1', short: '1', pos: 'Top', label: 'Rack 1 (Top)', desc: 'Rack 1 — Top Compartment' },
  { id: 'Rack 2', short: '2', pos: 'Mid', label: 'Rack 2 (Mid)', desc: 'Rack 2 — Middle Compartment' },
  { id: 'Rack 3', short: '3', pos: 'Bottom', label: 'Rack 3 (Bottom)', desc: 'Rack 3 — Bottom Compartment' },
];

export const COMMON_MEDICINES = [
  'Paracetamol 500mg',
  'Amoxicillin 250mg',
  'Insulin Glargine Vial',
  'Normal Saline IV 500ml',
  'Azithromycin 500mg',
  'Ibuprofen 400mg',
  'Omeprazole 20mg',
  'Ceftriaxone 1g Inj',
  'Dextrose 5% IV',
  'Bandage & Dressing Kit',
  'Aspirin 75mg',
  'Ondansetron 4mg',
];

export function getPharmacyPoint(floor) {
  if (!floor) return { x: 580, y: 355, name: 'Pharmacy' };

  // Prefer spawnPoint if it's already labeled as Pharmacy
  if (floor.spawnPoint?.label?.toLowerCase().includes('pharm')) {
    return { x: floor.spawnPoint.x, y: floor.spawnPoint.y, name: 'Pharmacy' };
  }

  // Otherwise check doors leading to a pharmacy room
  const pharmDoor = (floor.doors || []).find(
    d => d.roomId?.toLowerCase().includes('pharm') || d.name?.toLowerCase().includes('pharm')
  );
  if (pharmDoor?.inside) {
    return { x: pharmDoor.inside.x, y: pharmDoor.inside.y, name: 'Pharmacy' };
  }

  // Otherwise check pharmacy room center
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

  // Fallback to floor spawn point
  const sp = floor.spawnPoint || { x: 500, y: 250, label: 'Home Station' };
  return { x: sp.x, y: sp.y, name: sp.label || 'Pharmacy / Home' };
}

export function getPharmacyRoomRect(floor) {
  if (!floor) return null;
  return (floor.rooms || []).find(
    r => r.id?.toLowerCase().includes('pharm') || r.name?.toLowerCase().includes('pharm')
  ) || null;
}

export function getLocationLabel(floor, x, y) {
  if (!floor) return `(${Math.round(x)}, ${Math.round(y)})`;

  // Check spawn point
  if (floor.spawnPoint && Math.hypot(x - floor.spawnPoint.x, y - floor.spawnPoint.y) <= 22) {
    return floor.spawnPoint.label || 'HOME';
  }

  // Check nearby bed/obstacle
  for (const obs of floor.obstacles || []) {
    if (obs.num || obs.name?.toLowerCase().includes('bed')) {
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2;
      if (Math.hypot(x - cx, y - cy) <= 55) {
        return obs.name || `Bed ${obs.num}`;
      }
    }
  }

  // Check room containment
  for (const r of floor.rooms || []) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return r.name;
    }
  }

  return `(${Math.round(x)}, ${Math.round(y)})`;
}

export function getBedDestinations(floor) {
  if (!floor) return [];
  const results = [];
  const seen = new Set();

  // First add explicit presets
  for (const p of floor.presets || []) {
    if (!seen.has(p.name)) {
      seen.add(p.name);
      results.push({ name: p.name, x: p.x, y: p.y });
    }
  }

  // Add beds from obstacles (pick slightly outside the bed box on the open side)
  for (const o of floor.obstacles || []) {
    if (!o.num && !o.name?.toLowerCase().includes('bed')) continue;
    const label = o.name || `Bed ${o.num}`;
    if (seen.has(label)) continue;
    seen.add(label);

    const cx = Math.round(o.x + o.w / 2);
    const cy = Math.round(o.y + o.h / 2);
    // Shift slightly toward floor center so target isn't buried inside the bed obstacle
    const dx = cx < 500 ? 1 : -1;
    const dy = cy < 250 ? 1 : -1;
    const tx = Math.max(35, Math.min(965, o.x + (dx > 0 ? o.w + 18 : -18)));
    const ty = Math.max(35, Math.min(465, o.y + (dy > 0 ? o.h + 18 : -18)));
    results.push({ name: label, x: Math.round(tx), y: Math.round(ty) });
  }

  // Fallback if no presets/beds (e.g. Test map)
  if (results.length === 0) {
    results.push(
      { name: 'Test Point A', x: 250, y: 200 },
      { name: 'Test Point B', x: 750, y: 200 },
      { name: 'Test Point C', x: 500, y: 380 },
    );
  }

  return results;
}

export const ORDER_STATUS_META = {
  SENT_TO_PHARMACY: {
    label: 'Sent to Pharmacy',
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
    short: 'En Route',
    color: '#818cf8',
    bg: 'rgba(129, 140, 248, 0.18)',
    cardBg: '#091f3a',
    cardBorder: 'rgba(129, 140, 248, 0.5)',
    step: 3,
  },
  DELIVERED: {
    label: 'Delivered',
    short: 'Completed',
    color: '#00c885',
    bg: 'rgba(0, 200, 133, 0.18)',
    cardBg: 'rgba(0, 200, 133, 0.12)',
    cardBorder: 'rgba(0, 200, 133, 0.65)',
    step: 4,
  },
};
