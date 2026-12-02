import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { FrameData } from './build'
import { useStore } from '../store'
import { usePhotoTexture } from './photoTexture'

export const frameTargets: THREE.Mesh[] = []

const STYLE = {
  black: { color: '#17161a', metal: 0.35, rough: 0.32, fw: 0.05 },
  gold: { color: '#c9a55c', metal: 1, rough: 0.3, fw: 0.085 },
  white: { color: '#f4f1ea', metal: 0, rough: 0.5, fw: 0.06 },
  wood: { color: '#7a5233', metal: 0, rough: 0.55, fw: 0.075 },
} as const

export interface SharedTex { glow: THREE.Texture; soft: THREE.Texture }

function Frame({ d, shared }: { d: FrameData; shared: SharedTex }) {
  const photo = useStore((s) => s.photos[d.id])
  const isTarget = useStore((s) => s.target === d.id)
  const loaded = usePhotoTexture(photo?.url)
  const st = STYLE[d.style]

  const aspect = loaded?.aspect ?? d.w / d.h
  let pw = d.w, ph = d.h
  if (aspect > d.w / d.h) ph = d.w / aspect
  else pw = d.h * aspect
  const m = 0.05 + Math.min(pw, ph) * 0.07 // mat
  const ow = pw + 2 * m + 2 * st.fw, oh = ph + 2 * m + 2 * st.fw

  const geo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-ow / 2, -oh / 2); s.lineTo(ow / 2, -oh / 2); s.lineTo(ow / 2, oh / 2); s.lineTo(-ow / 2, oh / 2); s.closePath()
    const iw = ow / 2 - st.fw, ih = oh / 2 - st.fw
    const h = new THREE.Path()
    h.moveTo(-iw, -ih); h.lineTo(-iw, ih); h.lineTo(iw, ih); h.lineTo(iw, -ih); h.closePath()
    s.holes.push(h)
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 })
  }, [ow, oh, st.fw])
  useEffect(() => () => geo.dispose(), [geo])


  return (
    <group position={[d.x, d.y, d.z]} rotation={[0, d.theta, 0]}>
      {/* contact shadow */}
      <mesh position={[0.025, -0.045, 0.007]} renderOrder={2}>
        <planeGeometry args={[ow + 0.34, oh + 0.34]} />
        <meshBasicMaterial map={shared.soft} color="#000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      {isTarget && (
        <mesh position={[0, 0, 0.009]} renderOrder={3}>
          <planeGeometry args={[ow + 0.5, oh + 0.5]} />
          <meshBasicMaterial map={shared.soft} color="#ffd98a" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      <mesh geometry={geo} position={[0, 0, 0.01]}>
        <meshStandardMaterial color={st.color} metalness={st.metal} roughness={st.rough} envMapIntensity={1.2} emissive={isTarget ? '#7a5a1f' : '#000'} emissiveIntensity={isTarget ? 0.8 : 0} />
      </mesh>
      {/* mat */}
      <mesh position={[0, 0, 0.026]}>
        <planeGeometry args={[pw + 2 * m, ph + 2 * m]} />
        <meshStandardMaterial color="#f3ede0" roughness={0.95} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      {/* picture */}
      <mesh
        position={[0, 0, 0.03]}
        userData={{ frameId: d.id }}
        ref={(o) => {
          if (!o) return
          if (!frameTargets.includes(o)) frameTargets.push(o)
          return () => { const i = frameTargets.indexOf(o); if (i >= 0) frameTargets.splice(i, 1) }
        }}
      >
        <planeGeometry args={[pw, ph]} />
        <meshBasicMaterial key={loaded ? 'tex' : 'none'} map={loaded?.texture ?? null} color={loaded ? '#fff' : '#bbb'} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  )
}
export default memo(Frame)
