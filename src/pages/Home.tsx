import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="container-page pt-10 md:pt-16 pb-10">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <span className="pill mb-5">For parents &amp; teachers</span>
            <h1 className="section-title mt-4 mb-5" style={{ color: 'var(--text)' }}>
              A gentle handwriting check for <span style={{ color: 'var(--primary-strong)' }}>dyslexia indicators</span>
            </h1>
            <p className="section-lead mb-8">
              ReadRight helps adults spot common letter-reversal patterns in a child's handwriting. It takes a few minutes, feels like a game for the child, and gives you a clear, supportive report.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/details?mode=whiteboard" className="btn btn-primary text-[1.05rem] !px-8">
                <IconPen /> Draw on whiteboard
              </Link>
              <Link to="/details?mode=upload" className="btn btn-secondary text-[1.05rem] !px-8">
                <IconCamera /> Upload a photo
              </Link>
            </div>
            <p className="mt-5 text-[0.92rem]" style={{ color: 'var(--muted)' }}>
              Takes about 5 minutes. Best with a writing pad or stylus.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay: 0.1 }} className="relative">
            <div className="card p-6 md:p-8" style={{ background: 'var(--surface)' }}>
              <div className="flex items-center justify-between mb-5">
                <span className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>Practice writing</span>
                <span className="pill">Letter 2 of 10</span>
              </div>
              <div className="rounded-2xl p-6 md:p-8 text-center" style={{ background: 'var(--bg-soft)', border: '2px dashed #d6e6e3' }}>
                <p className="m-0 text-sm font-semibold mb-2" style={{ color: 'var(--muted)' }}>Write this letter</p>
                <div className="text-[7rem] leading-none font-bold" style={{ color: 'var(--primary-strong)', fontFamily: 'Lexend, sans-serif' }}>b</div>
                <div className="mt-4 mx-auto max-w-[260px] h-24 rounded-xl relative" style={{ background: '#fffdf8', border: '1px solid #e8e1d5' }}>
                  <svg className="absolute inset-0 w-full h-full" aria-hidden="true">
                    <line x1="10" y1="70%" x2="95%" y2="70%" stroke="#d8d2c8" strokeWidth="2" />
                    <line x1="10" y1="45%" x2="95%" y2="45%" stroke="#e8e2d8" strokeWidth="1.5" strokeDasharray="6 6" />
                    <path d="M85 65 C85 45, 100 35, 115 40 C135 48, 135 72, 112 75 C98 77, 88 68, 88 58 L88 28" stroke="#3b7f78" strokeWidth="5" fill="none" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex -space-x-1" aria-hidden="true">
                  {['#86cbc3','#f2c97a','#b6dbe6'].map((c,i)=>(<span key={i} className="w-8 h-8 rounded-full border-2 border-white" style={{background:c}}/>))}
                </div>
                <p className="m-0 text-sm" style={{ color: 'var(--muted)' }}>Friendly, calm, and made for children.</p>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-2 md:-left-6 card px-4 py-3 flex items-center gap-3" style={{ background: 'var(--surface)' }}>
              <span className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }} aria-hidden="true">✓</span>
              <div>
                <div className="text-sm font-bold">No pressure</div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>Go at the child's pace</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-12 md:py-16">
        <div className="text-center mb-10">
          <h2 className="text-[2rem] font-bold mb-3">How it works</h2>
          <p className="section-lead mx-auto">Three simple steps. You stay in control the whole time.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { n: '1', title: 'Set up', text: 'Add the child’s name and age, then choose to draw on the whiteboard or upload a photo.', icon: <IconForm /> },
            { n: '2', title: 'Write letters', text: 'The child writes a few letters (like b, d, p, q). We guide them one letter at a time.', icon: <IconPen /> },
            { n: '3', title: 'See the report', text: 'Get a clear, supportive summary with per-letter results you can save or download as a PDF.', icon: <IconReport /> },
          ].map((s) => (
            <div key={s.n} className="card p-7">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}>
                {s.icon}
              </div>
              <div className="text-sm font-bold mb-1" style={{ color: 'var(--primary)' }}>Step {s.n}</div>
              <h3 className="text-xl font-bold mb-2 mt-0">{s.title}</h3>
              <p className="m-0" style={{ color: 'var(--muted)' }}>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust / for who */}
      <section className="container-page pb-16">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card p-7 md:p-8" style={{ background: 'var(--primary-soft)', borderColor: '#cfe7e3' }}>
            <h2 className="text-2xl font-bold mt-0 mb-3">Made for real life</h2>
            <ul className="m-0 pl-5 space-y-3" style={{ color: '#2f5552' }}>
              <li><strong>Teachers</strong> can run a quick check in class with a tablet or writing pad.</li>
              <li><strong>Parents</strong> can try it at home and know when to ask a specialist.</li>
              <li><strong>Children</strong> see big letters, friendly prompts, and no scary timers.</li>
            </ul>
          </div>
          <div className="card p-7 md:p-8">
            <h2 className="text-2xl font-bold mt-0 mb-3">A note about privacy</h2>
            <p className="mt-0" style={{ color: 'var(--muted)' }}>Your child's name is never sent to the analysis service, only the handwriting image and the target letter. Screening history stays on this device, and you can delete it any time.</p>
            <div className="mt-5 p-4 rounded-xl text-[0.95rem]" style={{ background: 'var(--accent-soft)', color: '#6a4a00' }}>
              <strong>Important:</strong> This is a screening aid, not a medical diagnosis.
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function IconPen() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20h4l10.2-10.2a1 1 0 000-1.4l-2.6-2.6a1 1 0 00-1.4 0L4 16v4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M12.5 6.5l3 3" stroke="currentColor" strokeWidth="1.8"/></svg>
}
function IconCamera() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l1.2-2h7.6L17 7h2a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2h2z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.8"/></svg>
}
function IconForm() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3h7l5 5v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.8"/><path d="M14 3v5h5M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
}
function IconReport() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V5a2 2 0 00-2-2h-2" stroke="currentColor" strokeWidth="1.8"/><rect x="9" y="2" width="6" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.8"/><path d="M9 12l2 2 4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
