import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Whiteboard, { type WhiteboardHandle } from '../components/Whiteboard'
import { useApp } from '../context/AppContext'
import { DEFAULT_TARGET_LETTERS, pickLetters } from '../utils/letters'
import { predictHandwriting, getScreeningSummary } from '../api/client'
import { fileToDataUrl } from '../utils/image'
import { uid } from '../utils/storage'
import { clearProgress, loadProgress, saveProgress } from '../utils/progress'
import type { LetterResult, ScreeningRecord } from '../types'
import Disclaimer from '../components/Disclaimer'

const ENCOURAGEMENTS = ['Great job!', 'Nice writing!', 'You are doing so well!', 'Lovely work!', 'Keep going, superstar!', 'That was great!']

export default function WhiteboardMode() {
  const { draftChild, consentGiven, settings, updateSettings, saveScreening } = useApp()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  // Chosen once per screening so a reload or automatic sign-out resumes the
  // same letters instead of picking a new random set.
  const [letters] = useState<string[]>(() => {
    const raw = params.get('letters')
    if (raw) {
      const list = raw.split(',').map((s) => s.trim()).filter(Boolean)
      if (list.length) return list
    }
    return pickLetters(DEFAULT_TARGET_LETTERS, 10)
  })

  const [restored] = useState(() => {
    const saved = loadProgress<{ letters: string[]; index: number; results: LetterResult[] }>()
    if (!saved || saved.path !== '/screen/whiteboard') return null
    if (saved.data?.letters?.join(',') !== letters.join(',')) return null
    return saved.data
  })

  const [index, setIndex] = useState(() =>
    restored ? Math.min(Math.max(0, restored.index), letters.length - 1) : 0,
  )
  const [results, setResults] = useState<LetterResult[]>(() => restored?.results ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [celebrate, setCelebrate] = useState(false)
  const [message, setMessage] = useState('Let\'s write a letter!')
  const [showPadTip, setShowPadTip] = useState(settings.writingPadConfirmed === null)
  const [showCalibrate, setShowCalibrate] = useState(false)
  const boardRef = useRef<WhiteboardHandle>(null)

  useEffect(() => {
    if (!draftChild) navigate('/details?mode=whiteboard')
    else if (!consentGiven) navigate(`/consent?mode=whiteboard&letters=${encodeURIComponent(letters.join(','))}`)
  }, [draftChild, consentGiven, navigate, letters])

  // Keep the chosen letters in the URL so a reload restores the same screening.
  useEffect(() => {
    if (!params.get('letters')) {
      navigate(`/screen/whiteboard?letters=${encodeURIComponent(letters.join(','))}`, { replace: true })
    }
  }, [params, letters, navigate])

  // Best-effort snapshot for resuming after an automatic sign-out.
  useEffect(() => {
    if (!draftChild) return
    saveProgress('/screen/whiteboard', location.search, {
      letters,
      index,
      results: results.map((result) => ({ ...result, imageDataUrl: '' })),
    })
  }, [draftChild, letters, index, results, location.search])

  const target = letters[index]
  const doneCount = results.length
  const progress = (doneCount / letters.length) * 100

  async function submitCurrent() {
    if (!boardRef.current) return
    if (boardRef.current.isEmpty()) {
      setError('Please write the letter first, then press Done.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const blob = await boardRef.current.exportPng()
      const dataUrl = await fileToDataUrl(blob)
      const prediction = await predictHandwriting({ image: blob, targetLetter: target })
      const result: LetterResult = {
        id: uid('lr'),
        targetLetter: target,
        prediction: prediction.prediction,
        confidence: prediction.confidence,
        imageDataUrl: dataUrl,
        source: 'whiteboard',
      }
      const nextResults = [...results, result]
      setResults(nextResults)
      setCelebrate(true)
      setMessage(ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)])
      setTimeout(() => setCelebrate(false), 1200)

      if (index + 1 >= letters.length) {
        await finish(nextResults)
      } else {
        setIndex((i) => i + 1)
        boardRef.current.clear()
      }
    } catch (e: any) {
      setError(e?.message || 'Something went wrong while analysing. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function finish(finalResults: LetterResult[]) {
    if (!draftChild) return
    setBusy(true)
    try {
      const summary = await getScreeningSummary({
        results: finalResults.map((r) => ({ letter: r.targetLetter, prediction: r.prediction, confidence: r.confidence })),
      })
      const record: ScreeningRecord = {
        id: uid('scr'),
        child: draftChild,
        date: new Date().toISOString(),
        mode: 'whiteboard',
        letters: finalResults,
        summary,
      }
      saveScreening(record)
      clearProgress()
      navigate(`/results/${record.id}`, { state: { record } })
    } catch (e: any) {
      setError(e?.message || 'Could not finish the screening. Please try again.')
      setBusy(false)
    }
  }

  function handleUndo() { boardRef.current?.undo(); setError(null) }
  function handleClear() { boardRef.current?.clear(); setError(null) }

  if (!draftChild) return null

  return (
    <div className="container-page py-8 md:py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div>
            <span className="pill mb-3">Whiteboard mode</span>
            <h1 className="text-2xl md:text-3xl font-bold mt-3 mb-1">Let's write some letters</h1>
            <p className="m-0" style={{ color: 'var(--muted)' }}>Writing as <strong style={{ color: 'var(--text)' }}>{draftChild.name}</strong>. Take your time, there is no rush.</p>
          </div>
          <button className="btn btn-ghost" onClick={() => setShowCalibrate(true)}>Test writing pad</button>
        </div>

        {restored && restored.results.length > 0 && (
          <div
            className="mb-6 p-4 rounded-xl text-sm"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)', border: '1px solid var(--border)' }}
            role="status"
          >
            We restored the {restored.results.length} letter{restored.results.length === 1 ? '' : 's'} you had
            already finished before your last sign-out. Carry on where you left off.
          </div>
        )}

        {showPadTip && (
          <div className="card p-5 md:p-6 mb-6" style={{ background: 'var(--primary-soft)', borderColor: '#cfe7e3' }}>
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: '#d7ece9', color: 'var(--primary-strong)' }} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 3v4m0 10v4M3 12h4m10 0h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/></svg>
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold m-0 mb-1">For best results, use a writing pad or stylus</h2>
                <p className="m-0 mb-4" style={{ color: '#355e5a' }}>Children find it much easier to write naturally with a stylus or pen tablet than with a mouse. A finger on a tablet works too.</p>
                <div className="flex gap-3 flex-wrap">
                  <button className="btn btn-primary !min-h-[48px]" onClick={() => { updateSettings({ writingPadConfirmed: true }); setShowPadTip(false) }}>I'm using a writing pad</button>
                  <button className="btn btn-secondary !min-h-[48px]" onClick={() => { updateSettings({ writingPadConfirmed: false }); setShowPadTip(false) }}>I'll use mouse or touch</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Progress */}
        <div className="card p-5 mb-6">
          <div className="flex items-center justify-between gap-4 mb-3 flex-wrap">
            <div className="font-semibold">Letter {Math.min(index + 1, letters.length)} of {letters.length}</div>
            <div className="text-sm" style={{ color: 'var(--muted)' }}>{doneCount} done</div>
          </div>
          <div className="h-3 rounded-full overflow-hidden" style={{ background: '#e6ecea' }} aria-label={`Progress ${doneCount} of ${letters.length}`}>
            <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, var(--primary), #7BC7BE)' }} initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
          </div>
        </div>

        <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Target letter */}
          <div className="card p-6 md:p-7 text-center lg:sticky lg:top-24">
            <p className="m-0 text-sm font-semibold mb-2" style={{ color: 'var(--muted)' }}>Please write this letter</p>
            <div className="rounded-3xl py-6 px-4 mb-4 relative overflow-hidden" style={{ background: 'var(--bg-soft)', border: '2px dashed #d4e5e2' }}>
              <motion.div key={target} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[9rem] md:text-[10rem] leading-none font-bold" style={{ color: 'var(--primary-strong)' }} aria-label={`Target letter ${target}`}>
                {target}
              </motion.div>
              <AnimatePresence>
                {celebrate && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 pointer-events-none" aria-hidden="true">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <motion.span key={i} className="absolute text-2xl" style={{ left: `${10 + (i * 7) % 80}%`, top: '40%' }}
                        initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -120 - (i % 5) * 20, x: ((i % 3) - 1) * 40, opacity: 0, scale: 1 }} transition={{ duration: 1, delay: i * 0.02 }}>
                        {['⭐', '✨', '🌟', '💚', '🎉'][i % 5]}
                      </motion.span>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <p className="m-0 text-lg font-semibold" style={{ color: 'var(--primary-strong)' }} aria-live="polite">{message}</p>
            <div className="mt-5 text-sm p-3 rounded-xl" style={{ background: 'var(--accent-soft)', color: '#6a4a00' }}>
              Tip: write the letter just like you normally would.
            </div>
          </div>

          {/* Canvas area */}
          <div className="card p-4 md:p-6">
            <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
              <div>
                <h2 className="text-lg font-bold m-0">Write here</h2>
                <p className="m-0 text-sm" style={{ color: 'var(--muted)' }}>Use the lines to help you.</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button type="button" className="btn btn-ghost !min-h-[48px]" onClick={handleUndo} disabled={busy} aria-label="Undo last stroke">Undo</button>
                <button type="button" className="btn btn-ghost !min-h-[48px]" onClick={handleClear} disabled={busy} aria-label="Clear the board">Clear</button>
              </div>
            </div>

            <Whiteboard ref={boardRef} disabled={busy} />

            {error && (
              <div className="mt-4 p-4 rounded-xl flex items-start justify-between gap-3" style={{ background: 'var(--danger-soft)', color: '#7a332b' }} role="alert">
                <p className="m-0">{error}</p>
                <button className="btn btn-ghost !min-h-[44px]" onClick={() => setError(null)}>Dismiss</button>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-4 flex-wrap">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  if (results.length > 0 && !confirm('Exit and discard this unfinished screening?')) return
                  clearProgress()
                  navigate('/')
                }}
                disabled={busy}
              >
                Exit
              </button>
              <button type="button" className="btn btn-primary !px-10" onClick={submitCurrent} disabled={busy}>
                {busy ? (
                  <><Spinner /> Analysing...</>
                ) : index + 1 >= letters.length ? 'Done, see results' : 'Done, next letter'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <Disclaimer />
        </div>
      </div>

      {showCalibrate && <CalibrateModal onClose={() => setShowCalibrate(false)} />}
    </div>
  )
}

function Spinner() {
  return <span className="inline-block w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true" />
}

function CalibrateModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<WhiteboardHandle>(null)
  const [ok, setOk] = useState(false)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Test your writing pad">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative card p-6 md:p-8 w-full max-w-3xl max-h-[90vh] overflow-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold m-0 mb-1">Test your writing pad</h2>
            <p className="m-0" style={{ color: 'var(--muted)' }}>Scribble below to make sure your pen or pad is working. If you see smooth lines, you are ready.</p>
          </div>
          <button className="btn btn-ghost !min-h-[44px]" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <Whiteboard ref={ref} />
        <div className="mt-4 flex gap-3 flex-wrap items-center">
          <button className="btn btn-secondary" onClick={() => ref.current?.clear()}>Clear</button>
          <button className="btn btn-primary" onClick={() => setOk(true)}>It works!</button>
          {ok && <span className="font-semibold" style={{ color: 'var(--ok)' }}>Great, you're ready to go.</span>}
        </div>
      </div>
    </div>
  )
}
