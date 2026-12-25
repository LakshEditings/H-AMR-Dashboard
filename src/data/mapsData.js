// Hospital AMR Maps Configuration
// Dimensions: 1000 x 500 | Scale calibrated to Standard Hospital Bed (8 ft x 4 ft) = 80 x 40 px
export const MAP_DIMENSIONS = { width: 1000, height: 500 };
export const PIXELS_PER_FOOT = 10; // 1 ft = 10 px -> 96 ft x 46 ft inner hospital floor
export const CM_PER_FOOT = 30.48;
export const BED_DIMENSIONS_FT = { length: 8, width: 4 };
export const BOT_DIMENSIONS_CM = { length: 41, width: 38 }; // 410 x 380 mm (~1.35 ft x 1.25 ft)
export const BOT_DIMENSIONS_PX = {
  length: +((BOT_DIMENSIONS_CM.length / CM_PER_FOOT) * PIXELS_PER_FOOT).toFixed(1), // 13.5 px
  width: +((BOT_DIMENSIONS_CM.width / CM_PER_FOOT) * PIXELS_PER_FOOT).toFixed(1),   // 12.5 px
};

export const FLOORS_DATA = {
  ground: {
    id: 'ground',
    name: 'Ground Floor',
    shortName: 'G',
    description: 'Emergency, OPD Consultation, Pharmacy & Main Entrance',
    spawnPoint: { x: 560, y: 280, label: 'Central Lobby' },
    rooms: [
      { id: 'main_doc_1', name: 'Main Doc 1', x: 20, y: 20, w: 220, h: 230, color: 'rgba(59, 130, 246, 0.08)', labelPos: { x: 130, y: 120 } },
      { id: 'main_doc_2', name: 'Main Doc 2', x: 20, y: 250, w: 220, h: 230, color: 'rgba(59, 130, 246, 0.08)', labelPos: { x: 130, y: 360 } },
      { id: 'emergency_ward', name: 'Emergency Ward', x: 240, y: 20, w: 190, h: 130, color: 'rgba(239, 68, 68, 0.08)', labelPos: { x: 335, y: 85 } },
      { id: 'stairs_elevator_zone', name: 'Stairs', x: 430, y: 20, w: 210, h: 130, color: 'rgba(107, 114, 128, 0.1)', labelPos: { x: 470, y: 45 } },
      { id: 'elevator', name: 'Elevator', x: 500, y: 60, w: 80, h: 90, color: 'rgba(16, 185, 129, 0.12)', labelPos: { x: 540, y: 105 } },
      { id: 'x_ray', name: 'X Ray', x: 640, y: 20, w: 110, h: 130, color: 'rgba(139, 92, 246, 0.08)', labelPos: { x: 695, y: 85 } },
      { id: 'injection_room', name: 'Injection Room', x: 750, y: 20, w: 100, h: 130, color: 'rgba(236, 72, 153, 0.08)', labelPos: { x: 800, y: 85 } },
      { id: 'pharmacy', name: 'PHARMACY', x: 850, y: 20, w: 130, h: 460, color: 'rgba(16, 185, 129, 0.08)', labelPos: { x: 915, y: 250 }, isVerticalText: true },
    ],
    obstacles: [
      { id: 'lobby_left', name: 'Patients Waiting Lobby', x: 285, y: 220, w: 125, h: 210, color: 'rgba(239, 68, 68, 0.12)', border: '#dc2626' },
      { id: 'lobby_right', name: 'Patients Waiting Lobby', x: 645, y: 175, w: 145, h: 115, color: 'rgba(239, 68, 68, 0.12)', border: '#dc2626' },
      { id: 'reception', name: 'Reception', x: 640, y: 340, w: 155, h: 120, color: 'rgba(15, 23, 42, 0.25)', border: '#0f172a' },
      { id: 'stairs_left', name: 'Stairs Run', x: 435, y: 25, w: 60, h: 120, color: 'rgba(239, 68, 68, 0.15)', border: '#dc2626' },
      { id: 'stairs_top', name: 'Stairs Landing', x: 495, y: 25, w: 90, h: 30, color: 'rgba(239, 68, 68, 0.15)', border: '#dc2626' },
      { id: 'stairs_right', name: 'Stairs Run', x: 585, y: 25, w: 50, h: 120, color: 'rgba(239, 68, 68, 0.15)', border: '#dc2626' },
    ],
    walls: [
      [20, 20, 980, 20], [980, 20, 980, 480], [980, 480, 640, 480], [420, 480, 20, 480], [20, 480, 20, 20],
      [240, 20, 240, 130], [240, 170, 240, 330], [240, 370, 240, 480], [20, 250, 240, 250],
      [240, 150, 320, 150], [360, 150, 500, 150], [580, 150, 660, 150], [710, 150, 770, 150], [820, 150, 850, 150],
      [430, 20, 430, 150], [500, 60, 500, 150], [580, 60, 580, 150], [500, 60, 580, 60], [640, 20, 640, 150], [750, 20, 750, 150],
      [850, 20, 850, 230], [850, 270, 850, 480],
    ],
    doors: [
      { id: 'd_doc1', name: 'Main Doc 1 Door', roomId: 'main_doc_1', x1: 240, y1: 135, x2: 240, y2: 175, entry: { x: 265, y: 155 }, inside: { x: 215, y: 155 } },
      { id: 'd_doc2', name: 'Main Doc 2 Door', roomId: 'main_doc_2', x1: 240, y1: 335, x2: 240, y2: 375, entry: { x: 265, y: 355 }, inside: { x: 215, y: 355 } },
      { id: 'd_emerg', name: 'Emergency Door', roomId: 'emergency_ward', x1: 325, y1: 150, x2: 365, y2: 150, entry: { x: 345, y: 175 }, inside: { x: 345, y: 125 } },
      { id: 'd_elev', name: 'Elevator Door', roomId: 'elevator', x1: 520, y1: 150, x2: 560, y2: 150, entry: { x: 540, y: 175 }, inside: { x: 540, y: 110 } },
      { id: 'd_xray', name: 'X-Ray Door', roomId: 'x_ray', x1: 670, y1: 150, x2: 710, y2: 150, entry: { x: 690, y: 175 }, inside: { x: 690, y: 125 } },
      { id: 'd_inj', name: 'Injection Room Door', roomId: 'injection_room', x1: 775, y1: 150, x2: 815, y2: 150, entry: { x: 795, y: 175 }, inside: { x: 795, y: 125 } },
      { id: 'd_pharm', name: 'Pharmacy Door', roomId: 'pharmacy', x1: 850, y1: 235, x2: 850, y2: 275, entry: { x: 825, y: 255 }, inside: { x: 875, y: 255 } },
      { id: 'd_ent', name: 'Main Entrance', roomId: 'lobby', x1: 420, y1: 480, x2: 640, y2: 480, entry: { x: 530, y: 450 }, inside: { x: 530, y: 490 } },
    ],
    presets: [
      { name: 'Central Lobby', x: 560, y: 280, waitSec: 3, mode: 'Timer' },
      { name: 'Main Doc 1', x: 170, y: 140, waitSec: 4, mode: 'Start' },
      { name: 'Main Doc 2', x: 170, y: 350, waitSec: 4, mode: 'Start' },
      { name: 'Emergency Ward', x: 335, y: 90, waitSec: 3, mode: 'Start' },
      { name: 'Pharmacy Dispatch', x: 910, y: 255, waitSec: 5, mode: 'Start' },
    ]
  },

  first: {
    id: 'first',
    name: 'First Floor',
    shortName: '1F',
    description: 'ICU Wards, Clinical Laboratory & Multi-Bed Critical Care',
    spawnPoint: { x: 530, y: 230, label: 'Central Corridor' },
    rooms: [
      { id: 'icu_ward_1', name: 'ICU Ward 1', x: 20, y: 20, w: 220, h: 460, color: 'rgba(234, 179, 8, 0.08)', labelPos: { x: 130, y: 230 } },
      { id: 'injection_room_1', name: 'Injection Room', x: 240, y: 20, w: 190, h: 130, color: 'rgba(236, 72, 153, 0.08)', labelPos: { x: 335, y: 85 } },
      { id: 'stairs_elevator_zone', name: 'Stairs', x: 430, y: 20, w: 200, h: 130, color: 'rgba(107, 114, 128, 0.1)', labelPos: { x: 470, y: 45 } },
      { id: 'elevator', name: 'Elevator', x: 500, y: 60, w: 80, h: 90, color: 'rgba(16, 185, 129, 0.12)', labelPos: { x: 540, y: 105 } },
      { id: 'icu_ward_2', name: 'ICU Ward 2', x: 630, y: 20, w: 350, h: 460, color: 'rgba(234, 179, 8, 0.08)', labelPos: { x: 800, y: 230 } },
      { id: 'lab_1', name: 'Lab', x: 240, y: 310, w: 390, h: 170, color: 'rgba(59, 130, 246, 0.08)', labelPos: { x: 435, y: 400 } },
    ],
    obstacles: [
      // Standard 8ft x 4ft beds (80 x 40 px at 10 px/ft)
      { id: 'icu1_b1', name: 'Bed 1', x: 35, y: 35, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 1, numColor: '#713f12' },
      { id: 'icu1_b2', name: 'Bed 2', x: 135, y: 35, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 2, numColor: '#713f12' },
      { id: 'icu1_b3', name: 'Bed 3', x: 35, y: 90, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 3, numColor: '#713f12' },
      { id: 'icu1_b4', name: 'Bed 4', x: 135, y: 90, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 4, numColor: '#713f12' },
      { id: 'icu1_b5', name: 'Bed 5', x: 35, y: 145, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 5, numColor: '#713f12' },
      { id: 'icu1_b6', name: 'Bed 6', x: 135, y: 145, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 6, numColor: '#713f12' },
      { id: 'icu1_b7', name: 'Bed 7', x: 35, y: 255, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 7, numColor: '#713f12' },
      { id: 'icu1_b8', name: 'Bed 8', x: 135, y: 255, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 8, numColor: '#713f12' },
      { id: 'icu1_b9', name: 'Bed 9', x: 35, y: 315, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 9, numColor: '#713f12' },
      { id: 'icu1_b10', name: 'Bed 10', x: 135, y: 315, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 10, numColor: '#713f12' },
      { id: 'icu1_b11', name: 'Bed 11', x: 35, y: 375, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 11, numColor: '#713f12' },
      { id: 'icu1_b12', name: 'Bed 12', x: 135, y: 375, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 12, numColor: '#713f12' },
    ],
    walls: [
      [20, 20, 980, 20], [980, 20, 980, 480], [980, 480, 20, 480], [20, 480, 20, 20],
      [240, 20, 240, 180], [240, 230, 240, 480], [240, 150, 320, 150], [370, 150, 500, 150], [580, 150, 630, 150],
      [430, 20, 430, 150], [500, 60, 500, 150], [580, 60, 580, 150], [500, 60, 580, 60], [630, 20, 630, 180], [630, 230, 630, 480],
      [240, 310, 440, 310], [500, 310, 630, 310],
    ],
    doors: [
      { id: 'd_icu1', name: 'ICU Ward 1 Door', roomId: 'icu_ward_1', x1: 240, y1: 185, x2: 240, y2: 225, entry: { x: 265, y: 205 }, inside: { x: 215, y: 205 } },
      { id: 'd_inj1', name: 'Injection Room Door', roomId: 'injection_room_1', x1: 325, y1: 150, x2: 365, y2: 150, entry: { x: 345, y: 175 }, inside: { x: 345, y: 125 } },
      { id: 'd_elev1', name: 'Elevator Door', roomId: 'elevator', x1: 520, y1: 150, x2: 560, y2: 150, entry: { x: 540, y: 175 }, inside: { x: 540, y: 110 } },
      { id: 'd_icu2', name: 'ICU Ward 2 Door', roomId: 'icu_ward_2', x1: 630, y1: 185, x2: 630, y2: 225, entry: { x: 610, y: 205 }, inside: { x: 655, y: 205 } },
      { id: 'd_lab1', name: 'Lab Door', roomId: 'lab_1', x1: 445, y1: 310, x2: 495, y2: 310, entry: { x: 470, y: 290 }, inside: { x: 470, y: 335 } },
    ],
    presets: [
      { name: 'ICU 1 - Bed 3', x: 130, y: 80, waitSec: 4, mode: 'Start' },
      { name: 'ICU 2 - Bed 7', x: 720, y: 130, waitSec: 4, mode: 'Start' },
    ]
  },

  second: {
    id: 'second',
    name: 'Second Floor',
    shortName: '2F',
    description: 'General Ward, Surgery Cabins & Sterile Recovery Suites',
    spawnPoint: { x: 530, y: 230, label: 'Central Corridor' },
    rooms: [
      { id: 'general_admit', name: 'General Admit', x: 20, y: 20, w: 220, h: 460, color: 'rgba(59, 130, 246, 0.08)', labelPos: { x: 130, y: 230 } },
      { id: 'physio_room', name: 'Physio Room', x: 240, y: 20, w: 190, h: 130, color: 'rgba(16, 185, 129, 0.08)', labelPos: { x: 335, y: 85 } },
      { id: 'stairs_elevator_zone', name: 'Stairs', x: 430, y: 20, w: 210, h: 130, color: 'rgba(107, 114, 128, 0.1)', labelPos: { x: 470, y: 45 } },
      { id: 'elevator', name: 'Elevator', x: 500, y: 60, w: 80, h: 90, color: 'rgba(16, 185, 129, 0.12)', labelPos: { x: 540, y: 105 } },
      { id: 'surgery_halls', name: 'Surgery Halls', x: 640, y: 20, w: 340, h: 460, color: 'rgba(239, 68, 68, 0.08)', labelPos: { x: 800, y: 230 } },
    ],
    obstacles: [
      { id: 'gen_b1', name: 'Bed 1', x: 35, y: 40, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 1, numColor: '#713f12' },
      { id: 'gen_b2', name: 'Bed 2', x: 135, y: 40, w: 80, h: 40, color: '#facc15', border: '#ca8a04', num: 2, numColor: '#713f12' },
      { id: 'surg_c1', name: 'Surgery Cabin 1', x: 660, y: 35, w: 115, h: 90, color: '#fef08a', border: '#000' },
      { id: 'surg_c2', name: 'Surgery Cabin 2', x: 820, y: 35, w: 120, h: 90, color: '#fef08a', border: '#000' },
    ],
    walls: [
      [20, 20, 980, 20], [980, 20, 980, 480], [980, 480, 20, 480], [20, 480, 20, 20],
      [240, 20, 240, 180], [240, 230, 240, 480], [240, 150, 320, 150], [370, 150, 500, 150], [580, 150, 640, 150],
      [430, 20, 430, 150], [500, 60, 500, 150], [580, 60, 580, 150], [500, 60, 580, 60], [640, 20, 640, 180], [640, 230, 640, 480],
    ],
    doors: [
      { id: 'd_gen', name: 'General Admit Door', roomId: 'general_admit', x1: 240, y1: 185, x2: 240, y2: 225, entry: { x: 265, y: 205 }, inside: { x: 215, y: 205 } },
      { id: 'd_physio', name: 'Physio Room Door', roomId: 'physio_room', x1: 325, y1: 150, x2: 365, y2: 150, entry: { x: 345, y: 175 }, inside: { x: 345, y: 125 } },
      { id: 'd_elev2', name: 'Elevator Door', roomId: 'elevator', x1: 520, y1: 150, x2: 560, y2: 150, entry: { x: 540, y: 175 }, inside: { x: 540, y: 110 } },
      { id: 'd_surg', name: 'Surgery Halls Door', roomId: 'surgery_halls', x1: 640, y1: 185, x2: 640, y2: 225, entry: { x: 615, y: 205 }, inside: { x: 665, y: 205 } },
    ],
    presets: [
      { name: 'Surgery Cabin 2', x: 790, y: 90, waitSec: 4, mode: 'Start' },
    ]
  },

  // ── NEW 3RD FLOOR (ICU BED WARD FROM USER DIAGRAM) ──
  third: {
    id: 'third',
    name: '3rd Floor (ICU Bed Ward)',
    shortName: '3F',
    description: 'ICU Critical Care Ward with Central Blue Barriers & Beds 1-12',
    spawnPoint: { x: 160, y: 160, label: '3F Station Dot' },
    rooms: [
      { id: 'icu_ward_3f', name: 'ICU Bed Ward', x: 20, y: 20, w: 960, h: 460, color: '#f8fafc', labelPos: { x: 500, y: 40 } },
    ],
    obstacles: [
      // ── THE BLUE BARRIERS (SOLID BLUE OBSTACLES — BOT CANNOT CROSS!) ──
      { id: 'blue_v_main', name: 'Blue Entry Barrier', x: 30, y: 30, w: 35, h: 440, color: '#0099cc', border: '#002b49' },
      { id: 'blue_sq_sub', name: 'Blue Sub-Block', x: 65, y: 200, w: 65, h: 90, color: '#0099cc', border: '#002b49' },
      { id: 'blue_h_top', name: 'Top Blue Barrier', x: 230, y: 210, w: 640, h: 32, color: '#0099cc', border: '#002b49' },
      { id: 'blue_h_bot', name: 'Bottom Blue Barrier', x: 230, y: 258, w: 640, h: 32, color: '#0099cc', border: '#002b49' },

      // ── TOP ROW BEDS (1 to 6) — Standard 8ft x 4ft (80 x 40 px) ──
      { id: 'b_1', name: 'Bed 1', x: 230, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 1 },
      { id: 'b_2', name: 'Bed 2', x: 325, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 2 },
      { id: 'b_3', name: 'Bed 3', x: 455, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 3 },
      { id: 'b_4', name: 'Bed 4', x: 550, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 4 },
      { id: 'b_5', name: 'Bed 5', x: 680, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 5 },
      { id: 'b_6', name: 'Bed 6', x: 775, y: 100, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 6 },

      // ── BOTTOM ROW BEDS (7 to 12) — Standard 8ft x 4ft (80 x 40 px) ──
      { id: 'b_7', name: 'Bed 7', x: 230, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 7 },
      { id: 'b_8', name: 'Bed 8', x: 325, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 8 },
      { id: 'b_9', name: 'Bed 9', x: 455, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 9 },
      { id: 'b_10', name: 'Bed 10', x: 550, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 10 },
      { id: 'b_11', name: 'Bed 11', x: 680, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 11 },
      { id: 'b_12', name: 'Bed 12', x: 775, y: 355, w: 80, h: 40, color: '#ffffff', border: '#000000', num: 12 },

      // ── RIGHT SIDE BLOCKS ──
      { id: 'b_r1', name: 'Right Station 1', x: 880, y: 40, w: 55, h: 140, color: '#ffffff', border: '#000000' },
      { id: 'b_r2', name: 'Right Station 2', x: 880, y: 320, w: 55, h: 140, color: '#ffffff', border: '#000000' },
    ],
    walls: [
      [20, 20, 980, 20], [980, 20, 980, 480], [980, 480, 20, 480], [20, 480, 20, 20]
    ],
    doors: [
      { id: 'd_3f_entry', name: '3F Ward Door', roomId: 'icu_ward_3f', x1: 20, y1: 220, x2: 20, y2: 280, entry: { x: 50, y: 250 }, inside: { x: 100, y: 250 } }
    ],
    presets: [
      { name: 'Bed 1 Delivery', x: 272, y: 170, waitSec: 4, mode: 'Start' },
      { name: 'Bed 4 Delivery', x: 592, y: 170, waitSec: 4, mode: 'Start' },
      { name: 'Bed 8 Delivery', x: 367, y: 320, waitSec: 4, mode: 'Start' },
      { name: 'Bed 11 Delivery', x: 722, y: 320, waitSec: 4, mode: 'Start' },
    ]
  },

  // ── NEW BIT MAP (FROM USER BLUEPRINT) ──
  bitmap: {
    id: 'bitmap',
    name: 'BIT Map',
    shortName: 'BIT',
    description: 'BIT Hospital Ward: Doctor 1 & 2, Injection Room, RestRoom, Girls Bed Side (Beds 1-6), Boys Bed Side (Beds 7, 9-12), Pharmacy & Store Room',
    wallColor: '#000000',
    wallWidth: 4,
    doorColor: '#ef4444',
    spawnPoint: { x: 580, y: 355, label: 'Pharmacy Home Station' },
    rooms: [
      { id: 'restroom_tl', name: 'Restroom', x: 20, y: 20, w: 246, h: 105, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 140, y: 70 }, labelColor: '#ef4444', fontSize: 22 },
      { id: 'girls_bed_side', name: 'Girls Bed Side', x: 20, y: 125, w: 246, h: 355, color: '#ffffff', labelPos: { x: 180, y: 240 }, labelColor: '#ef4444', fontSize: 16 },
      { id: 'doctor_1', name: 'Doctor 1', x: 266, y: 20, w: 104, h: 147, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 318, y: 80 }, labelColor: '#ef4444', fontSize: 13 },
      { id: 'injection_room_bit', name: 'Injection Room', x: 370, y: 20, w: 110, h: 147, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 425, y: 80 }, labelColor: '#ef4444', fontSize: 13 },
      { id: 'doctor_2', name: 'Doctor 2', x: 480, y: 20, w: 100, h: 147, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 530, y: 80 }, labelColor: '#ef4444', fontSize: 13 },
      { id: 'restroom_top', name: 'RestRoom', x: 580, y: 20, w: 150, h: 147, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 655, y: 80 }, labelColor: '#ef4444', fontSize: 18 },
      { id: 'boys_bed_side', name: 'Boys Bed Side', x: 730, y: 20, w: 250, h: 360, color: '#ffffff', labelPos: { x: 805, y: 195 }, labelColor: '#ef4444', fontSize: 16 },
      { id: 'stairs_bit', name: 'Stairs', x: 266, y: 268, w: 98, h: 212, color: 'rgba(0, 0, 0, 0.03)', labelPos: { x: 285, y: 295 }, labelColor: '#ef4444', fontSize: 14, isVerticalLetters: true },
      { id: 'pharmacy_bit', name: 'Pharmacy', x: 510, y: 268, w: 140, h: 212, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 580, y: 395 }, labelColor: '#ef4444', fontSize: 17 },
      { id: 'store_room_bit', name: 'Store Room', x: 650, y: 268, w: 80, h: 212, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 690, y: 380 }, labelColor: '#ef4444', fontSize: 15 },
      { id: 'restroom_br', name: 'Restroom', x: 730, y: 380, w: 250, h: 100, color: 'rgba(239, 68, 68, 0.04)', labelPos: { x: 855, y: 430 }, labelColor: '#ef4444', fontSize: 22 },
    ],
    obstacles: [
      // ── GIRLS BED SIDE BEDS (1 to 6) — Standard 8ft x 4ft (80 x 40 px), Blue Outline ──
      { id: 'bit_b1', name: 'Bed 1', x: 35, y: 150, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 1, numColor: '#0077cc' },
      { id: 'bit_b2', name: 'Bed 2', x: 35, y: 225, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 2, numColor: '#0077cc' },
      { id: 'bit_b3', name: 'Bed 3', x: 35, y: 300, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 3, numColor: '#0077cc' },
      { id: 'bit_b4', name: 'Bed 4', x: 35, y: 375, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 4, numColor: '#0077cc' },
      { id: 'bit_b5', name: 'Bed 5', x: 165, y: 355, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 5, numColor: '#0077cc' },
      { id: 'bit_b6', name: 'Bed 6', x: 165, y: 425, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 6, numColor: '#0077cc' },

      // ── BOYS BED SIDE BEDS (7, 9, 10, 11, 12 — Standard 8ft x 4ft) ──
      { id: 'bit_b7', name: 'Bed 7', x: 755, y: 40, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 7, numColor: '#0077cc' },
      { id: 'bit_b9', name: 'Bed 9', x: 880, y: 40, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 9, numColor: '#0077cc' },
      { id: 'bit_b10', name: 'Bed 10', x: 880, y: 135, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 10, numColor: '#0077cc' },
      { id: 'bit_b11', name: 'Bed 11', x: 880, y: 235, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 11, numColor: '#0077cc' },
      { id: 'bit_b12', name: 'Bed 12', x: 880, y: 325, w: 80, h: 40, color: 'rgba(0, 153, 255, 0.08)', border: '#00a8ff', strokeWidth: 2.5, num: 12, numColor: '#0077cc' },

      // ── CENTRAL SOLID OBSTACLES: BLACK BLOCK & 3 VERTICAL PILLARS ──
      { id: 'bit_block', name: 'Black Block', x: 368, y: 285, w: 32, h: 32, color: '#000000', border: '#000000' },
      { id: 'bit_p1', name: 'Pillar 1', x: 368, y: 334, w: 16, h: 130, color: '#ffffff', border: '#000000', strokeWidth: 3 },
      { id: 'bit_p2', name: 'Pillar 2', x: 408, y: 332, w: 16, h: 130, color: '#ffffff', border: '#000000', strokeWidth: 3 },
      { id: 'bit_p3', name: 'Pillar 3', x: 442, y: 330, w: 16, h: 132, color: '#ffffff', border: '#000000', strokeWidth: 3 },

      // ── STAIRS & CLOSED RESTROOMS (No entry) ──
      { id: 'bit_stairs', name: 'Stairs', x: 266, y: 268, w: 98, h: 212, color: 'transparent', border: '#000000' },
      { id: 'bit_restroom_tl', name: 'Restroom TL', x: 20, y: 20, w: 246, h: 105, color: '#ffffff', border: '#000000' },
      { id: 'bit_restroom_br', name: 'Restroom BR', x: 730, y: 380, w: 250, h: 100, color: '#ffffff', border: '#000000' }
    ],
    walls: [
      // Perimeter
      [20, 20, 980, 20], [980, 20, 980, 480], [20, 480, 378, 480], [510, 480, 980, 480], [20, 20, 20, 480],
      // Top rooms dividers
      [266, 20, 266, 170], [370, 20, 370, 167], [480, 20, 480, 167], [580, 20, 580, 167], [730, 20, 730, 170],
      // Top rooms corridor wall segments (between red doors)
      [266, 167, 279, 167], [346, 167, 393, 167], [467, 167, 497, 167], [570, 167, 600, 167], [649, 167, 678, 167], [726, 167, 730, 167],
      // Restroom top left
      [20, 125, 266, 125],
      // Stairs
      [266, 268, 364, 268], [364, 268, 364, 480], [266, 268, 266, 480],
      // Pharmacy & Store Room
      [510, 268, 510, 480], [650, 268, 650, 480], [730, 268, 730, 480],
      [510, 268, 522, 268], [595, 268, 650, 268],
      [650, 268, 663, 268], [725, 268, 730, 268],
      // Boys Bed Side / Bottom Restroom
      [730, 266, 730, 380], [730, 380, 980, 380], [730, 380, 730, 480]
    ],
    doors: [
      // RED DOORS (Robot passes ONLY through these doors)
      { id: 'd_bit_doc1', name: 'Doctor 1 Door', roomId: 'doctor_1', x1: 279, y1: 167, x2: 346, y2: 167, color: '#ef4444', entry: { x: 312, y: 195 }, inside: { x: 312, y: 135 } },
      { id: 'd_bit_inj', name: 'Injection Room Door', roomId: 'injection_room_bit', x1: 393, y1: 167, x2: 467, y2: 167, color: '#ef4444', entry: { x: 430, y: 195 }, inside: { x: 430, y: 135 } },
      { id: 'd_bit_doc2', name: 'Doctor 2 Door', roomId: 'doctor_2', x1: 497, y1: 167, x2: 570, y2: 167, color: '#ef4444', entry: { x: 533, y: 195 }, inside: { x: 533, y: 135 } },
      { id: 'd_bit_rest_top1', name: 'RestRoom Door 1', roomId: 'restroom_top', x1: 600, y1: 167, x2: 649, y2: 167, color: '#ef4444', entry: { x: 625, y: 195 }, inside: { x: 625, y: 135 } },
      { id: 'd_bit_rest_top2', name: 'RestRoom Door 2', roomId: 'restroom_top', x1: 678, y1: 167, x2: 726, y2: 167, color: '#ef4444', entry: { x: 702, y: 195 }, inside: { x: 702, y: 135 } },
      { id: 'd_bit_girls', name: 'Girls Bed Side Door', roomId: 'girls_bed_side', x1: 266, y1: 170, x2: 266, y2: 268, color: '#ef4444', entry: { x: 295, y: 218 }, inside: { x: 235, y: 218 } },
      { id: 'd_bit_boys', name: 'Boys Bed Side Door', roomId: 'boys_bed_side', x1: 730, y1: 165, x2: 730, y2: 266, color: '#ef4444', entry: { x: 700, y: 215 }, inside: { x: 760, y: 215 } },
      { id: 'd_bit_pharm', name: 'Pharmacy Door', roomId: 'pharmacy_bit', x1: 522, y1: 268, x2: 595, y2: 268, color: '#ef4444', entry: { x: 550, y: 215 }, inside: { x: 550, y: 300 } },
      { id: 'd_bit_store', name: 'Store Room Door', roomId: 'store_room_bit', x1: 663, y1: 268, x2: 725, y2: 268, color: '#ef4444', entry: { x: 694, y: 215 }, inside: { x: 694, y: 300 } },
      { id: 'd_bit_entrance', name: 'Main Entrance Door', roomId: 'corridor', x1: 378, y1: 480, x2: 510, y2: 480, color: '#ef4444', entry: { x: 444, y: 450 }, inside: { x: 444, y: 490 } }
    ],
    presets: [
      { id: 'bit-wp-1', name: 'Stop 1 (Bed 12)', x: 914, y: 315, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
      { id: 'bit-wp-2', name: 'Stop 2 (Bed 11)', x: 916, y: 296, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
      { id: 'bit-wp-3', name: 'Stop 3 (Bed 10)', x: 913, y: 207, floorId: 'bitmap', mode: 'Timer', waitSec: 3, color: '#f97316' },
    ]
  },

  // ── TEST ARENA MAP ──
  test: {
    id: 'test',
    name: 'Test',
    shortName: 'TST',
    description: 'Open Test Zone for pathfinding, localization, and waypoint validation',
    spawnPoint: { x: 500, y: 250, label: 'Test Home Station' },
    rooms: [
      { id: 'test_arena', name: 'Test Area', x: 20, y: 20, w: 960, h: 460, color: '#f8fafc', labelPos: { x: 500, y: 48 }, labelColor: '#64748b', fontSize: 16 },
    ],
    obstacles: [],
    walls: [
      [20, 20, 980, 20], [980, 20, 980, 480], [980, 480, 20, 480], [20, 480, 20, 20],
    ],
    doors: [],
    presets: [],
  }
};
