// ─────────────────────────────────────────────────────────────
//  MUSEUM LAYOUT — everything is defined here, in metres.
//  x = east (right), z = south (down on the minimap).
//  The player starts in the Lobby at the south end, looking north.
//
//  Rooms share walls: two rooms that touch along a line are
//  separated by a wall, and a `door` placed on that line cuts an
//  opening through both walls. Frames are auto-hung along walls
//  according to each room's `hang` settings.
// ─────────────────────────────────────────────────────────────
export type Pt = [number, number]

export type FloorKind = 'marble' | 'darkMarble' | 'wood' | 'parquet'

export interface Door {
  x: number // centre of the opening, on the shared wall line
  z: number
  w: number // width
  h: number // total height (arched top)
}

export interface Skylight {
  x: number
  z: number
  w?: number // rectangle
  d?: number
  r?: number // or circle (oculus)
}

export interface PropSpec {
  type: 'bench' | 'plant' | 'pedestal' | 'tree' | 'fountain'
  x: number
  z: number
  rot?: number // radians around Y
  variant?: 'sphere' | 'knot' | 'vase'
}

export interface HangSettings {
  spacing: number // ideal distance between frame centres
  every?: number // use only every Nth wall (for faceted rooms)
  scale?: number // frame size multiplier
  margin?: number // clearance from wall corners (default 0.9)
}

export interface Room {
  id: string
  name: string
  polygon: Pt[]
  height: number
  floor: FloorKind
  open?: boolean // no ceiling (atrium)
  skylights?: Skylight[]
  hang?: HangSettings
  props?: PropSpec[]
}

// Rotunda: a 24-gon circle with one flat chord on the west side for the door.
function rotundaPoly(cx: number, cz: number, r: number): Pt[] {
  const pts: Pt[] = []
  for (let k = 0; k < 24; k++) {
    if (k === 12) continue // flat chord at 180°
    const a = (k * Math.PI * 2) / 24
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
  }
  return pts
}
const ROT_R = 8
const ROT_CX = 2.5 + Math.cos(Math.PI / 12) * ROT_R // chord sits exactly on x = 2.5
const ROT_CZ = -34

export const rooms: Room[] = [
  {
    id: 'lobby',
    name: 'Entrance Lobby',
    polygon: [[-6, 0], [6, 0], [6, 10], [-6, 10]],
    height: 6,
    floor: 'marble',
    skylights: [{ x: -3, z: 5, w: 2.2, d: 6 }, { x: 3, z: 5, w: 2.2, d: 6 }],
    hang: { spacing: 4.1 },
    props: [
      { type: 'plant', x: -5.3, z: 0.9 }, { type: 'plant', x: 5.3, z: 0.9 },
      { type: 'plant', x: -5.3, z: 9.1 }, { type: 'plant', x: 5.3, z: 9.1 },
      { type: 'bench', x: -4.4, z: 5, rot: Math.PI / 2 }, { type: 'bench', x: 4.4, z: 5, rot: Math.PI / 2 },
      { type: 'pedestal', x: -3.4, z: 1.6, variant: 'vase' }, { type: 'pedestal', x: 3.4, z: 1.6, variant: 'sphere' },
    ],
  },
  {
    id: 'spine1',
    name: 'Central Corridor',
    polygon: [[-2.5, -12], [2.5, -12], [2.5, 0], [-2.5, 0]],
    height: 4.6,
    floor: 'marble',
    skylights: [{ x: 0, z: -6, w: 1.2, d: 8 }],
    hang: { spacing: 3 },
    props: [{ type: 'plant', x: -2.1, z: -11.5 }, { type: 'plant', x: 2.1, z: -11.5 }],
  },
  {
    id: 'atrium',
    name: 'The Atrium',
    polygon: [[-8, -26], [8, -26], [8, -12], [-8, -12]],
    height: 6.5,
    floor: 'darkMarble',
    open: true,
    hang: { spacing: 4.1 },
    props: [
      { type: 'fountain', x: 0, z: -19 },
      { type: 'tree', x: -5.2, z: -16 }, { type: 'tree', x: 5.2, z: -16 },
      { type: 'tree', x: -5.2, z: -22 }, { type: 'tree', x: 5.2, z: -22 },
      { type: 'bench', x: -3.4, z: -19, rot: Math.PI / 2 }, { type: 'bench', x: 3.4, z: -19, rot: Math.PI / 2 },
    ],
  },
  {
    id: 'square',
    name: 'The Square Gallery',
    polygon: [[-12.5, -11], [-2.5, -11], [-2.5, -1], [-12.5, -1]],
    height: 4.8,
    floor: 'wood',
    skylights: [{ x: -7.5, z: -6, w: 4, d: 4 }],
    hang: { spacing: 4.1 },
    props: [
      { type: 'bench', x: -7.5, z: -6, rot: 0 },
      { type: 'plant', x: -11.7, z: -10.2 }, { type: 'plant', x: -3.3, z: -10.2 },
      { type: 'pedestal', x: -11.5, z: -1.9, variant: 'knot' },
    ],
  },
  {
    id: 'ell',
    name: 'The L Gallery',
    polygon: [[2.5, -12], [14.5, -12], [14.5, -5], [8.5, -5], [8.5, -1], [2.5, -1]],
    height: 4.8,
    floor: 'parquet',
    skylights: [{ x: 5.5, z: -6.5, w: 2, d: 6 }, { x: 11.5, z: -8.5, w: 3, d: 3 }],
    hang: { spacing: 4.8 },
    props: [
      { type: 'bench', x: 5.5, z: -6.5, rot: Math.PI / 2 }, { type: 'bench', x: 11.5, z: -8.5, rot: 0 },
      { type: 'plant', x: 13.7, z: -11.2 }, { type: 'plant', x: 7.8, z: -1.8 },
    ],
  },
  {
    id: 'spine2',
    name: 'Northern Passage',
    polygon: [[-2.5, -44], [2.5, -44], [2.5, -26], [-2.5, -26]],
    height: 4.6,
    floor: 'marble',
    skylights: [{ x: 0, z: -35, w: 1.2, d: 10 }],
    hang: { spacing: 3.2, margin: 0.7 },
    props: [{ type: 'plant', x: -2.1, z: -43.4 }, { type: 'plant', x: 2.1, z: -43.4 }],
  },
  {
    id: 'hall',
    name: 'The Long Hall',
    polygon: [[-26, -37], [-2.5, -37], [-2.5, -31], [-26, -31]],
    height: 4.4,
    floor: 'marble',
    skylights: [{ x: -20, z: -34, w: 3, d: 2.4 }, { x: -14, z: -34, w: 3, d: 2.4 }, { x: -8, z: -34, w: 3, d: 2.4 }],
    hang: { spacing: 4.3 },
    props: [
      { type: 'bench', x: -20, z: -34 }, { type: 'bench', x: -14, z: -34 }, { type: 'bench', x: -8, z: -34 },
      { type: 'plant', x: -25.2, z: -31.8 }, { type: 'plant', x: -25.2, z: -36.2 },
    ],
  },
  {
    id: 'rotunda',
    name: 'The Rotunda',
    polygon: rotundaPoly(ROT_CX, ROT_CZ, ROT_R),
    height: 7,
    floor: 'darkMarble',
    skylights: [{ x: ROT_CX, z: ROT_CZ, r: 2.6 }],
    hang: { spacing: 2, every: 3, scale: 0.9, margin: 0.15 },
    props: [
      { type: 'pedestal', x: ROT_CX, z: ROT_CZ, variant: 'knot' },
      { type: 'bench', x: ROT_CX, z: ROT_CZ + 3.3 }, { type: 'bench', x: ROT_CX, z: ROT_CZ - 3.3 },
      { type: 'plant', x: ROT_CX + 5, z: ROT_CZ + 3.4 }, { type: 'plant', x: ROT_CX + 5, z: ROT_CZ - 3.4 },
    ],
  },
  {
    id: 'intimate',
    name: 'The Little Room',
    polygon: [[-3.5, -51], [3.5, -51], [3.5, -44], [-3.5, -44]],
    height: 3.8,
    floor: 'parquet',
    hang: { spacing: 2.6, scale: 0.85, margin: 0.6 },
    props: [
      { type: 'bench', x: 0, z: -47.5, rot: Math.PI / 2 },
      { type: 'plant', x: -3, z: -50.3 }, { type: 'plant', x: 3, z: -50.3 },
      { type: 'pedestal', x: 2.9, z: -44.9, variant: 'vase' },
    ],
  },
]

export const doors: Door[] = [
  { x: 0, z: 0, w: 4, h: 3.9 }, // lobby → central corridor
  { x: -2.5, z: -6, w: 3, h: 3.5 }, // corridor → square gallery
  { x: 2.5, z: -6, w: 3, h: 3.5 }, // corridor → L gallery
  { x: 0, z: -12, w: 4, h: 3.9 }, // corridor → atrium
  { x: 0, z: -26, w: 4, h: 3.9 }, // atrium → northern passage
  { x: -2.5, z: -34, w: 3, h: 3.5 }, // passage → long hall
  { x: 2.5, z: -34, w: 3, h: 3.5 }, // passage → rotunda
  { x: 0, z: -44, w: 2.4, h: 3.2 }, // passage → little room
]

// The "Our Story" title wall (north wall of the lobby, above the arch)
export const titleWall = { x: 0, y: 4.95, z: 0, width: 6.4 }

export const spawn = { x: 0, z: 8.6, yaw: 0 }
