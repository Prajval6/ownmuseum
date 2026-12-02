import { frames } from './world/build'
import { useStore, type Photo } from './store'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

async function shrink(file: File, max = 1800): Promise<{ url: string }> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close?.()
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.9))
  return { url: URL.createObjectURL(blob) }
}

/** Assigns the chosen images, in filename order, to the frames in tour order. */
export async function assignUploads(list: FileList | File[]) {
  const files = Array.from(list).filter((f) => f.type.startsWith('image/')).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  if (!files.length) return
  const set = useStore.getState().set
  set({ toast: `Hanging ${Math.min(files.length, frames.length)} photo${files.length > 1 ? 's' : ''}…` })
  const next: Record<number, Photo> = {}
  for (let i = 0; i < Math.min(files.length, frames.length); i++) {
    const f = files[i]
    try {
      const { url } = await shrink(f)
      const d = new Date(f.lastModified)
      const title = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
      next[i] = { url, title, date: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, caption: frames[i].caption }
    } catch { /* skip unreadable file */ }
  }
  set({ photos: { ...useStore.getState().photos, ...next }, toast: files.length > frames.length ? `Hung ${frames.length} of ${files.length} photos — the museum is full.` : `Hung ${Object.keys(next).length} photos.` })
  setTimeout(() => useStore.getState().set({ toast: null }), 3500)
}
