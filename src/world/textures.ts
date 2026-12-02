import * as THREE from 'three'

function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}
function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d')!] as const
}
function tex(c: HTMLCanvasElement, repeat?: number, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  if (repeat) t.repeat.set(repeat, repeat)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function veinedStone(dark: boolean) {
  const [c, g] = canvas(1024, 1024)
  const r = rng(dark ? 7 : 3)
  for (let sx = 0; sx < 2; sx++) for (let sy = 0; sy < 2; sy++) {
    const x0 = sx * 512, y0 = sy * 512
    const tone = dark ? 30 + r() * 10 : 232 + r() * 10
    g.fillStyle = dark ? `rgb(${tone},${tone - 2},${tone - 5})` : `rgb(${tone},${tone - 4},${tone - 10})`
    g.fillRect(x0, y0, 512, 512)
    g.save(); g.beginPath(); g.rect(x0, y0, 512, 512); g.clip()
    for (let v = 0; v < 14; v++) {
      let x = x0 + r() * 512, y = y0 + r() * 512, a = r() * Math.PI * 2
      for (const [w, al] of [[7, 0.04], [3, 0.08], [1, dark ? 0.5 : 0.35]]) {
        g.beginPath(); g.moveTo(x, y)
        let px = x, py = y, pa = a
        const rr = rng(v * 13 + sx * 3 + sy * 7 + (w as number))
        for (let k = 0; k < 40; k++) { pa += (rr() - 0.5) * 0.7; px += Math.cos(pa) * 18; py += Math.sin(pa) * 18; g.lineTo(px, py) }
        g.lineWidth = w as number
        g.strokeStyle = dark ? `rgba(201,165,92,${al})` : `rgba(110,105,100,${al})`
        g.stroke()
      }
    }
    g.restore()
    g.strokeStyle = dark ? 'rgba(201,165,92,0.35)' : 'rgba(90,85,80,0.25)'
    g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, 510, 510)
  }
  return tex(c, 0.25)
}

function plankRect(g: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, base: [number, number, number]) {
  const k = 0.85 + r() * 0.3
  g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`
  g.fillRect(x, y, w, h)
  g.strokeStyle = 'rgba(40,22,10,0.18)'
  g.lineWidth = 1
  const horiz = w > h
  for (let i = 0; i < 6; i++) {
    g.beginPath()
    if (horiz) { const yy = y + r() * h; g.moveTo(x, yy); g.lineTo(x + w, yy + (r() - 0.5) * 3) }
    else { const xx = x + r() * w; g.moveTo(xx, y); g.lineTo(xx + (r() - 0.5) * 3, y + h) }
    g.stroke()
  }
  g.strokeStyle = 'rgba(25,12,5,0.55)'; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
}
function woodFloor() {
  const [c, g] = canvas(1024, 1024)
  const r = rng(11)
  const n = 10, pw = 1024 / n
  for (let i = 0; i < n; i++) {
    let y = -r() * 400
    while (y < 1024) { const len = 300 + r() * 400; plankRect(g, r, i * pw, y, pw, len, [150, 108, 70]); y += len }
  }
  return tex(c, 0.5)
}
function parquetFloor() {
  const [c, g] = canvas(1024, 1024)
  const r = rng(21)
  const B = 256
  for (let bx = 0; bx < 4; bx++) for (let by = 0; by < 4; by++) {
    const vertical = (bx + by) % 2 === 0
    for (let i = 0; i < 4; i++) {
      if (vertical) plankRect(g, r, bx * B + (i * B) / 4, by * B, B / 4, B, [112, 76, 48])
      else plankRect(g, r, bx * B, by * B + (i * B) / 4, B, B / 4, [112, 76, 48])
    }
  }
  return tex(c, 0.4167)
}
function plaster() {
  const [c, g] = canvas(256, 256)
  const r = rng(5)
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 5000; i++) { const v = 235 + r() * 20; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.5)`; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3) }
  return tex(c, 0.35)
}

export const floorTextures = () => ({
  marble: veinedStone(false), darkMarble: veinedStone(true), wood: woodFloor(), parquet: parquetFloor(),
})
export const plasterTexture = plaster

export function glowTexture() {
  const [c, g] = canvas(128, 128)
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return tex(c)
}
/** Soft-edged rectangle used for frame shadows, selection halos and sun patches. */
export function softRectTexture() {
  const [c, g] = canvas(128, 128)
  g.shadowColor = '#fff'; g.shadowBlur = 22; g.shadowOffsetX = 1000
  g.fillStyle = '#fff'; g.fillRect(34 - 1000, 34, 60, 60)
  return tex(c)
}
export function skyTexture() {
  const [c, g] = canvas(8, 256)
  const gr = g.createLinearGradient(0, 0, 0, 256)
  gr.addColorStop(0, '#7f9fc6'); gr.addColorStop(0.4, '#c9d9e8'); gr.addColorStop(0.5, '#f6ecd8'); gr.addColorStop(0.52, '#8c857a'); gr.addColorStop(1, '#4b4741')
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256)
  const t = new THREE.CanvasTexture(c)
  t.mapping = THREE.EquirectangularReflectionMapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ── text canvases ───────────────────────────────────────────
export const SERIF = '"Cormorant Garamond", "Playfair Display", Georgia, serif'
export const SANS = 'Inter, system-ui, sans-serif'

export function plaqueTexture(title: string, date: string, caption: string) {
  const [c, g] = canvas(640, 280)
  const gr = g.createLinearGradient(0, 0, 640, 280)
  gr.addColorStop(0, '#2b2824'); gr.addColorStop(1, '#1b1917')
  g.fillStyle = gr; g.fillRect(0, 0, 640, 280)
  g.strokeStyle = 'rgba(214,180,106,0.8)'; g.lineWidth = 3; g.strokeRect(12, 12, 616, 256)
  g.textAlign = 'center'
  let size = 54
  g.font = `italic 600 ${size}px ${SERIF}`
  while (g.measureText(title).width > 560 && size > 28) { size -= 2; g.font = `italic 600 ${size}px ${SERIF}` }
  g.fillStyle = '#f4ead6'; g.fillText(title, 320, 80)
  g.font = `500 22px ${SANS}`; g.fillStyle = '#d6b46a'
  g.fillText(date.toUpperCase().split('').join('\u200A'), 320, 120)
  g.fillStyle = 'rgba(244,234,214,0.75)'; g.font = `400 26px ${SERIF}`
  const words = caption.split(' '); const lines: string[] = []; let line = ''
  for (const w of words) { if (g.measureText(line + ' ' + w).width > 540) { lines.push(line.trim()); line = w } else line += ' ' + w }
  lines.push(line.trim())
  lines.slice(0, 3).forEach((l, i) => g.fillText(l, 320, 170 + i * 34))
  const t = tex(c)
  return t
}

export function titleTexture(title: string, sub: string) {
  const [c, g] = canvas(2048, 512)
  g.textAlign = 'center'
  g.fillStyle = '#c9a55c'
  g.font = `500 300px ${SERIF}`
  const gr = g.createLinearGradient(0, 80, 0, 330)
  gr.addColorStop(0, '#e9cf8f'); gr.addColorStop(0.5, '#c9a55c'); gr.addColorStop(1, '#a98443')
  g.fillStyle = gr
  g.fillText(title, 1024, 300)
  g.fillStyle = '#6a5a3a'; g.font = `500 46px ${SANS}`
  g.fillText(sub.toUpperCase().split('').join('\u200A\u200A'), 1024, 420)
  g.strokeStyle = '#c9a55c'; g.lineWidth = 3
  g.beginPath(); g.moveTo(760, 468); g.lineTo(1288, 468); g.stroke()
  const t = tex(c)
  return t
}

// ── placeholder photographs ─────────────────────────────────
const PALETTES: [string, string, string, string][] = [
  ['#f6c28b', '#e58c6b', '#7a4a5c', '#2d2a3d'], ['#bcd8ea', '#f4e3c8', '#6d8fa6', '#2f4a5e'],
  ['#ffd9a0', '#f09a6a', '#a4546a', '#3a2b4a'], ['#d9e4cc', '#a9c3a0', '#5f8268', '#2c4535'],
  ['#2a3560', '#5b4a85', '#c97c8e', '#f6c28b'], ['#f2d6d0', '#d99aa6', '#8c5a74', '#44304e'],
]
export function placeholderBlob(i: number, aspect: number): Promise<{ url: string; aspect: number }> {
  const W = aspect >= 1 ? 768 : Math.round(768 * aspect), H = aspect >= 1 ? Math.round(768 / aspect) : 768
  const [c, g] = canvas(W, H)
  const r = rng(i * 977 + 13)
  const pal = PALETTES[i % PALETTES.length]
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, pal[0]); sky.addColorStop(0.6, pal[1]); sky.addColorStop(1, pal[2])
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  const sun = g.createRadialGradient(W * (0.25 + r() * 0.5), H * 0.4, 0, W * 0.5, H * 0.4, H * 0.5)
  sun.addColorStop(0, 'rgba(255,248,225,0.95)'); sun.addColorStop(0.15, 'rgba(255,230,180,0.6)'); sun.addColorStop(1, 'rgba(255,230,180,0)')
  g.fillStyle = sun; g.fillRect(0, 0, W, H)
  const kind = i % 4
  if (kind === 2) { // bokeh
    for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(255,${200 + r() * 50},${150 + r() * 80},${0.1 + r() * 0.25})`; g.beginPath(); g.arc(r() * W, r() * H, 8 + r() * 36, 0, 7); g.fill() }
  }
  for (let layer = 0; layer < 3; layer++) { // rolling hills
    g.fillStyle = layer === 0 ? pal[2] : layer === 1 ? pal[3] : '#17141a'
    g.globalAlpha = layer === 2 ? 1 : 0.85
    g.beginPath(); g.moveTo(0, H)
    const base = H * (0.62 + layer * 0.12), amp = H * (0.07 - layer * 0.015), ph = r() * 6
    for (let x = 0; x <= W; x += 8) g.lineTo(x, base + Math.sin(x / (W * 0.18) + ph) * amp + Math.sin(x / (W * 0.07) + ph * 2) * amp * 0.3)
    g.lineTo(W, H); g.fill()
  }
  g.globalAlpha = 1
  // two silhouettes
  const fx = W * (0.3 + r() * 0.4), fy = H * 0.8, s = H / 9
  g.fillStyle = '#100d12'
  for (const [ox, k] of [[-0.45, 1], [0.45, 0.9]] as const) {
    const x = fx + ox * s * 1.4, hs = s * k
    g.beginPath(); g.arc(x, fy - hs * 2.3, hs * 0.38, 0, 7); g.fill()
    g.beginPath(); g.moveTo(x - hs * 0.5, fy); g.quadraticCurveTo(x - hs * 0.55, fy - hs * 1.9, x, fy - hs * 1.9); g.quadraticCurveTo(x + hs * 0.55, fy - hs * 1.9, x + hs * 0.5, fy); g.fill()
  }
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = vg; g.fillRect(0, 0, W, H)
  return new Promise((res) => c.toBlob((b) => res({ url: URL.createObjectURL(b!), aspect: W / H }), 'image/jpeg', 0.85))
}
