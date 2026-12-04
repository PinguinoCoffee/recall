import { Check, Layers, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

import { isDue, type Deck } from '../../lib/store'
import { useRound } from '../../lib/session'
import { cx } from '../../lib/cx'
import { StudyFrame } from '../Shell'
import { Button, EmptyState } from '../ui'
import { Summary } from './Summary'

export function Flashcards({ deck }: { deck: Deck }) {
  const navigate = useNavigate()
  const finish = useRound(deck.id, 'flashcards')

  const [queue] = useState(() => {
    const due = deck.cards.filter((card) => isDue(card)).sort((a, b) => a.progress.mastery - b.progress.mastery)
    const rest = deck.cards.filter((card) => !isDue(card)).sort((a, b) => a.progress.mastery - b.progress.mastery)
    return [...due, ...rest].slice(0, 30)
  })

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [results, setResults] = useState<{ cardId: string; correct: boolean }[]>([])
  const [done, setDone] = useState(false)

  const card = queue[index]
  const right = results.filter((result) => result.correct).length

  function answer(correct: boolean) {
    if (!card || done) return
    const next = [...results, { cardId: card.id, correct }]
    setResults(next)
    if (index + 1 >= queue.length) {
      finish(next)
      setDone(true)
      return
    }
    setIndex(index + 1)
    setFlipped(false)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.key === 'Enter') {
        event.preventDefault()
        setFlipped((value) => !value)
      }
      if (event.key === '1') answer(false)
      if (event.key === '2') answer(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const back = () => navigate(`/deck/${deck.id}`)

  return (
    <StudyFrame
      title={deck.title}
      subtitle={done ? 'Round complete' : `${index + 1} of ${queue.length}`}
      progress={queue.length ? index / queue.length : 0}
      onExit={back}
      right={
        <span className="text-[12px] font-medium text-muted tabular-nums">
          {right}/{queue.length}
        </span>
      }
    >
      {queue.length === 0 ? (
        <div className="rounded-card bg-surface shadow-card">
          <EmptyState icon={<Layers />} title="No cards to study" description="Add cards to this deck first." action={<Button onClick={back}>Back to deck</Button>} />
        </div>
      ) : done ? (
        <Summary
          title="Cards reviewed"
          score={right}
          total={queue.length}
          durationMs={0}
          retryLabel="Review again"
          onRetry={() => navigate(0)}
          onBack={back}
          review={results.filter((result) => !result.correct).map((result) => {
            const reviewed = queue.find((item) => item.id === result.cardId)
            return { prompt: reviewed?.term ?? '', given: 'Marked as not yet', answer: reviewed?.definition ?? '', correct: false }
          })}
        />
      ) : (
        card && (
          <div className="flex flex-1 flex-col">
            <button
              type="button"
              onClick={() => setFlipped((value) => !value)}
              className="relative mx-auto h-[300px] w-full max-w-[560px] cursor-pointer"
              aria-label="Flip the card"
            >
              <div className={cx('card-flip absolute inset-0', flipped && 'is-flipped')}>
                <div className="card-face absolute inset-0 grid place-items-center rounded-card bg-surface p-8 shadow-card">
                  <p className="max-h-full overflow-auto text-center text-[26px] font-semibold tracking-tight">{card.term}</p>
                  <span className="absolute bottom-4 inline-flex items-center gap-1.5 text-[11.5px] text-faint">
                    <Sparkles className="size-3.5" />
                    Click or press space to flip
                  </span>
                </div>
                <div className="card-face card-back absolute inset-0 grid place-items-center rounded-card bg-fg p-8 text-white shadow-card">
                  <p className="max-h-full overflow-auto text-center text-[19px] leading-relaxed">{card.definition}</p>
                </div>
              </div>
            </button>

            <div className="mx-auto mt-6 grid w-full max-w-[560px] grid-cols-2 gap-2">
              <Button variant="secondary" className="h-12" onClick={() => answer(false)}>
                <X />
                Again
                <span className="ml-1 text-[11px] text-faint">1</span>
              </Button>
              <Button variant="primary" className="h-12" onClick={() => answer(true)}>
                <Check />
                Got it
                <span className="ml-1 text-[11px] text-white/70">2</span>
              </Button>
            </div>
            <p className="mt-3 text-center text-[12px] text-faint">Judging yourself honestly is what sets the next review date.</p>
          </div>
        )
      )}
    </StudyFrame>
  )
}
