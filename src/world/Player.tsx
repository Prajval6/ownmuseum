import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { input, isTouch, player, useStore } from '../store'
import { resolve, roomAt } from './build'
import { frameTargets } from './Frame'
import { spawn } from '../config/layout'

// ── Third-person character ───────────────────────────────────
// Swap the placeholder capsule for your own model by uncommenting the line below
// (put the file in /public/models/character.glb).
let CHARACTER_GLB: string | null = null
// CHARACTER_GLB = '/models/character.glb'

function GlbCharacter({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  return <primitive object={scene} />
}

function Character({ group }: { group: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={group} visible={false}>
      {CHARACTER_GLB ? (
        <Suspense fallback={null}><GlbCharacter url={CHARACTER_GLB} /></Suspense>
      ) : (
        <group>
          <mesh position={[0, 0.85, 0]}><capsuleGeometry args={[0.27, 0.9, 8, 20]} /><meshStandardMaterial color="#c9a55c" metalness={0.5} roughness={0.35} /></mesh>
          <mesh position={[0, 1.5, 0.2]}><sphereGeometry args={[0.07, 12, 12]} /><meshStandardMaterial color="#1c1a18" /></mesh>
          <mesh position={[0.1, 1.5, 0.22]}><sphereGeometry args={[0.04, 12, 12]} /><meshBasicMaterial color="#fff" /></mesh>
          <mesh position={[-0.1, 1.5, 0.22]}><sphereGeometry args={[0.04, 12, 12]} /><meshBasicMaterial color="#fff" /></mesh>
        </group>
      )}
    </group>
  )
}

const RADIUS = 0.4
const EYE = 1.65

export default function Player() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const char = useRef<THREE.Group>(null)
  const vel = useRef(new THREE.Vector2())
  const bob = useRef(0)
  const frameNo = useRef(0)
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const tmp = useMemo(() => ({ p: { x: 0, z: 0 }, v: new THREE.Vector3() }), [])
  const heading = useRef(0)

  // pointer / mouse look
  useEffect(() => {
    const el = gl.domElement
    let drag: { x: number; y: number; moved: number } | null = null
    const look = (dx: number, dy: number) => {
      player.yaw -= dx * 0.0022
      player.pitch = Math.max(-1.3, Math.min(1.3, player.pitch - dy * 0.0022))
    }
    const st = () => useStore.getState()
    const onMove = (e: MouseEvent) => {
      if (st().phase !== 'playing' || st().viewer !== null || st().paused) return
      if (document.pointerLockElement === el) look(e.movementX, e.movementY)
      else if (drag) { drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); look(e.movementX, e.movementY) }
    }
    const onDown = (e: PointerEvent) => { if (e.pointerType === 'mouse') drag = { x: e.clientX, y: e.clientY, moved: 0 } }
    const onUp = () => { drag = null }
    const onClick = (e: MouseEvent) => {
      const s = st()
      if (s.phase !== 'playing' || s.viewer !== null) return
      // pick the frame under the pointer (falls back to the crosshair target)
      const r = el.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      const rc = new THREE.Raycaster()
      rc.setFromCamera(ndc, camera)
      rc.far = 7
      const hit = rc.intersectObjects(frameTargets, false)[0]
      const id = hit ? (hit.object.userData.frameId as number) : s.target
      if (id !== null && id !== undefined) openViewer(id)
    }
    // touch drag-look
    let touchId: number | null = null, lx = 0, ly = 0, moved = 0
    const tStart = (e: TouchEvent) => {
      if (touchId !== null) return
      const t = e.changedTouches[0]
      if (t.clientX < window.innerWidth * 0.35 && t.clientY > window.innerHeight * 0.45) return // joystick area
      touchId = t.identifier; lx = t.clientX; ly = t.clientY; moved = 0
    }
    const tMove = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) if (t.identifier === touchId) {
        if (st().phase === 'playing' && st().viewer === null) look((t.clientX - lx) * 1.4, (t.clientY - ly) * 1.4)
        moved += Math.abs(t.clientX - lx) + Math.abs(t.clientY - ly); lx = t.clientX; ly = t.clientY
      }
    }
    const tEnd = (e: TouchEvent) => { for (const t of Array.from(e.changedTouches)) if (t.identifier === touchId) touchId = null }
    document.addEventListener('mousemove', onMove)
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    el.addEventListener('click', (e) => { if (drag === null || drag.moved < 6) onClick(e) })
    el.addEventListener('touchstart', tStart, { passive: true })
    el.addEventListener('touchmove', tMove, { passive: true })
    el.addEventListener('touchend', tEnd)
    el.addEventListener('touchcancel', tEnd)
    const onLock = () => {
      const locked = document.pointerLockElement === el
      input.locked = locked
      if (locked) { input.lockedOnce = true; useStore.setState({ paused: false }) }
    }
    document.addEventListener('pointerlockchange', onLock)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('pointerlockchange', onLock)
      window.removeEventListener('pointerup', onUp)
    }
  }, [gl, camera])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const s = useStore.getState()
    frameNo.current++

    if (s.phase === 'landing') {
      const t = state.clock.elapsedTime
      camera.position.set(Math.sin(t * 0.12) * 2.4, 2.1 + Math.sin(t * 0.21) * 0.1, 9.2)
      camera.lookAt(Math.sin(t * 0.1) * 0.8, 3.0, 0)
      return
    }

    const active = s.viewer === null && !s.paused
    if (active) {
      const k = input.keys
      let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + input.joyY
      let r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.joyX
      const mag = Math.hypot(f, r)
      if (mag > 1) { f /= mag; r /= mag }
      const run = k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(input.joyX, input.joyY) > 0.92
      const speed = run ? 5.4 : 2.9
      const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw)
      const tx = (-sy * f + cy * r) * speed, tz = (-cy * f - sy * r) * speed
      const a = 1 - Math.exp(-10 * dt)
      vel.current.x += (tx - vel.current.x) * a
      vel.current.y += (tz - vel.current.y) * a
      tmp.p.x = player.x + vel.current.x * dt
      tmp.p.z = player.z + vel.current.y * dt
      resolve(tmp.p, RADIUS)
      const moved = Math.hypot(tmp.p.x - player.x, tmp.p.z - player.z)
      player.x = tmp.p.x; player.z = tmp.p.z
      player.moving = moved / dt > 0.4
      if (player.moving) {
        bob.current += moved * (run ? 5.5 : 6.5)
        if (Math.hypot(vel.current.x, vel.current.y) > 0.3) heading.current = Math.atan2(vel.current.x, vel.current.y)
      }
    } else { vel.current.set(0, 0); player.moving = false }

    // camera
    const bobY = player.moving ? Math.sin(bob.current) * 0.025 : 0
    const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch)
    const fx = -Math.sin(player.yaw) * cp, fz = -Math.cos(player.yaw) * cp
    if (!s.thirdPerson) {
      camera.position.set(player.x, EYE + bobY, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    } else {
      const dist0 = 3.4
      tmp.p.x = player.x; tmp.p.z = player.z
      let dist = dist0
      for (let d = 0.6; d <= dist0; d += 0.25) {
        tmp.p.x = player.x - fx / cp * d; tmp.p.z = player.z - fz / cp * d
        const bx = tmp.p.x, bz = tmp.p.z
        resolve(tmp.p, 0.3)
        if (Math.hypot(tmp.p.x - bx, tmp.p.z - bz) > 0.01) { dist = Math.max(0.5, d - 0.3); break }
      }
      const ty = 1.45
      camera.position.set(player.x - fx * dist, Math.max(0.35, ty + 0.7 - sp * dist) + bobY, player.z - fz * dist)
      camera.lookAt(player.x, ty, player.z)
    }
    if (char.current) {
      char.current.visible = s.thirdPerson
      char.current.position.set(player.x, bobY, player.z)
      let dr = heading.current - char.current.rotation.y
      dr = Math.atan2(Math.sin(dr), Math.cos(dr))
      char.current.rotation.y += dr * (1 - Math.exp(-12 * dt))
    }

    // target frame under the crosshair + current room (throttled)
    if (frameNo.current % 3 === 0 && active) {
      ray.setFromCamera({ x: 0, y: 0 } as THREE.Vector2, camera)
      if (s.thirdPerson) { ray.ray.origin.set(player.x, EYE, player.z); ray.ray.direction.set(fx, sp, fz).normalize() }
      ray.far = 4.5
      const hit = ray.intersectObjects(frameTargets, false)[0]
      const id = hit ? (hit.object.userData.frameId as number) : null
      if (id !== s.target) useStore.setState({ target: id })
    }
    if (frameNo.current % 10 === 0) {
      const r = roomAt(player.x, player.z)
      if (r && r.name !== s.room) useStore.setState({ room: r.name })
    }
  })

  return <Character group={char} />
}

export function openViewer(id: number) {
  document.exitPointerLock?.()
  useStore.setState({ viewer: id, paused: false })
}
export function closeViewer() {
  useStore.setState({ viewer: null, paused: false })
}
export function resetPlayer() {
  player.x = spawn.x; player.z = spawn.z; player.yaw = spawn.yaw; player.pitch = 0
}
