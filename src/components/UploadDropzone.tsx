import { useRef, useState } from 'react'

interface Props {
  onFile: (file: File) => void;
  accept?: string;
  label?: string;
  hint?: string;
}

export default function UploadDropzone({ onFile, accept = 'image/*', label = 'Upload a photo', hint }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleFiles(files: FileList | null) {
    setError(null)
    const file = files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('Please choose an image file (JPG or PNG).'); return }
    if (file.size > 5 * 1024 * 1024) { setError('This file is too large. Please use an image under 5 MB.'); return }
    onFile(file)
  }

  return (
    <div>
      <div
        className="rounded-2xl border-2 border-dashed p-8 text-center transition-colors"
        style={{ borderColor: drag ? 'var(--primary)' : '#cfe0dc', background: drag ? 'var(--primary-soft)' : 'var(--bg-soft)' }}
        onDragEnter={(e) => { e.preventDefault(); setDrag(true) }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles(e.dataTransfer.files) }}
      >
        <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center" style={{ background: '#dcefeb', color: 'var(--primary-strong)' }} aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0l-4 4m4-4l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M4 20h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </div>
        <p className="m-0 font-semibold text-lg">{label}</p>
        <p className="mt-1 mb-5" style={{ color: 'var(--muted)' }}>{hint || 'Drag and drop an image here, or choose a file.'}</p>
        <div className="flex gap-3 justify-center flex-wrap">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>Choose a photo</button>
          <label className="btn btn-secondary cursor-pointer">
            Use camera
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => handleFiles(e.target.files)} />
          </label>
        </div>
        <input ref={inputRef} type="file" accept={accept} className="sr-only" onChange={(e) => handleFiles(e.target.files)} aria-label="Choose an image file" />
      </div>
      {error && <p className="mt-3 text-sm" style={{ color: '#b04a3e' }} role="alert">{error}</p>}
    </div>
  )
}
