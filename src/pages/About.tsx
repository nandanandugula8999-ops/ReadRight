import { Link } from 'react-router-dom'

export default function About() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="max-w-4xl mx-auto">
        <span className="pill mb-4">About &amp; help</span>
        <h1 className="section-title mt-4 mb-3">How ReadRight helps</h1>
        <p className="section-lead mb-10">This tool helps parents and teachers notice handwriting patterns that are sometimes linked to dyslexia. It is a friendly first step, not a diagnosis.</p>

        <div className="space-y-6">
          <section className="card p-6 md:p-8">
            <h2 className="text-2xl font-bold mt-0 mb-3">What are letter reversals?</h2>
            <p style={{ color: 'var(--muted)' }} className="mt-0">
              Some children mirror letters that look alike, such as <strong style={{ color: 'var(--text)' }}>b</strong> and <strong style={{ color: 'var(--text)' }}>d</strong>, or <strong style={{ color: 'var(--text)' }}>p</strong> and <strong style={{ color: 'var(--text)' }}>q</strong>. This can be a normal part of learning to write, especially for younger children.
            </p>
            <p style={{ color: 'var(--muted)' }} className="mb-0">
              When reversals happen often after early reading and writing practice, it can be worth paying closer attention and talking with a specialist. ReadRight looks for these patterns and gives you a clear summary to support that conversation.
            </p>
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-2xl font-bold mt-0 mb-4">Tips for running a screening</h2>
            <ul className="m-0 pl-5 space-y-3" style={{ color: 'var(--muted)' }}>
              <li><strong style={{ color: 'var(--text)' }}>Make it relaxed.</strong> Tell the child it's just writing practice. There is no pass or fail.</li>
              <li><strong style={{ color: 'var(--text)' }}>Use a writing pad or stylus if you can.</strong> It feels more natural than a mouse.</li>
              <li><strong style={{ color: 'var(--text)' }}>Sit nearby.</strong> An adult should guide the session, read the prompt, and encourage the child.</li>
              <li><strong style={{ color: 'var(--text)' }}>One letter at a time.</strong> Let the child finish before moving on.</li>
              <li><strong style={{ color: 'var(--text)' }}>Good setup for photos.</strong> Plain white paper, dark pen, good light, camera held straight above.</li>
              <li><strong style={{ color: 'var(--text)' }}>Watch the child, not just the score.</strong> If writing feels very hard or frustrating, that matters too.</li>
            </ul>
          </section>

          <section className="card p-6 md:p-8">
            <h2 className="text-2xl font-bold mt-0 mb-4">Frequently asked questions</h2>
            <div className="space-y-5">
              <Faq q="Is this a diagnosis?" a="No. ReadRight is a screening aid only. It can highlight possible reversal patterns, but only a qualified professional (such as an educational psychologist, paediatrician, or specialist) can diagnose dyslexia." />
              <Faq q="What ages is this for?" a="It is most useful for children who are learning to write letters, often around ages 5 to 10. Younger children may naturally reverse letters, so results should always be interpreted with care." />
              <Faq q="Which letters do you test?" a="By default we use commonly reversed letters: b, d, p, q, n, u, m, w, s, z. You can choose how many letters to include and customise the list before starting." />
              <Faq q="Does the app store my child's name online?" a="No. The child's name is not sent to the prediction service. Only the handwriting image and the target letter are sent for analysis. Screening history is saved only on this device in your browser." />
              <Faq q="What should I do if the result is moderate or high?" a="Use the report as a starting point for a conversation with a qualified professional. You can also share the PDF report with them. Try not to worry the child — the goal is support, not labels." />
              <Faq q="Can I use a mouse?" a="Yes, but a writing pad or stylus usually gives more natural handwriting. If you use a mouse, keep the session relaxed and expect the writing to look a bit different." />
            </div>
          </section>

          <div className="card p-6 md:p-8" style={{ background: 'var(--accent-soft)', borderColor: '#f0dfa8' }}>
            <h2 className="text-xl font-bold mt-0 mb-2">Important note</h2>
            <p className="m-0" style={{ color: '#5f4700' }}>
              This is a screening aid, not a medical diagnosis. Only a qualified professional (educational psychologist, paediatrician or specialist) can diagnose dyslexia. Please consult one if you have concerns.
            </p>
          </div>

          <div className="flex gap-3 flex-wrap">
            <Link to="/details?mode=whiteboard" className="btn btn-primary">Start a screening</Link>
            <Link to="/" className="btn btn-secondary">Back to home</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="rounded-xl border p-4" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
      <summary className="font-semibold cursor-pointer" style={{ color: 'var(--text)' }}>{q}</summary>
      <p className="mt-3 mb-0" style={{ color: 'var(--muted)' }}>{a}</p>
    </details>
  )
}
