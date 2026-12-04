import { LayoutGrid, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { type Deck } from '../../lib/store'
import { useRound } from '../../lib/session'
import { cx } from '../../lib/cx'
import { StudyFrame } from '../Shell'
import { Button, EmptyState } from '../ui'
import { Summary } from './Summary'

interface Tile {
  key: string
  cardId: string
  text: string
  kind: 'term' | 'def'
}

export function Match({ deck }: { deck: Deck }) {
  const navigate = useNavigate()
  const finish = useRound(deck.id, 'match')
  const back = () => navigate(`/deck/${deck.id}`)

  const [tiles] = useState<Tile[]>(() => {
    const pairs = [...deck.cards].sort((a, b) => a.progress.mastery - b.progress.mastery).slice(0, 6)
    const list: Tile[] = pairs.flatMap((card) => [
      { key: `${card.id}-t`, cardId: card.id, text: card.term, kind: 'term' },
      { key: `${card.id}-d`, cardId: card.id, text: card.definition, kind: 'def' },
    ])
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  })

  const [selected, setSelected] = useState<string | null>(null)
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [mistakes, setMistakes] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [done, setDone] = useState(false)
  const wrongByCard = useRef<Set<string>>(new Set())

  const pairs = tiles.length / 2

  useEffect(() => {
    if (done) return
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [done])

  function pick(tile: Tile) {
    if (done || matched.has(tile.cardId) || selected === tile.key) return
    if (!selected) {
      setSelected(tile.key)
      return
    }
    const first = tiles.find((item) => item.key === selected)
    if (!first) {
      setSelected(tile.key)
      return
    }
    if (first.cardId === tile.cardId && first.kind !== tile.kind) {
      const next = new Set(matched).add(tile.cardId)
      setMatched(next)
      setSelected(null)
      if (next.size === pairs) {
        setDone(true)
        finish(
          tiles
            .filter((item) => item.kind === 'term')
            .map((item) => ({ cardId: item.cardId, correct: !wrongByCard.current.has(item.cardId) })),
        )
      }
      return
    }
    wrongByCard.current.add(first.cardId)
    setMistakes((value) => value + 1)
    setSelected(null)
  }

  if (tiles.length < 2) {
    return (
      <StudyFrame title={deck.title} subtitle="Match" onExit={back}>
        <div className="rounded-card bg-surface shadow-card">
          <EmptyState icon={<LayoutGrid />} title="Match needs cards" description="Add cards to this deck first." action={<Button onClick={back}>Back to deck</Button>} />
        </div>
      </StudyFrame>
    )
  }

  if (done) {
    return (
      <StudyFrame title={deck.title} subtitle="Board cleared" onExit={back}>
        <Summary
          title="Board cleared"
          score={pairs - wrongByCard.current.size}
          total={pairs}
          durationMs={elapsed * 1000}
          retryLabel="Shuffle again"
          onRetry={() => navigate(0)}
          onBack={back}
        />
      </StudyFrame>
    )
  }

  return (
    <StudyFrame
      title={deck.title}
      subtitle="Match each term with its definition"
      progress={matched.size / pairs}
      onExit={back}
      right={
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted tabular-nums">
          <Timer className="size-3.5" />
          {elapsed}s
        </span>
      }
    >
      <div className="mx-auto w-full max-w-[720px]">
        <div className="mb-4 flex items-center justify-between text-[12.5px] text-muted">
          <span>{matched.size} of {pairs} pairs</span>
          <span>{mistakes} {mistakes === 1 ? 'miss' : 'misses'}</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tiles.map((tile) => {
            const isMatched = matched.has(tile.cardId)
            const isSelected = selected === tile.key
            return (
              <button
                key={tile.key}
                type="button"
                onClick={() => pick(tile)}
                disabled={isMatched}
                className={cx(
                  'flex min-h-[92px] items-center justify-center rounded-tile border p-3 text-center text-[13px] leading-snug transition-all duration-200',
                  isMatched && 'scale-[0.97] border-success/30 bg-success-soft text-success/70',
                  isSelected && 'border-accent bg-accent-soft text-accent shadow-card',
                  !isMatched && !isSelected && 'border-line bg-surface shadow-card hover:border-line-strong',
                  tile.kind === 'def' && !isSelected && !isMatched && 'text-muted',
                )}
              >
                {tile.text}
              </button>
            )
          })}
        </div>

        <p className="mt-5 text-center text-[12px] text-faint">Pick a term, then its meaning. A wrong pair costs that card its point.</p>
      </div>
    </StudyFrame>
  )
}
