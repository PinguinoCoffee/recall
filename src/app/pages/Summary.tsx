import { Check, RotateCcw, Trophy, X } from 'lucide-react'

import { formatDuration } from '../../lib/store'
import { Button, Stat } from '../ui'

export interface ReviewRow {
  prompt: string
  given: string
  answer: string
  correct: boolean
}

export function Summary({
  title,
  score,
  total,
  durationMs,
  onRetry,
  onBack,
  review,
  retryLabel = 'Go again',
}: {
  title: string
  score: number
  total: number
  durationMs: number
  onRetry: () => void
  onBack: () => void
  review?: ReviewRow[]
  retryLabel?: string
}) {
  const accuracy = total ? Math.round((score / total) * 100) : 0
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
          <Trophy className="size-7" />
        </div>
        <h1 className="mt-4 text-[24px] font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-[14px] text-muted">
          {score} of {total} correct — {accuracy}%
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2">
        <Stat label="Score" value={`${score}/${total}`} />
        <Stat label="Accuracy" value={`${accuracy}%`} />
        <Stat label="Time" value={formatDuration(durationMs)} />
      </div>

      {review && review.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-card bg-surface shadow-card">
          <p className="border-b border-line px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-faint">Review</p>
          <ul className="divide-y divide-line">
            {review.map((row, index) => (
              <li key={`${index}-${row.prompt}`} className="flex items-start gap-3 px-4 py-3">
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${row.correct ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'}`}>
                  {row.correct ? <Check className="size-3" /> : <X className="size-3" />}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium">{row.prompt}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {row.correct ? row.answer : <>{row.given ? `You said “${row.given}” · ` : ''}Answer: {row.answer}</>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button variant="primary" onClick={onRetry}>
          <RotateCcw />
          {retryLabel}
        </Button>
        <Button variant="secondary" onClick={onBack}>
          Back to deck
        </Button>
      </div>
    </div>
  )
}
