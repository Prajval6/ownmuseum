import { useMemo } from 'react'
import * as THREE from 'three'
import { rooms, type PropSpec } from '../config/layout'

const gold = { color: '#c9a55c', metalness: 1, roughness: 0.28 } as const

function Bench() {
  return (
    <group>
      <mesh position={[0, 0.44, 0]}><boxGeometry args={[1.7, 0.1, 0.5]} /><meshStandardMaterial color="#2b2623" roughness={0.6} /></mesh>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.6, 0.04, 0.42]} /><meshStandardMaterial color="#3a332e" roughness={0.45} /></mesh>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}><boxGeometry args={[0.07, 0.4, 0.4]} /><meshStandardMaterial {...gold} /></mesh>
      ))}
    </group>
  )
}

function Plant({ s = 1 }: { s?: number }) {
  const leaves = useMemo(() => Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4
    return { p: [Math.cos(a) * 0.14, 0.7 + (i % 3) * 0.2, Math.sin(a) * 0.14] as const, s: 0.2 + (i % 4) * 0.04, c: i % 2 ? '#3f6b45' : '#4f7d52' }
  }), [])
  return (
    <group scale={s}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.26, 0.2, 0.5, 20]} /><meshStandardMaterial color="#e9e1d2" roughness={0.5} /></mesh>
      <mesh position={[0, 0.51, 0]}><cylinderGeometry args={[0.27, 0.27, 0.03, 20]} /><meshStandardMaterial {...gold} /></mesh>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.02, 0.03, 0.4, 6]} /><meshStandardMaterial color="#4a3a2a" /></mesh>
      {leaves.map((l, i) => (
        <mesh key={i} position={[...l.p]} scale={[1, 1.3, 1]}><icosahedronGeometry args={[l.s, 1]} /><meshStandardMaterial color={l.c} roughness={0.8} /></mesh>
      ))}
    </group>
  )
}

function Tree() {
  const blobs = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const a = i * 2.1
    return { p: [Math.cos(a) * 0.55, 2.6 + (i % 3) * 0.5, Math.sin(a) * 0.55] as const, s: 0.65 + (i % 3) * 0.12, c: i % 2 ? '#3b6a43' : '#4c7c4f' }
  }), [])
  return (
    <group>
      <mesh position={[0, 0.3, 0]}><boxGeometry args={[1.3, 0.6, 1.3]} /><meshStandardMaterial color="#d8cfbd" roughness={0.6} /></mesh>
      <mesh position={[0, 0.62, 0]}><boxGeometry args={[1.1, 0.06, 1.1]} /><meshStandardMaterial color="#2b231b" roughness={1} /></mesh>
      <mesh position={[0, 1.8, 0]}><cylinderGeometry args={[0.08, 0.14, 2.4, 8]} /><meshStandardMaterial color="#5b4430" roughness={0.9} /></mesh>
      {blobs.map((b, i) => <mesh key={i} position={[...b.p]}><icosahedronGeometry args={[b.s, 1]} /><meshStandardMaterial color={b.c} roughness={0.85} /></mesh>)}
    </group>
  )
}

function Pedestal({ variant = 'sphere' }: { variant?: PropSpec['variant'] }) {
  return (
    <group>
      <mesh position={[0, 0.5, 0]}><boxGeometry args={[0.55, 1, 0.55]} /><meshStandardMaterial color="#f1ece2" roughness={0.45} /></mesh>
      <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.65, 0.04, 0.65]} /><meshStandardMaterial color="#2b2623" /></mesh>
      <mesh position={[0, 1.01, 0]}><boxGeometry args={[0.62, 0.03, 0.62]} /><meshStandardMaterial {...gold} /></mesh>
      {variant === 'sphere' && <mesh position={[0, 1.27, 0]}><sphereGeometry args={[0.24, 32, 24]} /><meshStandardMaterial {...gold} /></mesh>}
      {variant === 'knot' && <mesh position={[0, 1.33, 0]}><torusKnotGeometry args={[0.19, 0.06, 96, 12]} /><meshStandardMaterial {...gold} /></mesh>}
      {variant === 'vase' && (
        <mesh position={[0, 1.27, 0]}>
          <latheGeometry args={[[[0.001, 0], [0.12, 0], [0.2, 0.15], [0.12, 0.35], [0.07, 0.42], [0.1, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 28]} />
          <meshStandardMaterial color="#e9e4da" roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

function Fountain() {
  return (
    <group>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[1.6, 1.7, 0.4, 48]} /><meshStandardMaterial color="#e6dfd2" roughness={0.3} /></mesh>
      <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.45, 48]} /><meshStandardMaterial color="#6f98a8" roughness={0.05} metalness={0.6} envMapIntensity={1.5} /></mesh>
      <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.1, 0.2, 0.8, 16]} /><meshStandardMaterial color="#e6dfd2" roughness={0.3} /></mesh>
      <mesh position={[0, 1.22, 0]}><sphereGeometry args={[0.2, 24, 16]} /><meshStandardMaterial {...gold} /></mesh>
      <mesh position={[0, 1.3, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.2, 0.6, 32]} /><meshBasicMaterial color="#cfe4ec" transparent opacity={0.25} side={THREE.DoubleSide} /></mesh>
    </group>
  )
}

export default function Props() {
  return (
    <>
      {rooms.flatMap((r) => (r.props ?? []).map((p, i) => (
        <group key={`${r.id}-${i}`} position={[p.x, 0, p.z]} rotation={[0, p.rot ?? 0, 0]}>
          {p.type === 'bench' && <Bench />}
          {p.type === 'plant' && <Plant s={1.2} />}
          {p.type === 'tree' && <Tree />}
          {p.type === 'pedestal' && <Pedestal variant={p.variant} />}
          {p.type === 'fountain' && <Fountain />}
        </group>
      )))}
    </>
  )
}
