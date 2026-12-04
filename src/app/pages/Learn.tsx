import { ArrowRight, Check, GraduationCap, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { buildQuiz, type Deck, type QuizQuestion } from '../../lib/store'
import { useRound } from '../../lib/session'
import { cx } from '../../lib/cx'
import { StudyFrame } from '../Shell'
import { Button, EmptyState } from '../ui'
import { Summary } from './Summary'

export function Learn({ deck }: { deck: Deck }) {
  const navigate = useNavigate()
  const finish = useRound(deck.id, 'learn')

  const [questions] = useState<QuizQuestion[]>(() => buildQuiz(deck, 10, 'choice').filter((question) => question.options !== null))
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [results, setResults] = useState<{ cardId: string; correct: boolean }[]>([])
  const [done, setDone] = useState(false)

  const back = () => navigate(`/deck/${deck.id}`)
  const question = questions[index]
  const right = results.filter((result) => result.correct).length

  function choose(option: string) {
    if (!question || picked !== null) return
    setPicked(option)
    setResults((current) => [...current, { cardId: question.cardId, correct: option === question.answer }])
  }

  function next() {
    if (!question) return
    const all = results
    if (index + 1 >= questions.length) {
      finish(all)
      setDone(true)
      return
    }
    setIndex(index + 1)
    setPicked(null)
  }

  if (questions.length === 0) {
    return (
      <StudyFrame title={deck.title} subtitle="Learn" onExit={back}>
        <div className="rounded-card bg-surface shadow-card">
          <EmptyState
            icon={<GraduationCap />}
            title="Learn needs four cards"
            description="Multiple choice needs at least four cards to build believable options. Add a few more, or use the Quiz with typed answers."
            action={<Button onClick={back}>Back to deck</Button>}
          />
        </div>
      </StudyFrame>
    )
  }

  if (done) {
    return (
      <StudyFrame title={deck.title} subtitle="Round complete" onExit={back}>
        <Summary
          title="Learn round done"
          score={right}
          total={questions.length}
          durationMs={0}
          retryLabel="Another round"
          onRetry={() => navigate(0)}
          onBack={back}
        />
      </StudyFrame>
    )
  }

  return (
    <StudyFrame title={deck.title} subtitle={`Question ${index + 1} of ${questions.length}`} progress={index / questions.length} onExit={back} right={<span className="text-[12px] font-medium text-muted tabular-nums">{right}✓</span>}>
      <div className="mx-auto w-full max-w-[620px]">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">What does this mean?</p>
        <h1 className="mt-3 text-center text-[30px] font-semibold tracking-tight">{question.prompt}</h1>

        <div className="mt-7 grid gap-2">
          {question.options?.map((option) => {
            const isCorrect = option === question.answer
            const isPicked = option === picked
            const revealed = picked !== null
            return (
              <button
                key={option}
                type="button"
                onClick={() => choose(option)}
                disabled={revealed}
                className={cx(
                  'flex items-center justify-between gap-3 rounded-control border px-4 py-3 text-left text-[14px] transition-colors',
                  !revealed && 'border-line-strong bg-surface hover:border-accent hover:bg-accent-soft/40',
                  revealed && isCorrect && 'border-success bg-success-soft text-success',
                  revealed && isPicked && !isCorrect && 'border-danger bg-danger-soft text-danger',
                  revealed && !isCorrect && !isPicked && 'border-line bg-surface text-muted opacity-60',
                )}
              >
                {option}
                {revealed && isCorrect && <Check className="size-4 shrink-0" />}
                {revealed && isPicked && !isCorrect && <X className="size-4 shrink-0" />}
              </button>
            )
          })}
        </div>

        {picked !== null && (
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-[13px] text-muted">{picked === question.answer ? 'Correct.' : `Not quite — it is “${question.answer}”.`}</p>
            <Button variant="primary" onClick={next}>
              {index + 1 >= questions.length ? 'See results' : 'Next'}
              <ArrowRight />
            </Button>
          </div>
        )}
      </div>
    </StudyFrame>
  )
}
