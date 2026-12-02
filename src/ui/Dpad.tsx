import { useState } from 'react'
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Zap } from 'lucide-react'
import { input } from '../store'

const base = 'flex h-12 w-12 touch-none select-none items-center justify-center rounded-xl border border-white/20 bg-[#1c1a18]/70 text-[#f4ead6] backdrop-blur-md transition active:bg-[#c9a55c] active:text-[#1c1a18] sm:h-14 sm:w-14'

function Key({ code, children, label, className }: { code: string; children: React.ReactNode; label: string; className: string }) {
  const [down, setDown] = useState(false)
  const set = (v: boolean) => { setDown(v); if (v) input.keys.add(code); else input.keys.delete(code) }
  return (
    <button
      aria-label={label}
      className={`${base} ${className} ${down ? '!bg-[#c9a55c] !text-[#1c1a18]' : ''}`}
      onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ignore */ } set(true) }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

/** On-screen movement pad: forward / back / left / right, with a run toggle in the middle. */
export default function Dpad() {
  const [run, setRun] = useState(false)
  const toggleRun = () => {
    const next = !run
    setRun(next)
    if (next) input.keys.add('ShiftLeft'); else input.keys.delete('ShiftLeft')
  }
  return (
    <div className="absolute bottom-5 right-4 z-10 grid grid-cols-3 gap-1.5 sm:bottom-8 sm:right-8">
      <span />
      <Key code="KeyW" label="Move forward" className=""><ArrowUp size={22} /></Key>
      <span />
      <Key code="KeyA" label="Move left" className=""><ArrowLeft size={22} /></Key>
      <button
        aria-label="Run"
        aria-pressed={run}
        onClick={toggleRun}
        className={`${base} flex-col gap-0.5 text-[9px] font-semibold uppercase tracking-widest ${run ? '!border-[#c9a55c] !bg-[#c9a55c] !text-[#1c1a18]' : ''}`}
      >
        <Zap size={16} />Run
      </button>
      <Key code="KeyD" label="Move right" className=""><ArrowRight size={22} /></Key>
      <span />
      <Key code="KeyS" label="Move backward" className=""><ArrowDown size={22} /></Key>
      <span />
    </div>
  )
}
