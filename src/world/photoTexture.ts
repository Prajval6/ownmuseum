import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { useStore } from '../store'

interface Loaded { texture: THREE.Texture; aspect: number }
const cache = new Map<string, Promise<Loaded>>()

function load(url: string) {
  let p = cache.get(url)
  if (!p) {
    p = new Promise<Loaded>((resolve, reject) => {
      new THREE.TextureLoader().load(url, (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        const im = t.image as HTMLImageElement
        useStore.setState((s) => ({ texLoaded: s.texLoaded + 1 }))
        resolve({ texture: t, aspect: im.width / im.height })
      }, undefined, reject)
    })
    cache.set(url, p)
  }
  return p
}

export function usePhotoTexture(url: string | undefined) {
  const [v, setV] = useState<Loaded | null>(null)
  useEffect(() => {
    if (!url) return
    let alive = true
    load(url).then((l) => alive && setV(l)).catch(() => {})
    return () => { alive = false }
  }, [url])
  return v
}
