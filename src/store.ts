import { create } from 'zustand'

export type Quality = 'low' | 'medium' | 'high'
export interface Photo { url: string; title: string; date: string; caption: string }

interface State {
  phase: 'landing' | 'playing'
  fonts: boolean
  genDone: number // placeholders generated
  texLoaded: number // textures uploaded
  quality: Quality
  thirdPerson: boolean
  viewer: number | null
  target: number | null
  room: string
  paused: boolean
  photos: Record<number, Photo>
  toast: string | null
  set: (p: Partial<State>) => void
}

export const useStore = create<State>((set) => ({
  phase: 'landing',
  fonts: false,
  genDone: 0,
  texLoaded: 0,
  quality: 'medium',
  thirdPerson: false,
  viewer: null,
  target: null,
  room: 'Entrance Lobby',
  paused: false,
  photos: {},
  toast: null,
  set: (p) => set(p),
}))

export const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

// Mutable per-frame state shared by Player, minimap and input (kept out of React state)
export const player = { x: 0, z: 8.6, yaw: 0, pitch: 0, moving: false, heading: 0 }
export const input = {
  keys: new Set<string>(),
  joyX: 0, joyY: 0, // joystick, y up = forward
  lockedOnce: false,
  locked: false,
}
