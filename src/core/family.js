// The family, in Josiah's order. Shared by the TV and the phones. `color` is the name tag, `sab` the sabotage move.
export const FAMILY = [
  { id: 'josiah', name: 'JOSIAH', color: '#4f8dff', sab: 'SPIKE HEADBUTT' },
  { id: 'paige', name: 'PAIGE', color: '#f2f2f7', sab: 'HOOD YANK' },
  { id: 'rachel', name: 'RACHEL', color: '#ff4b4b', sab: 'HOOP LASSO' },
  { id: 'jackson', name: 'JACKSON', color: '#ffc63a', sab: 'BRAID WHIP' },
  { id: 'benji', name: 'BENJI', color: '#6fd35a', sab: 'CAMO AMBUSH' },
  { id: 'chloe', name: 'CHLOE', color: '#ff9350', sab: 'RING FLICK' },
  { id: 'juliet', name: 'JULIET', color: '#c58bff', sab: 'DRIVE-BY' },
  { id: 'hutch', name: 'HUTCH', color: '#3fd9d0', sab: 'CAN TOSS' },
];
export const IDS = FAMILY.map((f) => f.id);
export const byId = Object.fromEntries(FAMILY.map((f) => [f.id, f]));
