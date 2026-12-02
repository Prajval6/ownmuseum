import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { orientedRooms, walls, WALL_T } from './build'
import { floorTextures, plasterTexture, softRectTexture, titleTexture } from './textures'
import { titleWall, type Room } from '../config/layout'
import { museum } from '../config/photos.js'
import { useStore } from '../store'

function wallGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  for (const w of walls) {
    const s = new THREE.Shape()
    s.moveTo(0, -0.3); s.lineTo(w.L, -0.3); s.lineTo(w.L, w.H); s.lineTo(0, w.H); s.closePath()
    for (const o of w.openings) {
      const r = o.w / 2, yS = o.h - r, x0 = o.u - r, x1 = o.u + r
      const h = new THREE.Path()
      h.moveTo(x0, -0.01); h.lineTo(x0, yS); h.absarc(o.u, yS, r, Math.PI, 0, true); h.lineTo(x1, -0.01); h.closePath()
      s.holes.push(h)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: WALL_T, bevelEnabled: false, curveSegments: 20 })
    m.compose(new THREE.Vector3(w.ax, 0, w.az), q.setFromEuler(e.set(0, w.theta, 0)), new THREE.Vector3(1, 1, 1))
    g.applyMatrix4(m)
    parts.push(g)
  }
  return mergeGeometries(parts)!
}

/** Skirting boards and a gold picture-rail along every solid wall span. */
function trimGeometry(y: number, h: number, depth: number, top: boolean) {
  const parts: THREE.BufferGeometry[] = []
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  for (const w of walls) for (const [u0, u1] of w.solid) {
    const len = u1 - u0
    const g = new THREE.BoxGeometry(len, h, depth).toNonIndexed()
    const u = (u0 + u1) / 2
    const yy = top ? w.H - 0.1 : y
    m.compose(
      new THREE.Vector3(w.ax + w.dx * u + w.nx * (WALL_T + depth / 2), yy, w.az + w.dz * u + w.nz * (WALL_T + depth / 2)),
      q.setFromEuler(e.set(0, w.theta, 0)), new THREE.Vector3(1, 1, 1))
    g.applyMatrix4(m)
    g.deleteAttribute('uv')
    parts.push(g)
  }
  return mergeGeometries(parts)!
}

function Floor({ room, map }: { room: Room; map: THREE.Texture }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape(room.polygon.map(([x, z]) => new THREE.Vector2(x, -z)))
    return new THREE.ShapeGeometry(s)
  }, [room])
  const dark = room.floor === 'darkMarble'
  const wood = room.floor === 'wood' || room.floor === 'parquet'
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial map={map} roughness={wood ? 0.5 : dark ? 0.22 : 0.28} metalness={dark ? 0.15 : 0} envMapIntensity={wood ? 0.5 : 0.9} />
    </mesh>
  )
}

function Ceiling({ room }: { room: Room }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape(room.polygon.map(([x, z]) => new THREE.Vector2(x, z)))
    for (const k of room.skylights ?? []) {
      const p = new THREE.Path()
      if (k.r) p.absarc(k.x, k.z, k.r, 0, Math.PI * 2, false)
      else {
        const hw = (k.w ?? 1) / 2, hd = (k.d ?? 1) / 2
        p.moveTo(k.x - hw, k.z - hd); p.lineTo(k.x - hw, k.z + hd); p.lineTo(k.x + hw, k.z + hd); p.lineTo(k.x + hw, k.z - hd); p.closePath()
      }
      s.holes.push(p)
    }
    return new THREE.ShapeGeometry(s, 24)
  }, [room])
  return (
    <mesh geometry={geo} position={[0, room.height, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <meshStandardMaterial color="#f1e9da" roughness={1} />
    </mesh>
  )
}

export default function Architecture() {
  const maps = useMemo(floorTextures, [])
  const plaster = useMemo(plasterTexture, [])
  const soft = useMemo(softRectTexture, [])
  const wallGeo = useMemo(wallGeometry, [])
  const baseGeo = useMemo(() => trimGeometry(0.08, 0.16, 0.035, false), [])
  const railGeo = useMemo(() => trimGeometry(0, 0.1, 0.05, true), [])
  const fonts = useStore((s) => s.fonts)
  const title = useMemo(() => titleTexture(museum.lobbyTitle, museum.lobbySubtitle), [fonts])
  useEffect(() => () => title.dispose(), [title])

  return (
    <group>
      <mesh geometry={wallGeo}>
        <meshStandardMaterial color="#efe6d4" map={plaster} roughness={0.92} envMapIntensity={0.5} />
      </mesh>
      <mesh geometry={baseGeo}><meshStandardMaterial color="#2c2824" roughness={0.5} /></mesh>
      <mesh geometry={railGeo}><meshStandardMaterial color="#c9a55c" metalness={1} roughness={0.35} /></mesh>

      {orientedRooms.map((r) => (
        <group key={r.id}>
          <Floor room={r} map={maps[r.floor]} />
          {!r.open && <Ceiling room={r} />}
          {r.skylights?.map((k, i) => {
            const w = (k.r ? k.r * 2 : k.w!) , d = (k.r ? k.r * 2 : k.d!)
            return (
              <group key={i}>
                {/* bright sky seen through the opening */}
                <mesh position={[k.x, r.height + 0.7, k.z]} rotation={[Math.PI / 2, 0, 0]}>
                  {k.r ? <circleGeometry args={[k.r + 1.2, 32]} /> : <planeGeometry args={[w + 1.4, d + 1.4]} />}
                  <meshBasicMaterial color={[2.6, 2.6, 2.4]} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
                {/* soft sun patch on the floor */}
                <mesh position={[k.x + 0.5, 0.012, k.z + 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[w + 1.6, d + 1.6]} />
                  <meshBasicMaterial map={soft} color="#ffe2b0" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
                </mesh>
              </group>
            )
          })}
        </group>
      ))}

      {/* rotunda gold medallion */}
      {orientedRooms.filter((r) => r.id === 'rotunda').map((r) => {
        const cx = r.polygon.reduce((a, p) => a + p[0], 0) / r.polygon.length, cz = r.polygon.reduce((a, p) => a + p[1], 0) / r.polygon.length
        return (
          <group key="med" position={[cx, 0.014, cz]} rotation={[-Math.PI / 2, 0, 0]}>
            <mesh><ringGeometry args={[3.6, 3.7, 64]} /><meshStandardMaterial color="#c9a55c" metalness={1} roughness={0.3} /></mesh>
            <mesh><ringGeometry args={[5.4, 5.47, 64]} /><meshStandardMaterial color="#c9a55c" metalness={1} roughness={0.3} /></mesh>
          </group>
        )
      })}

      {/* "Our Story" title wall */}
      <mesh position={[titleWall.x, titleWall.y, titleWall.z + WALL_T + 0.01]}>
        <planeGeometry args={[titleWall.width, titleWall.width / 4]} />
        <meshBasicMaterial map={title} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}
