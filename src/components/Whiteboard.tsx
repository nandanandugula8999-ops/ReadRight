import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

export interface StrokePoint { x: number; y: number; t: number; p: number }
export interface Stroke { points: StrokePoint[] }

export interface WhiteboardHandle {
  clear: () => void;
  undo: () => void;
  isEmpty: () => boolean;
  exportPng: () => Promise<Blob>;
  getStrokes: () => Stroke[];
  getCanvas: () => HTMLCanvasElement | null;
}

interface Props {
  width?: number;
  height?: number;
  disabled?: boolean;
}

/**
 * Whiteboard optimised for pen/touch/stylus:
 * - Pointer Events (pointerdown/move/up/cancel)
 * - Pen pressure when available (pointerType === 'pen')
 * - touch-action: none to prevent scroll while drawing
 * - Quadratic-curve smoothing for natural strokes
 * - Faint handwriting guide lines (baseline + midline)
 * Export renders strokes only (no guide lines) as a cropped, centered, square PNG.
 */
const Whiteboard = forwardRef<WhiteboardHandle, Props>(function Whiteboard({ width = 900, height = 520, disabled = false }, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const current = useRef<StrokePoint[] | null>(null)
  const drawing = useRef(false)
  const [size, setSize] = useState({ w: width, h: height })

  // Responsive sizing based on container width, keep aspect ratio.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const cw = el.clientWidth
      const w = Math.max(280, Math.floor(cw))
      const h = Math.max(280, Math.floor(w * 0.58))
      setSize({ w, h })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Redraw whenever strokes or size change.
  useEffect(() => {
    drawAll(strokes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, size.w, size.h])

  function getCtx() {
    const c = canvasRef.current
    if (!c) return null
    return c.getContext('2d')
  }

  function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, guides: boolean) {
    // Soft off-white paper
    ctx.fillStyle = '#FFFDF8'
    ctx.fillRect(0, 0, w, h)
    if (!guides) return

    // Guide lines: baseline and midline like handwriting paper
    const baselineY = Math.round(h * 0.72)
    const midY = Math.round(h * 0.48)
    const topY = Math.round(h * 0.24)

    ctx.strokeStyle = '#D8DDE0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(24, baselineY)
    ctx.lineTo(w - 24, baselineY)
    ctx.stroke()

    ctx.strokeStyle = '#E6DCCF'
    ctx.lineWidth = 1.5
    ctx.setLineDash([10, 8])
    ctx.beginPath()
    ctx.moveTo(24, midY)
    ctx.lineTo(w - 24, midY)
    ctx.stroke()

    ctx.strokeStyle = '#EFE8DD'
    ctx.lineWidth = 1
    ctx.setLineDash([6, 8])
    ctx.beginPath()
    ctx.moveTo(24, topY)
    ctx.lineTo(w - 24, topY)
    ctx.stroke()
    ctx.setLineDash([])

    // left margin hint
    ctx.strokeStyle = '#F0D9D9'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(70, 20)
    ctx.lineTo(70, h - 20)
    ctx.stroke()
  }

  function drawStroke(ctx: CanvasRenderingContext2D, points: StrokePoint[]) {
    if (points.length === 0) return
    ctx.save()
    ctx.strokeStyle = '#1F1F1F'
    ctx.fillStyle = '#1F1F1F'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (points.length === 1) {
      const p = points[0]
      ctx.beginPath()
      ctx.arc(p.x, p.y, Math.max(2.5, (p.p || 0.6) * 6), 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      return
    }

    // Quadratic smoothing: draw through midpoints.
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1]
      const curr = points[i]
      const midX = (prev.x + curr.x) / 2
      const midY = (prev.y + curr.y) / 2
      // Pressure-sensitive width: pen gives pressure 0..1, mouse/touch defaults.
      const pressure = curr.p > 0 ? curr.p : 0.6
      ctx.lineWidth = Math.max(3, Math.min(11, 3.5 + pressure * 7))
      ctx.beginPath()
      if (i === 1) {
        ctx.moveTo(prev.x, prev.y)
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY)
      } else {
        const prevMidX = (points[i - 2].x + prev.x) / 2
        const prevMidY = (points[i - 2].y + prev.y) / 2
        ctx.moveTo(prevMidX, prevMidY)
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY)
      }
      ctx.stroke()
    }

    // last segment to final point
    const last = points[points.length - 1]
    const before = points[points.length - 2]
    ctx.beginPath()
    ctx.lineWidth = Math.max(3, Math.min(11, 3.5 + (last.p > 0 ? last.p : 0.6) * 7))
    ctx.moveTo((before.x + last.x) / 2, (before.y + last.y) / 2)
    ctx.quadraticCurveTo(last.x, last.y, last.x, last.y)
    ctx.stroke()
    ctx.restore()
  }

  function drawAll(all: Stroke[], includeCurrent = false) {
    const ctx = getCtx()
    if (!ctx) return
    drawBackground(ctx, size.w, size.h, true)
    for (const s of all) drawStroke(ctx, s.points)
    if (includeCurrent && current.current) drawStroke(ctx, current.current)
  }

  function localPoint(e: React.PointerEvent<HTMLCanvasElement>): StrokePoint {
    const rect = canvasRef.current!.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * size.w,
      y: ((e.clientY - rect.top) / rect.height) * size.h,
      t: Date.now(),
      p: e.pointerType === 'pen' ? (e.pressure || 0.6) : 0.6,
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return
    // Only primary button for mouse; pen/touch always ok.
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.preventDefault()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    drawing.current = true
    current.current = [localPoint(e)]
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !current.current) return
    e.preventDefault()
    const events = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent]
    let added = false
    for (const ev of events) {
      const rect = canvasRef.current!.getBoundingClientRect()
      const pt: StrokePoint = {
        x: ((ev.clientX - rect.left) / rect.width) * size.w,
        y: ((ev.clientY - rect.top) / rect.height) * size.h,
        t: Date.now(),
        p: e.pointerType === 'pen' ? (ev.pressure || 0.6) : 0.6,
      }
      const pts = current.current
      const last = pts[pts.length - 1]
      const dx = pt.x - last.x
      const dy = pt.y - last.y
      if (dx * dx + dy * dy < 1.5) continue
      pts.push(pt)
      added = true
    }
    if (!added) return
    drawAll(strokes, true)
  }

  function endStroke() {
    if (!drawing.current || !current.current) return
    drawing.current = false
    const finished = { points: current.current }
    current.current = null
    if (finished.points.length > 0) {
      setStrokes((prev) => [...prev, finished])
    } else {
      drawAll(strokes)
    }
  }

  useImperativeHandle(ref, () => ({
    clear() {
      setStrokes([])
      current.current = null
      drawing.current = false
    },
    undo() {
      setStrokes((prev) => prev.slice(0, -1))
    },
    isEmpty() {
      return strokes.length === 0 && (!current.current || current.current.length === 0)
    },
    async exportPng() {
      // Render strokes ONLY (no guide lines) on white background for clean export.
      const off = document.createElement('canvas')
      off.width = size.w
      off.height = size.h
      const ctx = off.getContext('2d')!
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, size.w, size.h)
      for (const s of strokes) drawStroke(ctx, s.points)
      const { exportCanvasAsPng } = await import('../utils/image')
      return exportCanvasAsPng(off, 512, 0.2)
    },
    getStrokes() {
      return strokes.map((s) => ({ points: s.points.map((p) => ({ ...p })) }))
    },
    getCanvas() {
      return canvasRef.current
    },
  }), [strokes, size.w, size.h])

  return (
    <div ref={containerRef} className="w-full">
      <div className="rounded-2xl overflow-hidden border-2" style={{ borderColor: '#d7e7e4', background: '#FFFDF8' }}>
        <canvas
          ref={canvasRef}
          width={size.w}
          height={size.h}
          className="canvas-wrap block w-full"
          style={{ touchAction: 'none', cursor: disabled ? 'not-allowed' : 'crosshair', display: 'block', width: '100%', height: 'auto' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerLeave={endStroke}
          onPointerCancel={endStroke}
          aria-label="Drawing area. Use your pen, finger, or mouse to write the letter here."
          role="img"
        />
      </div>
      <p className="mt-2 text-sm text-center" style={{ color: 'var(--muted)' }}>
        Use a pen, stylus, finger, or mouse to write inside the box.
      </p>
    </div>
  )
})

export default Whiteboard
