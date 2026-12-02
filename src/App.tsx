import { useEffect } from 'react'
import { input, isTouch, useStore, type Photo } from './store'
import { frames } from './world/build'
import { placeholderBlob } from './world/textures'
import { photos as configured } from './config/photos.js'
import Scene from './world/Scene'
import Landing from './ui/Landing'
import Hud from './ui/Hud'
import Viewer from './ui/Viewer'
import { openViewer } from './world/Player'

// Respect Vite's base path so /photos/... works when the app is served from a sub-path
const resolveSrc = (src: string) => (src.startsWith('/') ? import.meta.env.BASE_URL.replace(/\/$/, '') + src : src)

let started = false
async function boot() {
  if (started) return
  started = true
  const set = useStore.getState().set
  try {
    await Promise.all([
      document.fonts.load('italic 600 40px "Cormorant Garamond"'),
      document.fonts.load('500 40px "Cormorant Garamond"'),
      document.fonts.load('400 24px "Cormorant Garamond"'),
      document.fonts.load('500 20px Inter'),
    ])
  } catch { /* fall back to system serif */ }
  set({ fonts: true })
  const photos: Record<number, Photo> = {}
  for (const f of frames) {
    const c = (configured as { src: string; title?: string; date?: string; caption?: string }[])[f.id]
    if (c) photos[f.id] = { url: resolveSrc(c.src), title: c.title ?? f.title, date: c.date ?? f.date, caption: c.caption ?? f.caption }
    else {
      const { url } = await placeholderBlob(f.id, f.w / f.h)
      photos[f.id] = { url, title: f.title, date: f.date, caption: f.caption }
    }
    useStore.setState((s) => ({ genDone: s.genDone + 1, photos: { ...s.photos, [f.id]: photos[f.id] } }))
  }
}

export default function App() {
  const phase = useStore((s) => s.phase)
  const toast = useStore((s) => s.toast)

  useEffect(() => { boot() }, [])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const s = useStore.getState()
      if (s.phase !== 'playing') return
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      input.keys.add(e.code)
      if (e.repeat || s.viewer !== null) return
      if (e.code === 'KeyE' && s.target !== null) openViewer(s.target)
    }
    const up = (e: KeyboardEvent) => input.keys.delete(e.code)
    const blur = () => input.keys.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#14120f] font-sans text-[#f4ead6]">
      <Scene />
      {phase === 'playing' && <Hud />}
      <Landing />
      <Viewer />
      {toast && <div className="absolute left-1/2 top-24 z-40 -translate-x-1/2 rounded-full border border-[#c9a55c]/40 bg-[#1c1a18]/90 px-5 py-2 text-sm text-[#f4ead6]">{toast}</div>}
    </div>
  )
}
