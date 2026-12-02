import { useEffect } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useStore } from '../store'
import { frames } from '../world/build'
import { closeViewer } from '../world/Player'

export default function Viewer() {
  const id = useStore((s) => s.viewer)
  const photos = useStore((s) => s.photos)
  const go = (dir: number) => {
    const cur = useStore.getState().viewer
    if (cur === null) return
    useStore.setState({ viewer: (cur + dir + frames.length) % frames.length })
  }
  useEffect(() => {
    if (id === null) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [id])
  if (id === null) return null
  const p = photos[id]
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black animate-[fadeIn_.25s_ease-out]" onClick={closeViewer}>
      <button aria-label="Close" onClick={closeViewer} className="absolute right-5 top-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/50 text-[#f4ead6] backdrop-blur transition hover:bg-black/70">
        <X size={20} />
      </button>
      <div className="absolute inset-0 flex items-center justify-center p-2 sm:p-4" onClick={(e) => e.stopPropagation()}>
        {p && <img key={p.url} src={p.url} alt={p.title} className="max-h-full max-w-full object-contain animate-[fadeIn_.3s_ease-out]" />}
      </div>
      <button aria-label="Previous" onClick={(e) => { e.stopPropagation(); go(-1) }} className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-[#f4ead6] backdrop-blur transition hover:bg-black/60 sm:left-6"><ChevronLeft /></button>
      <button aria-label="Next" onClick={(e) => { e.stopPropagation(); go(1) }} className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-[#f4ead6] backdrop-blur transition hover:bg-black/60 sm:right-6"><ChevronRight /></button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-6 pb-5 pt-16 text-center">
        <div className="font-serif text-2xl italic text-[#f4ead6] sm:text-3xl">{p?.title}</div>
        <div className="mt-1 text-[11px] uppercase tracking-[0.3em] text-[#c9a55c]">{p?.date}</div>
        <div className="mx-auto mt-1 max-w-xl font-serif text-base text-[#f4ead6]/75">{p?.caption}</div>
      </div>
    </div>
  )
}
