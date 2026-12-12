import type { RiskBand } from '../types'

const bandInfo: Record<RiskBand, { label: string; color: string; bg: string; message: string }> = {
  low: {
    label: 'Low likelihood',
    color: '#3f8a6d',
    bg: '#EAF5F0',
    message: 'We noticed few or no reversal patterns. This is a good sign, but keep supporting regular reading and writing practice.',
  },
  moderate: {
    label: 'Moderate likelihood',
    color: '#b07a12',
    bg: '#FFF6DE',
    message: 'We noticed some letter reversals. It may be helpful to keep an eye on this and consider a follow-up check with a specialist if you are concerned.',
  },
  high: {
    label: 'Higher likelihood',
    color: '#b86a1a',
    bg: '#FFF1E3',
    message: 'We noticed frequent reversal patterns. We recommend consulting a qualified specialist (such as an educational psychologist or paediatrician) for a proper assessment.',
  },
}

export default function ScoreGauge({ value, band }: { value: number; band: RiskBand }) {
  const pct = Math.round(value * 100)
  const info = bandInfo[band]
  const radius = 70
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-[180px] h-[180px]">
        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="90" cy="90" r={radius} fill="none" stroke="#E8ECEA" strokeWidth="14" />
          <circle cx="90" cy="90" r={radius} fill="none" stroke={info.color} strokeWidth="14" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-4xl font-bold" style={{ color: info.color }}>{pct}%</div>
          <div className="text-sm font-medium" style={{ color: 'var(--muted)' }}>overall score</div>
        </div>
      </div>
      <div className="mt-4 inline-flex items-center px-4 py-2 rounded-full font-bold" style={{ background: info.bg, color: info.color, border: `1px solid ${info.color}33` }}>
        {info.label}
      </div>
      <p className="mt-4 mb-0 max-w-md text-[0.98rem]" style={{ color: 'var(--muted)' }}>{info.message}</p>
      <p className="mt-3 mb-0 text-sm max-w-md" style={{ color: 'var(--muted)' }}>
        This score reflects how many letters showed possible reversal patterns. It is <strong>not</strong> a diagnosis.
      </p>
    </div>
  )
}

export function bandLabel(band: RiskBand) {
  return bandInfo[band].label
}
export function bandColor(band: RiskBand) {
  return bandInfo[band].color
}
