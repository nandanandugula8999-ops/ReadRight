import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { clearProgress, loadProgress, saveProgress } from '../utils/progress'
import UploadDropzone from '../components/UploadDropzone'
import Disclaimer from '../components/Disclaimer'
import { cropImageToSquare, dataUrlToBlob, fileToDataUrl, rotateImage, cropImageToRect, loadImage } from '../utils/image'
import { predictHandwriting, getScreeningSummary } from '../api/client'
import { uid } from '../utils/storage'
import type { LetterResult, ScreeningRecord } from '../types'
import { DEFAULT_TARGET_LETTERS } from '../utils/letters'

interface PhotoItem {
  id: string;
  name: string;
  originalDataUrl: string;
  dataUrl: string; // current (after crop/rotate)
  targetLetter: string;
}

export default function UploadMode() {
  const { draftChild, consentGiven, saveScreening } = useApp()
  const navigate = useNavigate()
  const location = useLocation()

  const [restored] = useState(() => {
    const saved = loadProgress<{ items: PhotoItem[] }>()
    if (!saved || saved.path !== '/screen/upload') return null
    return Array.isArray(saved.data?.items) && saved.data.items.length > 0 ? saved.data.items : null
  })

  const [items, setItems] = useState<PhotoItem[]>(() => restored ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<PhotoItem | null>(null)

  useEffect(() => {
    document.title = 'Upload handwriting · ReadRight'
  }, [])

  // Best-effort resume after an automatic sign-out. Photo data URLs can be
  // large, so saveProgress silently gives up if the quota is exceeded.
  useEffect(() => {
    if (!draftChild) return
    saveProgress('/screen/upload', location.search, { items })
  }, [draftChild, items, location.search])

  if (!draftChild) {
    return (
      <div className="container-page py-14 max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <h1 className="text-2xl font-bold mb-3">Add child details first</h1>
          <p style={{ color: 'var(--muted)' }}>We need a name and age before uploading photos.</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/details?mode=upload')}>Go to details</button>
        </div>
      </div>
    )
  }
  if (!consentGiven) {
    navigate('/consent?mode=upload')
  }

  async function handleFile(file: File) {
    setError(null)
    const dataUrl = await fileToDataUrl(file)
    const cropped = await cropImageToSquare(dataUrl)
    const nextLetter = DEFAULT_TARGET_LETTERS[items.length % DEFAULT_TARGET_LETTERS.length]
    setItems((prev) => [...prev, { id: uid('photo'), name: file.name, originalDataUrl: dataUrl, dataUrl: cropped, targetLetter: nextLetter }])
  }

  function updateItem(id: string, patch: Partial<PhotoItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }
  function removeItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }

  const canAnalyse = items.length > 0 && items.every((i) => /^[a-zA-Z]$/.test(i.targetLetter))

  async function analyse() {
    if (!canAnalyse || !draftChild) { setError('Please add at least one photo and make sure each has a target letter.'); return }
    setBusy(true)
    setError(null)
    const results: LetterResult[] = []
    try {
      for (const item of items) {
        const blob = dataUrlToBlob(item.dataUrl)
        const pred = await predictHandwriting({ image: blob, targetLetter: item.targetLetter.toLowerCase() })
        results.push({
          id: uid('lr'),
          targetLetter: item.targetLetter.toLowerCase(),
          prediction: pred.prediction,
          confidence: pred.confidence,
          imageDataUrl: item.dataUrl,
          source: 'upload',
        })
      }
      const summary = await getScreeningSummary({
        results: results.map((r) => ({ letter: r.targetLetter, prediction: r.prediction, confidence: r.confidence })),
      })
      const record: ScreeningRecord = {
        id: uid('scr'),
        child: draftChild,
        date: new Date().toISOString(),
        mode: 'upload',
        letters: results,
        summary,
      }
      saveScreening(record)
      clearProgress()
      navigate(`/results/${record.id}`, { state: { record } })
    } catch (e: any) {
      setError(e?.message || 'Something went wrong while analysing. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page py-8 md:py-10">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <span className="pill mb-3">Photo upload mode</span>
          <h1 className="text-2xl md:text-3xl font-bold mt-3 mb-1">Upload handwriting photos</h1>
          <p className="m-0" style={{ color: 'var(--muted)' }}>For <strong style={{ color: 'var(--text)' }}>{draftChild.name}</strong>. Add one photo per letter, and tell us which letter was written.</p>
        </div>

        {restored && (
          <div
            className="mb-6 p-4 rounded-xl text-sm"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)', border: '1px solid var(--border)' }}
            role="status"
          >
            We restored the {restored.length} photo{restored.length === 1 ? '' : 's'} you had added before your last
            sign-out.
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="space-y-6">
            <div className="card p-6">
              <UploadDropzone onFile={handleFile} label="Add a letter photo" hint="Drag and drop here, choose a file, or use your camera. One letter per photo." />
            </div>

            {items.length > 0 && (
              <div className="card p-6">
                <h2 className="text-xl font-bold mt-0 mb-4">Photos to analyse ({items.length})</h2>
                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <div key={item.id} className="flex gap-4 items-start p-4 rounded-xl border flex-col sm:flex-row" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
                      <img src={item.dataUrl} alt={`Uploaded letter ${idx + 1}`} className="w-28 h-28 object-contain rounded-xl border bg-white" style={{ borderColor: 'var(--border)' }} />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold mb-1 truncate" title={item.name}>{item.name}</div>
                        <label className="label !mb-1 !text-sm" htmlFor={`letter-${item.id}`}>Which letter was the child asked to write?</label>
                        <div className="flex gap-3 items-center flex-wrap">
                          <input id={`letter-${item.id}`} className="input !w-24 !min-h-[48px]" maxLength={1} value={item.targetLetter} onChange={(e) => updateItem(item.id, { targetLetter: e.target.value.slice(-1).toLowerCase() })} placeholder="e.g. b" />
                          <button className="btn btn-ghost !min-h-[44px]" onClick={() => setEditing(item)}>Crop / rotate</button>
                          <button className="btn btn-ghost !min-h-[44px]" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}>Remove</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl" style={{ background: 'var(--danger-soft)', color: '#7a332b' }} role="alert">
                <div className="flex items-start justify-between gap-3">
                  <p className="m-0">{error}</p>
                  <button className="btn btn-ghost !min-h-[44px]" onClick={() => setError(null)}>Dismiss</button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 flex-wrap">
              <button
                className="btn btn-ghost"
                onClick={() => {
                  if (items.length > 0 && !confirm('Exit and discard these uploaded photos?')) return
                  clearProgress()
                  navigate('/')
                }}
                disabled={busy}
              >
                Exit
              </button>
              <button className="btn btn-primary !px-10" onClick={analyse} disabled={busy || !canAnalyse}>
                {busy ? <><Spinner /> Analysing the handwriting...</> : `Analyse ${items.length} letter${items.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card p-6">
              <h2 className="text-lg font-bold mt-0 mb-3">Tips for a good photo</h2>
              <ul className="m-0 pl-5 space-y-2 text-[0.95rem]" style={{ color: 'var(--muted)' }}>
                <li>Use plain white paper and a dark pen or pencil.</li>
                <li>Take the photo in good light (no heavy shadows).</li>
                <li>Write <strong style={{ color: 'var(--text)' }}>one letter per photo</strong>.</li>
                <li>Hold the camera straight above the paper.</li>
                <li>Make sure the letter fills most of the frame.</li>
              </ul>
            </div>
            <Disclaimer />
          </div>
        </div>
      </div>

      {editing && (
        <CropModal
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(dataUrl) => { updateItem(editing.id, { dataUrl }); setEditing(null) }}
        />
      )}
    </div>
  )
}

function Spinner() {
  return <span className="inline-block w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true" />
}

function CropModal({ item, onClose, onSave }: { item: PhotoItem; onClose: () => void; onSave: (dataUrl: string) => void }) {
  const [src, setSrc] = useState(item.originalDataUrl)
  const [rotation, setRotation] = useState(0)
  const [busy, setBusy] = useState(false)
  const [crop, setCrop] = useState({ x: 0.1, y: 0.1, s: 0.8 }) // relative
  const [dragging, setDragging] = useState<null | { dx: number; dy: number }>(null)

  const displaySrc = src

  async function doRotate() {
    setBusy(true)
    try {
      const next = ((rotation + 90) % 360)
      const rotated = await rotateImage(src, 90)
      setSrc(rotated)
      setRotation(next)
      setCrop({ x: 0.1, y: 0.1, s: 0.8 })
    } finally { setBusy(false) }
  }

  async function doSave() {
    setBusy(true)
    try {
      const img = await loadImage(displaySrc)
      // convert relative crop to pixels (square)
      const side = Math.min(img.width, img.height) * crop.s
      const x = crop.x * img.width
      const y = crop.y * img.height
      const maxSide = Math.min(img.width - x, img.height - y, side)
      const final = await cropImageToRect(displaySrc, { x: Math.max(0, x), y: Math.max(0, y), w: Math.max(10, maxSide), h: Math.max(10, maxSide) }, 1024)
      onSave(final)
    } finally { setBusy(false) }
  }

  function onPointerDown(e: React.PointerEvent) {
    const box = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
    setDragging({ dx: e.clientX - (box.left + crop.x * box.width), dy: e.clientY - (box.top + crop.y * box.height) })
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!dragging) return
    const box = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
    const nx = (e.clientX - box.left - dragging.dx) / box.width
    const ny = (e.clientY - box.top - dragging.dy) / box.height
    setCrop((c) => ({ ...c, x: Math.min(1 - c.s, Math.max(0, nx)), y: Math.min(1 - c.s, Math.max(0, ny)) }))
  }
  function onPointerUp() { setDragging(null) }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Crop and rotate photo">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative card p-6 md:p-8 w-full max-w-3xl max-h-[92vh] overflow-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold m-0 mb-1">Crop &amp; rotate</h2>
            <p className="m-0" style={{ color: 'var(--muted)' }}>Move the square over the letter. Make the letter fill the box.</p>
          </div>
          <button className="btn btn-ghost !min-h-[44px]" onClick={onClose}>Close</button>
        </div>

        <div className="relative mx-auto max-w-[520px] select-none" style={{ touchAction: 'none' }}
          onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={onPointerUp}>
          <img src={displaySrc} alt="Photo to crop" className="w-full h-auto rounded-xl block" />
          <div className="absolute border-2 rounded-lg cursor-move" style={{
            left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.s * 100}%`, aspectRatio: '1/1',
            borderColor: 'var(--primary)', boxShadow: '0 0 0 9999px rgba(0,0,0,0.25)'
          }} onPointerDown={onPointerDown} aria-label="Crop area" role="slider" aria-valuenow={Math.round(crop.s * 100)} tabIndex={0} />
        </div>

        <div className="mt-4">
          <label className="label">Crop size</label>
          <input type="range" min={0.2} max={1} step={0.01} value={crop.s} onChange={(e) => {
            const s = Number(e.target.value)
            setCrop((c) => ({ s, x: Math.min(c.x, 1 - s), y: Math.min(c.y, 1 - s) }))
          }} className="w-full" />
        </div>

        <div className="mt-5 flex gap-3 flex-wrap">
          <button className="btn btn-secondary" onClick={doRotate} disabled={busy}>Rotate 90°</button>
          <button className="btn btn-primary" onClick={doSave} disabled={busy}>{busy ? 'Working...' : 'Save crop'}</button>
          <button className="btn btn-ghost" onClick={() => { setSrc(item.originalDataUrl); setCrop({ x: 0.1, y: 0.1, s: 0.8 }) }}>Reset</button>
        </div>
      </div>
    </div>
  )
}
