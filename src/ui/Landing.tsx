import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { isTouch, useStore } from '../store'
import { frames } from '../world/build'
import { museum } from '../config/photos.js'
import { resetPlayer } from '../world/Player'
import { UploadButton } from './Hud'

export default function Landing() {
  const { genDone, texLoaded, phase, set } = useStore()
  const total = frames.length
  const progress = Math.min(1, (genDone + Math.min(texLoaded, total)) / (total * 2))
  const [stalled, setStalled] = useState(false)
  useEffect(() => { if (genDone >= total) { const t = setTimeout(() => setStalled(true), 6000); return () => clearTimeout(t) } }, [genDone, total])
  const ready = progress >= 1 || stalled
  const [leaving, setLeaving] = useState(false)

  const enter = () => {
    if (!ready) return
    resetPlayer()
    setLeaving(true)
    set({ phase: 'playing', paused: false })
    setTimeout(() => setLeaving(false), 900)
  }
  if (phase === 'playing' && !leaving) return null

  return (
    <div className={`absolute inset-0 z-30 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(20,18,15,.55),rgba(12,11,9,.92))] px-6 text-center transition-opacity duration-700 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
      <div className="mb-6 text-[11px] uppercase tracking-[0.5em] text-[#c9a55c] animate-[fadeIn_1.2s_ease-out]">A private collection</div>
      <h1 className="animate-[rise_1.4s_cubic-bezier(.2,.7,.2,1)] font-serif text-[clamp(3.5rem,11vw,9rem)] font-medium italic leading-none text-[#f4ead6] drop-shadow-[0_4px_30px_rgba(0,0,0,.6)]">{museum.title}</h1>
      <div className="my-7 h-px w-40 bg-gradient-to-r from-transparent via-[#c9a55c] to-transparent" />
      <p className="max-w-md animate-[fadeIn_2s_ease-out] font-serif text-xl text-[#f4ead6]/75">{museum.tagline}</p>

      <div className="mt-12 w-64">
        <div className="h-[2px] overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-[#c9a55c] transition-[width] duration-300" style={{ width: `${(ready ? 1 : progress) * 100}%` }} />
        </div>
        <div className="mt-2 text-[10px] uppercase tracking-[0.3em] text-[#f4ead6]/50">{ready ? 'Gallery ready' : `Hanging frames  ${Math.round(progress * 100)}%`}</div>
      </div>

      <button
        onClick={enter}
        disabled={!ready}
        className="group mt-8 flex items-center gap-3 rounded-full bg-[#c9a55c] px-9 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-[#1c1a18] shadow-[0_10px_40px_rgba(201,165,92,.3)] transition hover:bg-[#dcb86e] disabled:cursor-wait disabled:opacity-40"
      >
        Enter Museum <ArrowRight size={18} className="transition group-hover:translate-x-1" />
      </button>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <UploadButton className="flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-[#f4ead6]/80 transition hover:bg-white/10" />
      </div>
      <div className="mt-8 text-[11px] tracking-wide text-[#f4ead6]/40">
        Photo Gallery of Jaanu and Duglu
      </div>
    </div>
  )
}
