import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { uid } from '../utils/storage'
import type { ChildProfile } from '../types'
import { DEFAULT_TARGET_LETTERS, LETTER_PRESETS, normalizeLetterInput, pickLetters } from '../utils/letters'

export default function ChildDetails() {
  const { draftChild, setDraftChild, settings, updateSettings } = useApp()
  const [params] = useSearchParams()
  const mode = (params.get('mode') === 'upload' ? 'upload' : 'whiteboard') as 'upload' | 'whiteboard'
  const navigate = useNavigate()

  const [name, setName] = useState(draftChild?.name || '')
  const [age, setAge] = useState(draftChild?.age?.toString() || '')
  const [grade, setGrade] = useState(draftChild?.grade || '')
  const [dominantHand, setDominantHand] = useState<ChildProfile['dominantHand']>(draftChild?.dominantHand || 'unsure')
  const [language, setLanguage] = useState(draftChild?.language || 'English')
  const [conductedBy, setConductedBy] = useState<ChildProfile['conductedBy']>(draftChild?.conductedBy || 'parent')

  // whiteboard setup
  const [count, setCount] = useState(10)
  const [preset, setPreset] = useState(LETTER_PRESETS[0].label)
  const [custom, setCustom] = useState('')
  const [padChoice, setPadChoice] = useState<'pad' | 'mouse' | null>(settings.writingPadConfirmed === true ? 'pad' : settings.writingPadConfirmed === false ? 'mouse' : null)

  const [errors, setErrors] = useState<Record<string, string>>({})

  const chosenLetters = useMemo(() => {
    if (custom.trim()) {
      const n = normalizeLetterInput(custom)
      if (n.length) return pickLetters(n, count)
    }
    const p = LETTER_PRESETS.find((p) => p.label === preset)
    return pickLetters(p?.letters || DEFAULT_TARGET_LETTERS, count)
  }, [custom, preset, count])

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = 'Please enter the child\'s name or nickname.'
    const ageNum = Number(age)
    if (!age || Number.isNaN(ageNum) || ageNum < 3 || ageNum > 18) next.age = 'Please enter an age between 3 and 18.'
    if (mode === 'whiteboard' && !padChoice) next.pad = 'Please choose how the child will write.'
    setErrors(next)
    if (Object.keys(next).length) return

    const child: ChildProfile = {
      id: draftChild?.id || uid('child'),
      name: name.trim(),
      age: ageNum,
      grade: grade.trim(),
      dominantHand,
      language: language.trim() || 'English',
      conductedBy,
      createdAt: draftChild?.createdAt || new Date().toISOString(),
    }
    setDraftChild(child)
    updateSettings({ writingPadConfirmed: padChoice === 'pad' })
    const lettersParam = encodeURIComponent(chosenLetters.join(','))
    navigate(`/consent?mode=${mode}&letters=${lettersParam}`)
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-3xl mx-auto">
        <span className="pill mb-4">Step 1 of 3</span>
        <h1 className="section-title mt-4 mb-3">About the child</h1>
        <p className="section-lead mb-8">We only need a few details. The child's name is never sent to the analysis service.</p>

        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <div className="card p-6 md:p-8 space-y-5">
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="label" htmlFor="name">Child's name or nickname <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sam" autoComplete="off" required aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
                {errors.name && <p id="name-err" className="help" style={{ color: '#b04a3e' }}>{errors.name}</p>}
              </div>
              <div>
                <label className="label" htmlFor="age">Age <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input id="age" className="input" type="number" min={3} max={18} value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 7" required aria-invalid={!!errors.age} aria-describedby={errors.age ? 'age-err' : undefined} />
                {errors.age && <p id="age-err" className="help" style={{ color: '#b04a3e' }}>{errors.age}</p>}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="label" htmlFor="grade">Grade / class (optional)</label>
                <input id="grade" className="input" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g. Grade 2" />
              </div>
              <div>
                <label className="label" htmlFor="hand">Dominant hand</label>
                <select id="hand" className="select" value={dominantHand} onChange={(e) => setDominantHand(e.target.value as ChildProfile['dominantHand'])}>
                  <option value="right">Right hand</option>
                  <option value="left">Left hand</option>
                  <option value="mixed">Mixed / not sure yet</option>
                  <option value="unsure">Prefer not to say</option>
                </select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="label" htmlFor="lang">Language</label>
                <input id="lang" className="input" value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="e.g. English" />
              </div>
              <div>
                <label className="label" htmlFor="who">Who is running this screening?</label>
                <select id="who" className="select" value={conductedBy} onChange={(e) => setConductedBy(e.target.value as ChildProfile['conductedBy'])}>
                  <option value="parent">Parent / guardian</option>
                  <option value="teacher">Teacher</option>
                  <option value="other">Other adult</option>
                </select>
              </div>
            </div>
          </div>

          {mode === 'whiteboard' && (
            <div className="card p-6 md:p-8 space-y-5">
              <h2 className="text-xl font-bold m-0">Whiteboard setup</h2>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className="label" htmlFor="count">How many letters?</label>
                  <select id="count" className="select" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                    <option value={5}>5 letters (quick)</option>
                    <option value={10}>10 letters (recommended)</option>
                    <option value={15}>15 letters (thorough)</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="preset">Letter set</label>
                  <select id="preset" className="select" value={preset} onChange={(e) => setPreset(e.target.value)}>
                    {LETTER_PRESETS.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="custom">Or choose your own letters (optional)</label>
                <input id="custom" className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. b, d, p, q, m, w" />
                <p className="help">Type letters separated by commas or spaces. Leave blank to use the set above.</p>
              </div>
              <div className="p-4 rounded-xl" style={{ background: 'var(--bg-soft)' }}>
                <div className="text-sm font-semibold mb-2">Letters in this session ({chosenLetters.length}):</div>
                <div className="flex flex-wrap gap-2">
                  {chosenLetters.map((l, i) => (
                    <span key={`${l}-${i}`} className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--primary-strong)' }}>{l}</span>
                  ))}
                </div>
              </div>

              <div>
                <fieldset>
                  <legend className="label">How will the child write? <span style={{ color: 'var(--danger)' }}>*</span></legend>
                  <p className="help mt-0 mb-3">For best results, a writing pad or stylus is recommended. Children find it much easier to write naturally than with a mouse.</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className={`flex gap-3 items-start p-4 rounded-xl border-2 cursor-pointer ${padChoice === 'pad' ? '' : ''}`} style={{ borderColor: padChoice === 'pad' ? 'var(--primary)' : 'var(--border)', background: padChoice === 'pad' ? 'var(--primary-soft)' : 'var(--surface)' }}>
                      <input type="radio" name="pad" className="mt-1" checked={padChoice === 'pad'} onChange={() => setPadChoice('pad')} />
                      <span><span className="font-semibold block">I'm using a writing pad / stylus</span><span className="text-sm" style={{ color: 'var(--muted)' }}>Recommended for the most natural writing.</span></span>
                    </label>
                    <label className={`flex gap-3 items-start p-4 rounded-xl border-2 cursor-pointer`} style={{ borderColor: padChoice === 'mouse' ? 'var(--primary)' : 'var(--border)', background: padChoice === 'mouse' ? 'var(--primary-soft)' : 'var(--surface)' }}>
                      <input type="radio" name="pad" className="mt-1" checked={padChoice === 'mouse'} onChange={() => setPadChoice('mouse')} />
                      <span><span className="font-semibold block">I'll use a mouse or touch</span><span className="text-sm" style={{ color: 'var(--muted)' }}>That's okay too, we'll do our best.</span></span>
                    </label>
                  </div>
                  {errors.pad && <p className="help" style={{ color: '#b04a3e' }}>{errors.pad}</p>}
                </fieldset>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>Back</button>
            <button type="submit" className="btn btn-primary">Continue</button>
          </div>
        </form>
      </div>
    </div>
  )
}
