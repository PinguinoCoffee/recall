import { ArrowRight, Brain, Check, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { buildQuiz, gradeTyped, type Deck, type QuizQuestion, type QuizStyle } from '../../lib/store'
import { useRound } from '../../lib/session'
import { cx } from '../../lib/cx'
import { StudyFrame } from '../Shell'
import { Button, Card, Input, Segmented } from '../ui'
import { Summary, type ReviewRow } from './Summary'

type Length = '5' | '10' | '20' | 'all'

const LENGTHS: { id: Length; label: string }[] = [
  { id: '5', label: '5' },
  { id: '10', label: '10' },
  { id: '20', label: '20' },
  { id: 'all', label: 'All' },
]

const STYLES: { id: QuizStyle; label: string }[] = [
  { id: 'mixed', label: 'Mixed' },
  { id: 'choice', label: 'Multiple choice' },
  { id: 'typed', label: 'Type it' },
]

export function Quiz({ deck }: { deck: Deck }) {
  const navigate = useNavigate()
  const finish = useRound(deck.id, 'quiz')
  const back = () => navigate(`/deck/${deck.id}`)

  const [phase, setPhase] = useState<'setup' | 'run' | 'done'>('setup')
  const [length, setLength] = useState<Length>('10')
  const [style, setStyle] = useState<QuizStyle>('mixed')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [given, setGiven] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [results, setResults] = useState<{ cardId: string; correct: boolean }[]>([])
  const [review, setReview] = useState<ReviewRow[]>([])
  const [startedAt, setStartedAt] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)

  const question = questions[index]
  const score = results.filter((result) => result.correct).length

  function start() {
    const size = length === 'all' ? deck.cards.length : Math.min(Number(length), deck.cards.length)
    const built = buildQuiz(deck, size, style)
    setQuestions(built)
    setIndex(0)
    setTyped('')
    setGiven('')
    setRevealed(false)
    setResults([])
    setReview([])
    setStartedAt(Date.now())
    setPhase('run')
  }

  function submit(value: string) {
    if (!question || revealed || !value.trim()) return
    const correct = question.options ? value === question.answer : gradeTyped(value, question.answer)
    setGiven(value)
    setRevealed(true)
    setResults((current) => [...current, { cardId: question.cardId, correct }])
    setReview((current) => [...current, { prompt: question.prompt, given: value, answer: question.answer, correct }])
  }

  function next() {
    if (index + 1 >= questions.length) {
      setElapsedMs(Date.now() - startedAt)
      finish(results)
      setPhase('done')
      return
    }
    setIndex(index + 1)
    setTyped('')
    setGiven('')
    setRevealed(false)
  }

  if (phase === 'setup') {
    return (
      <StudyFrame title={deck.title} subtitle="Quiz yourself" onExit={back}>
        <div className="mx-auto w-full max-w-[520px]">
          <Card className="p-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-tile bg-accent-soft text-accent">
                <Brain className="size-4" />
              </span>
              <div>
                <h1 className="text-[17px] font-semibold tracking-tight">Quiz yourself</h1>
                <p className="text-[12.5px] text-muted">{deck.cards.length} cards in this deck. Weak cards come up first.</p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <p className="mb-2 text-[12.5px] font-medium">How many questions?</p>
                <Segmented options={LENGTHS} value={length} onChange={setLength} />
              </div>
              <div>
                <p className="mb-2 text-[12.5px] font-medium">How do you want to answer?</p>
                <Segmented options={STYLES} value={style} onChange={setStyle} />
                {deck.cards.length < 4 && <p className="mt-2 text-[12px] text-warning">Multiple choice needs four cards; this quiz will use typed answers.</p>}
              </div>
              <div className="rounded-tile border border-line bg-surface-2/60 px-3 py-2.5 text-[12px] leading-relaxed text-muted">
                A quiz is scored: every answer moves the card’s mastery and next review date, just like the other modes. You get a full review at the
                end.
              </div>
              <Button variant="primary" className="h-11 w-full" onClick={start} disabled={deck.cards.length === 0}>
                Start quiz
                <ArrowRight />
              </Button>
            </div>
          </Card>
        </div>
      </StudyFrame>
    )
  }

  if (phase === 'done') {
    return (
      <StudyFrame title={deck.title} subtitle="Quiz complete" onExit={back}>
        <Summary
          title="Quiz complete"
          score={score}
          total={questions.length}
          durationMs={elapsedMs}
          retryLabel="New quiz"
          onRetry={() => navigate(0)}
          onBack={back}
          review={review}
        />
      </StudyFrame>
    )
  }

  if (!question) {
    return (
      <StudyFrame title={deck.title} subtitle="Quiz" onExit={back}>
        <p className="text-center text-[13px] text-muted">Nothing to ask.</p>
      </StudyFrame>
    )
  }

  const correct = question.options ? given === question.answer : gradeTyped(given, question.answer)

  return (
    <StudyFrame
      title={deck.title}
      subtitle={`Question ${index + 1} of ${questions.length}`}
      progress={index / questions.length}
      onExit={back}
      right={<span className="text-[12px] font-medium text-muted tabular-nums">{score}✓</span>}
    >
      <div className="mx-auto w-full max-w-[620px]">
        <p className="text-center text-[12px] font-semibold uppercase tracking-[0.1em] text-faint">
          {question.options ? 'Pick the definition' : 'Type the definition'}
        </p>
        <h1 className="mt-3 text-center text-[30px] font-semibold tracking-tight">{question.prompt}</h1>

        {question.options ? (
          <div className="mt-7 grid gap-2">
            {question.options.map((option) => {
              const isCorrect = option === question.answer
              const isPicked = option === given
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => submit(option)}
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
        ) : (
          <div className="mt-7">
            <div className="flex gap-2">
              <Input
                autoFocus
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && submit(typed)}
                placeholder="Your answer"
                disabled={revealed}
                className={cx('h-11', revealed && (correct ? 'border-success' : 'border-danger'))}
              />
              <Button variant="primary" className="h-11" onClick={() => submit(typed)} disabled={revealed || !typed.trim()}>
                Check
              </Button>
            </div>
            {revealed && (
              <p className={cx('mt-2 text-[13px]', correct ? 'text-success' : 'text-danger')}>
                {correct ? 'Correct.' : `Answer: ${question.answer}`}
              </p>
            )}
          </div>
        )}

        {revealed && (
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-[13px] text-muted">{correct ? 'That one counts.' : 'It will come back sooner.'}</p>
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
