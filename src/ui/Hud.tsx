import { useEffect, useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import { input, isTouch, useStore, type Quality } from '../store'
import { frames } from '../world/build'
import { openViewer } from '../world/Player'
import { assignUploads } from '../upload'
import Minimap from './Minimap'
import Dpad from './Dpad'

export function UploadButton({ className = '', label = 'Upload Photos' }: { className?: string; label?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) assignUploads(e.target.files); e.target.value = '' }} />
      <button onClick={() => ref.current?.click()} className={className}><ImagePlus size={16} />{label}</button>
    </>
  )
}

export function QualityPicker() {
  const q = useStore((s) => s.quality)
  const set = useStore((s) => s.set)
  return (
    <div className="inline-flex rounded-full border border-white/15 p-0.5 text-xs">
      {(['low', 'medium', 'high'] as Quality[]).map((v) => (
        <button key={v} onClick={() => set({ quality: v })} className={`rounded-full px-3.5 py-1.5 capitalize transition ${q === v ? 'bg-[#c9a55c] text-[#1c1a18]' : 'text-[#f4ead6]/70 hover:text-white'}`}>{v}</button>
      ))}
    </div>
  )
}

const pill = 'flex items-center gap-2 rounded-full border border-white/15 bg-[#1c1a18]/70 px-4 py-2.5 text-xs font-medium tracking-wide text-[#f4ead6] backdrop-blur-md transition hover:bg-[#1c1a18]/90'

export default function Hud() {
  const { room, target, paused, viewer, set, photos } = useStore()
  const t = target !== null ? photos[target] : null

  useEffect(() => {
    const tm = setTimeout(() => set({ toast: null }), 0)
    return () => clearTimeout(tm)
  }, [set])

  return (
    <>
      {/* room name */}
      <div className="pointer-events-none absolute left-5 top-5 z-10 sm:left-8 sm:top-8">
        <div className="text-[10px] uppercase tracking-[0.35em] text-[#c9a55c]">You are in</div>
        <div key={room} className="mt-1 animate-[fadeIn_.6s_ease-out] font-serif text-3xl italic text-[#f4ead6] drop-shadow-[0_2px_12px_rgba(0,0,0,.6)] sm:text-4xl">{room}</div>
      </div>

      {/* minimap */}
      <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-xl border border-white/15 bg-[#1c1a18]/60 p-1 backdrop-blur-md sm:right-8 sm:top-8">
        <Minimap />
      </div>

      {/* crosshair */}
      <div className={`pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all ${target !== null ? 'h-3 w-3 border border-[#ffd98a] bg-[#ffd98a]/30' : 'h-1.5 w-1.5 bg-white/60'}`} />

      {/* target prompt */}
      {t && !viewer && (
        <button
          onClick={() => openViewer(target!)}
          className="absolute bottom-24 left-1/2 z-10 -translate-x-1/2 animate-[fadeIn_.2s_ease-out] rounded-2xl border border-[#c9a55c]/40 bg-[#1c1a18]/80 px-6 py-3 text-center backdrop-blur-md sm:bottom-14"
        >
          <div className="font-serif text-xl italic text-[#f4ead6]">{t.title}</div>
          <div className="mt-0.5 text-[11px] uppercase tracking-[0.25em] text-[#c9a55c]">{isTouch ? 'Tap to view' : 'Press E or click to view'}</div>
        </button>
      )}

      {/* actions */}
      <Dpad />
      <div className="absolute bottom-5 right-48 z-10 flex gap-2 sm:bottom-8 sm:right-56">
        <UploadButton className={`${pill} !hidden sm:!flex`} />
      </div>

      {/* hint */}
      {!isTouch && (
        <div className="pointer-events-none absolute bottom-8 left-8 z-10 hidden text-[11px] leading-5 tracking-wide text-[#f4ead6]/55 sm:block">
          WASD / arrows move  ·  Shift run  ·  Drag to look<br />E or click a frame to view
        </div>
      )}

    </>
  )
}
export { frames, input }
