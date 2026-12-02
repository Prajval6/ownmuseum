// Turns the declarative layout into walls, colliders and frame placements.
import { rooms, doors, type Room, type Pt, type PropSpec } from '../config/layout'

export const WALL_T = 0.22 // wall thickness (extruded into the room)

export interface Opening { u: number; w: number; h: number }
export interface Wall {
  id: string
  roomId: string
  ax: number; az: number // start (on room boundary)
  dx: number; dz: number // unit direction
  nx: number; nz: number // inward normal
  L: number
  H: number
  theta: number // rotation.y for anything lying on the wall facing into the room
  openings: Opening[]
  solid: [number, number][]
}
export type FrameStyle = 'black' | 'gold' | 'white' | 'wood'
export interface FrameData {
  id: number
  roomId: string
  x: number; y: number; z: number
  theta: number
  nx: number; nz: number
  w: number; h: number // bounding box for the picture
  style: FrameStyle
  title: string
  date: string
  caption: string
}
export interface Obb { x: number; z: number; hw: number; hd: number; theta: number }
export interface Circle { x: number; z: number; r: number }

function signedArea(p: Pt[]) {
  let a = 0
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]
    a += x1 * z2 - x2 * z1
  }
  return a / 2
}
/** Polygon wound so that the interior lies to the left of each edge. */
export function orient(p: Pt[]): Pt[] {
  return signedArea(p) > 0 ? p : [...p].reverse()
}

const TITLES = ['First Hello', 'Coffee for Two', 'Rainy Afternoon', 'Golden Hour', 'The Long Way Home', 'Sunday Market', 'Borrowed Sweater', 'Train to Nowhere', 'Window Seat', 'Our Song', 'Moonlit Walk', 'Salt & Wind', 'Paper Lanterns', 'Lost in Lisbon', 'Mountain Air', 'Slow Dance', 'Midnight Snack', 'The Proposal', 'Yes', 'Cake Everywhere', 'Winter Coats', 'Matching Mugs', 'Roadside Picnic', 'Quiet Morning', 'City Lights', 'Fireside', 'First Apartment', 'Little Garden', 'Borrowed Time', 'Sunrise Swim', 'Fresh Snow', 'Harbor Light', 'Bicycle Built for Two', 'Postcards', 'The Good Chair', 'Lazy Sunday', 'Old Town', 'Wildflowers', 'Home Again', 'Blue Hour', 'Tiny Kitchen', 'Late Train', 'Orchard Day', 'Star Gazing', 'Rooftop', 'Fog & Coffee', 'Day Trip', 'Two Umbrellas', 'Dancing in the Kitchen', 'Autumn Walk', 'Candlelight', 'Beach Fire', 'Lakeside', 'Garden Gate', 'The Old Bridge', 'Birthday Eve', 'Snow Globe', 'Ferry Ride', 'Terrace', 'Forever, Sort Of']
const CAPTIONS = ['The day everything quietly changed.', 'We forgot the time, again.', 'A small moment we kept.', 'Light like honey on everything.', 'Neither of us wanted it to end.', 'Laughing at nothing at all.', 'You said it was the best day. It was.', 'Somewhere between hello and home.', 'We still talk about this one.', 'Held onto it ever since.']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SIZES: [number, number][] = [[1.5, 1.0], [0.9, 1.25], [1.15, 1.15], [1.9, 1.2], [0.8, 1.0], [1.3, 0.9], [1.0, 1.5], [1.6, 1.15], [0.95, 0.95], [1.4, 1.05]]
const STYLES: FrameStyle[] = ['gold', 'black', 'wood', 'white', 'black', 'gold', 'white', 'wood', 'gold', 'black', 'wood', 'white']

export const walls: Wall[] = []
export const frames: FrameData[] = []
export const segments: { ax: number; az: number; bx: number; bz: number }[] = []
export const boxes: Obb[] = []
export const circles: Circle[] = []
export const orientedRooms = rooms.map((r) => ({ ...r, polygon: orient(r.polygon) }))

function addProp(p: PropSpec) {
  const t = p.rot ?? 0
  switch (p.type) {
    case 'bench': boxes.push({ x: p.x, z: p.z, hw: 0.9, hd: 0.3, theta: t }); break
    case 'pedestal': boxes.push({ x: p.x, z: p.z, hw: 0.32, hd: 0.32, theta: 0 }); break
    case 'plant': circles.push({ x: p.x, z: p.z, r: 0.38 }); break
    case 'tree': circles.push({ x: p.x, z: p.z, r: 0.75 }); break
    case 'fountain': circles.push({ x: p.x, z: p.z, r: 1.75 }); break
  }
}

function build() {
  let frameCount = 0
  for (const room of orientedRooms as Room[]) {
    const P = room.polygon
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length]
      const ex = b[0] - a[0], ez = b[1] - a[1]
      const L = Math.hypot(ex, ez)
      const dx = ex / L, dz = ez / L
      const nx = -dz, nz = dx
      const openings: Opening[] = []
      for (const d of doors) {
        const rx = d.x - a[0], rz = d.z - a[1]
        const u = rx * dx + rz * dz
        const perp = rx * nx + rz * nz
        if (Math.abs(perp) < 0.06 && u - d.w / 2 >= 0.02 && u + d.w / 2 <= L - 0.02) openings.push({ u, w: d.w, h: d.h })
      }
      openings.sort((p, q) => p.u - q.u)
      const solid: [number, number][] = []
      let cur = 0
      for (const o of openings) {
        if (o.u - o.w / 2 > cur + 0.01) solid.push([cur, o.u - o.w / 2])
        cur = o.u + o.w / 2
      }
      if (cur < L - 0.01) solid.push([cur, L])
      const wall: Wall = {
        id: `${room.id}-${i}`, roomId: room.id, ax: a[0], az: a[1], dx, dz, nx, nz, L, H: room.height,
        theta: Math.atan2(-dz, dx), openings, solid,
      }
      walls.push(wall)
      // collision segments sit on the wall's inner face
      for (const [u0, u1] of solid) {
        const sx = a[0] + nx * WALL_T, sz = a[1] + nz * WALL_T
        segments.push({ ax: sx + dx * u0, az: sz + dz * u0, bx: sx + dx * u1, bz: sz + dz * u1 })
      }
    })
    room.props?.forEach(addProp)

    // hang frames
    if (!room.hang) continue
    const { spacing, every = 1, scale = 1, margin = 0.9 } = room.hang
    const roomWalls = walls.filter((w) => w.roomId === room.id)
    roomWalls.forEach((w, wi) => {
      if (wi % every !== 0) return
      for (const [u0, u1] of w.solid) {
        const s = u0 === 0 ? margin : 0.65
        const e = u1 === w.L ? margin : 0.65
        const len = u1 - e - (u0 + s)
        if (len < 1.2) continue
        const n = Math.max(1, Math.floor(len / spacing + 0.25))
        const slot = len / n
        for (let k = 0; k < n; k++) {
          const u = u0 + s + slot * (k + 0.5)
          let [fw, fh] = SIZES[(frameCount * 7 + room.id.length) % SIZES.length]
          fw *= scale * 2.0; fh *= scale * 2.0
          let maxW: number
          if (n === 1) {
            // Single frame on a span can use the full physical wall clearance up to corners/doors
            const cornerPad = room.id === 'rotunda' ? 0.04 : WALL_T + 0.08
            const leftPad = u0 === 0 ? cornerPad : 0.12
            const rightPad = u1 === w.L ? cornerPad : 0.12
            maxW = Math.max(0.6, 2 * Math.min(u - u0 - leftPad, u1 - u - rightPad) - 0.5)
          } else {
            maxW = Math.max(0.6, slot - 0.72)
          }
          if (fw > maxW) { fh *= maxW / fw; fw = maxW }
          const maxH = Math.min(3.3, w.H - 1.45)
          if (fh > maxH) { fw *= maxH / fh; fh = maxH }
          const cy = Math.max(1.62, 0.95 + fh / 2)
          const date = `${MONTHS[(frameCount * 5 + 2) % 12]} ${2019 + Math.floor(frameCount / 9)}`
          frames.push({
            id: frameCount, roomId: room.id,
            x: w.ax + w.dx * u + w.nx * WALL_T, y: cy, z: w.az + w.dz * u + w.nz * WALL_T,
            theta: w.theta, nx: w.nx, nz: w.nz, w: fw, h: fh,
            style: STYLES[(frameCount * 5 + 3) % STYLES.length],
            title: TITLES[frameCount % TITLES.length], date, caption: CAPTIONS[(frameCount * 3) % CAPTIONS.length],
          })
          boxes.push({ x: w.ax + w.dx * u + w.nx * (WALL_T + 0.05), z: w.az + w.dz * u + w.nz * (WALL_T + 0.05), hw: fw / 2 + 0.06, hd: 0.06, theta: w.theta })
          frameCount++
        }
      }
    })
  }
}
build()

// ── collision ───────────────────────────────────────────────
interface P2 { x: number; z: number }
export function resolve(p: P2, r: number) {
  for (let it = 0; it < 3; it++) {
    for (const s of segments) {
      const sx = s.bx - s.ax, sz = s.bz - s.az
      const t = Math.max(0, Math.min(1, ((p.x - s.ax) * sx + (p.z - s.az) * sz) / (sx * sx + sz * sz)))
      const cx = s.ax + sx * t, cz = s.az + sz * t
      const dx = p.x - cx, dz = p.z - cz
      const d = Math.hypot(dx, dz)
      if (d < r && d > 1e-6) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d) }
    }
    for (const c of circles) {
      const dx = p.x - c.x, dz = p.z - c.z
      const d = Math.hypot(dx, dz)
      if (d < r + c.r && d > 1e-6) { const k = (r + c.r - d) / d; p.x += dx * k; p.z += dz * k }
    }
    for (const b of boxes) {
      const cs = Math.cos(b.theta), sn = Math.sin(b.theta)
      const ax = cs, az = -sn // local x axis
      const bx = sn, bz = cs // local z axis
      const rx = p.x - b.x, rz = p.z - b.z
      const lx = rx * ax + rz * az, lz = rx * bx + rz * bz
      const qx = Math.max(-b.hw, Math.min(b.hw, lx)), qz = Math.max(-b.hd, Math.min(b.hd, lz))
      const ddx = lx - qx, ddz = lz - qz
      const d = Math.hypot(ddx, ddz)
      if (d < r && d > 1e-6) {
        const k = (r - d) / d
        const px = ddx * k, pz = ddz * k
        p.x += px * ax + pz * bx; p.z += px * az + pz * bz
      } else if (d <= 1e-6) {
        // centre inside the box: push out along the shallowest axis
        const ox = b.hw - Math.abs(lx), oz = b.hd - Math.abs(lz)
        if (ox < oz) { const m = (Math.sign(lx) || 1) * (ox + r); p.x += m * ax; p.z += m * az }
        else { const m = (Math.sign(lz) || 1) * (oz + r); p.x += m * bx; p.z += m * bz }
      }
    }
  }
}

export function roomAt(x: number, z: number): Room | null {
  for (const r of orientedRooms) {
    const P = r.polygon
    let inside = false
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, zi] = P[i], [xj, zj] = P[j]
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
    }
    if (inside) return r
  }
  return null
}

export const bounds = (() => {
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
  for (const r of rooms) for (const [x, z] of r.polygon) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z) }
  return { minX, maxX, minZ, maxZ }
})()
