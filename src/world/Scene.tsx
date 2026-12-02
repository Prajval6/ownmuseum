import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import Architecture from './Architecture'
import Props from './Props'
import Frame from './Frame'
import Player from './Player'
import { frames } from './build'
import { glowTexture, skyTexture, softRectTexture } from './textures'
import { useStore, type Quality } from '../store'

const DPR: Record<Quality, [number, number]> = { low: [0.75, 1], medium: [1, 1.5], high: [1, 2] }

/** A small pool of real spotlights that follow the nearest frames, so the whole gallery stays at 60fps. */
function SpotPool() {
  const N = 4
  const lights = useRef<(THREE.SpotLight | null)[]>([])
  const targets = useMemo(() => Array.from({ length: N }, () => new THREE.Object3D()), [])
  const slots = useRef(Array.from({ length: N }, () => ({ cur: -1, want: -1 })))
  const camera = useThree((s) => s.camera)
  const tick = useRef(0)
  useFrame((_, dt) => {
    tick.current++
    const sl = slots.current
    if (tick.current % 12 === 1) {
      const dir = new THREE.Vector3(); camera.getWorldDirection(dir)
      const scored = frames.map((f) => {
        const dx = f.x - camera.position.x, dz = f.z - camera.position.z
        const d = Math.hypot(dx, dz)
        const facing = (dx * dir.x + dz * dir.z) / (d + 1e-3) // in front of us
        const visible = -(dx * f.nx + dz * f.nz) > 0 // wall faces us
        return { id: f.id, score: d - facing * 3 + (visible ? 0 : 20) }
      }).sort((a, b) => a.score - b.score).slice(0, N)
      const wantIds = scored.map((s) => s.id)
      // keep frames already lit
      sl.forEach((s) => { if (!wantIds.includes(s.want)) s.want = -2 })
      for (const id of wantIds) if (!sl.some((s) => s.want === id)) { const s = sl.find((x) => x.want === -2); if (s) s.want = id }
    }
    sl.forEach((s, i) => {
      const L = lights.current[i]; if (!L) return
      if (s.cur !== s.want) {
        L.intensity = Math.max(0, L.intensity - dt * 60)
        if (L.intensity <= 0.5) {
          s.cur = s.want
          const f = frames[s.cur]
          if (f) {
            L.position.set(f.x + f.nx * 1.7, 3.4, f.z + f.nz * 1.7)
            targets[i].position.set(f.x, f.y, f.z)
          }
        }
      } else if (s.cur >= 0) L.intensity = Math.min(34, L.intensity + dt * 60)
    })
  })
  return (
    <>
      {targets.map((t, i) => (
        <group key={i}>
          <spotLight ref={(l) => { lights.current[i] = l }} color="#ffd9a3" intensity={0} angle={0.7} penumbra={0.9} decay={1.6} distance={9} target={t} />
          <primitive object={t} />
        </group>
      ))}
    </>
  )
}

function World() {
  const shared = useMemo(() => ({ glow: glowTexture(), soft: softRectTexture() }), [])
  const sky = useMemo(skyTexture, [])
  return (
    <>
      <primitive object={sky} attach="background" />
      <ambientLight intensity={0.55} color="#fff3de" />
      <hemisphereLight args={['#fff6e6', '#b79f80', 0.9]} />
      <directionalLight position={[8, 20, 6]} intensity={0.7} color="#ffe9c4" />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#2a2622']} />
        <Lightformer form="rect" intensity={2.2} color="#fff0d8" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9a8" position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9a8" position={[8, 3, 0]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
      <Architecture />
      <Props />
      {frames.map((f) => <Frame key={f.id} d={f} shared={shared} />)}
      <Player />
    </>
  )
}

function Post({ q }: { q: Quality }) {
  return (
    <EffectComposer multisampling={q === 'high' ? 4 : 0} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={q === 'high' ? 0.55 : 0.4} luminanceThreshold={1.1} luminanceSmoothing={0.2} radius={0.7} />
      <Vignette offset={0.28} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export default function Scene() {
  const quality = useStore((s) => s.quality)
  useEffect(() => { try { localStorage.setItem('museum-quality', quality) } catch { /* ignore */ } }, [quality])
  return (
    <Canvas
      key={quality}
      className="!absolute inset-0"
      dpr={DPR[quality]}
      flat={quality !== 'low'}
      camera={{ fov: 70, near: 0.15, far: 90, position: [0, 1.65, 8.6] }}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
    >
      <World />
      {quality !== 'low' && <Post q={quality} />}
    </Canvas>
  )
}
