import { useEffect } from 'react'
import { Link } from 'react-router-dom'

interface LegalPageProps {
  kind: 'terms' | 'privacy'
}

const CONTENT = {
  terms: {
    title: 'Terms of Use',
    intro:
      'These placeholder terms describe how the ReadRight demonstration is meant to be used. They must be reviewed by your legal team before any real clinical deployment.',
    sections: [
      {
        heading: 'Screening aid, not a diagnosis',
        body:
          'ReadRight highlights handwriting patterns that may be associated with dyslexia. It does not diagnose dyslexia or any other condition, and it must not replace assessment by a qualified clinician.',
      },
      {
        heading: 'Appropriate use',
        body:
          'Use the tool only with consent from the child’s parent or guardian. Keep interpretations within your professional scope and follow your organisation’s safeguarding and record-keeping policies.',
      },
      {
        heading: 'Accounts',
        body:
          'You are responsible for keeping your sign-in details private and for activity performed under your account. In this demo, accounts are stored in the browser only.',
      },
      {
        heading: 'Availability',
        body:
          'This demo is provided as-is, without warranties. Features, storage and model outputs may change while the project is under development.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    intro:
      'This placeholder policy explains what the ReadRight demonstration stores. Replace it with a reviewed policy before collecting real patient data.',
    sections: [
      {
        heading: 'What we store',
        body:
          'Your name, email, clinic and profession are used to create your account. Screening records contain the child’s first name, age, grade, handedness, language, letter results and confidence scores.',
      },
      {
        heading: 'Where it is stored',
        body:
          'In demo mode, account details are stored in this browser using localStorage, with salted SHA-256 password hashes. Screening history is also kept in this browser, with a local backup when you are signed in.',
      },
      {
        heading: 'What is sent for analysis',
        body:
          'Only the handwriting image and the target letter are sent to the prediction service. The child’s name and other details are never sent to the prediction API.',
      },
      {
        heading: 'Your choices',
        body:
          'You can delete local screening data from Settings. Automatic sign-out after 20 minutes of inactivity helps protect records on shared devices. Clearing browser storage removes demo accounts and local history.',
      },
      {
        heading: 'Before production use',
        body:
          'A real deployment needs a server-side account system, encrypted transport, secure session cookies, role-based access, retention limits, and a signed data-processing agreement with the clinic.',
      },
    ],
  },
} as const

export default function LegalPage({ kind }: LegalPageProps) {
  const content = CONTENT[kind]

  useEffect(() => {
    document.title = `${content.title} · ReadRight`
  }, [content.title])

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      <header className="border-b" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
        <div className="container-page py-4 flex items-center justify-between gap-4 flex-wrap">
          <Link to="/login" className="flex items-center gap-3 no-underline" aria-label="ReadRight sign in">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}
              aria-hidden="true"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path d="M6 7.5C6 6.11929 7.11929 5 8.5 5H18V17.5C18 18.3284 17.3284 19 16.5 19H8.5C7.11929 19 6 17.8807 6 16.5V7.5Z" stroke="currentColor" strokeWidth="1.8" />
                <path d="M9 9H15M9 12.5H13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <span className="font-bold text-lg">ReadRight</span>
          </Link>
          <Link to="/login" className="btn btn-ghost !min-h-[44px]">
            Back to sign in
          </Link>
        </div>
      </header>

      <main className="container-page py-10 md:py-14">
        <article className="max-w-3xl mx-auto card p-6 md:p-10">
          <h1 className="section-title mt-0 mb-4">{content.title}</h1>
          <p className="mt-0 mb-8 text-lg" style={{ color: 'var(--muted)' }}>
            {content.intro}
          </p>

          <div className="space-y-7">
            {content.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-xl font-bold mt-0 mb-2">{section.heading}</h2>
                <p className="m-0" style={{ color: 'var(--muted)' }}>
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div
            className="mt-9 p-4 rounded-xl text-sm"
            style={{ background: 'var(--bg-soft)', border: '1px solid var(--border)', color: 'var(--muted)' }}
          >
            This tool is a screening aid, not a diagnostic device. Last updated: {new Date().getFullYear()}.
          </div>
        </article>
      </main>
    </div>
  )
}
