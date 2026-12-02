import { useEffect, useRef } from 'react'
import { orientedRooms, bounds, frames } from '../world/build'
import { doors } from '../config/layout'
import { player, useStore } from '../store'

const W = 110
const PAD = 8
const scale = (W - PAD * 2) / (bounds.maxX - bounds.minX)
const H = Math.round((bounds.maxZ - bounds.minZ) * scale + PAD * 2)

export default function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = W * dpr; c.height = H * dpr
    const g = c.getContext('2d')!
    const X = (x: number) => PAD + (x - bounds.minX) * scale
    const Z = (z: number) => PAD + (z - bounds.minZ) * scale
    let raf = 0, last = 0
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw)
      if (t - last < 50) return
      last = t
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      const cur = useStore.getState().room
      for (const r of orientedRooms) {
        g.beginPath()
        r.polygon.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))))
        g.closePath()
        g.fillStyle = r.name === cur ? 'rgba(201,165,92,0.55)' : r.open ? 'rgba(160,190,150,0.35)' : 'rgba(244,234,214,0.18)'
        g.fill()
        g.strokeStyle = 'rgba(244,234,214,0.75)'; g.lineWidth = 1.2; g.stroke()
      }
      g.fillStyle = 'rgba(244,234,214,0.55)'
      for (const f of frames) g.fillRect(X(f.x) - 1, Z(f.z) - 1, 2, 2)
      g.strokeStyle = '#c9a55c'; g.lineWidth = 2
      for (const d of doors) {
        const horiz = d.x === 0
        g.beginPath()
        if (horiz) { g.moveTo(X(d.x - d.w / 2), Z(d.z)); g.lineTo(X(d.x + d.w / 2), Z(d.z)) }
        else { g.moveTo(X(d.x), Z(d.z - d.w / 2)); g.lineTo(X(d.x), Z(d.z + d.w / 2)) }
        g.stroke()
      }
      // player
      const px = X(player.x), pz = Z(player.z)
      const a = -player.yaw - Math.PI / 2 // yaw 0 faces north (up)
      g.fillStyle = 'rgba(255,230,160,0.28)'
      g.beginPath(); g.moveTo(px, pz); g.arc(px, pz, 16, a - 0.55, a + 0.55); g.closePath(); g.fill()
      g.fillStyle = '#fff'; g.strokeStyle = '#1c1a18'; g.lineWidth = 1.5
      g.beginPath(); g.arc(px, pz, 3.6, 0, 7); g.fill(); g.stroke()
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} style={{ width: W, height: H }} className="block" />
}
