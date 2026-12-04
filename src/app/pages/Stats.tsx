import { Flame, Target, Trophy } from 'lucide-react'

import { activity, deckStats, MODE_LABEL, RELATIVE, streaks, useLibrary } from '../../lib/store'
import { Card, EmptyState, Progress, Stat } from '../ui'

const level = (count: number) => (count === 0 ? 0 : count < 10 ? 1 : count < 25 ? 2 : count < 50 ? 3 : 4)

export function Stats() {
  const library = useLibrary()
  const { current, longest } = streaks(library)
  const days = activity(library)
  const sessions = library.decks
    .flatMap((deck) => deck.sessions.map((session) => ({ ...session, deckTitle: deck.title, hue: deck.hue })))
    .sort((a, b) => b.createdAt - a.createdAt)

  const cards = library.decks.reduce((sum, deck) => sum + deck.cards.length, 0)
  const mastered = library.decks.reduce((sum, deck) => sum + deckStats(deck).mastered, 0)
  const correct = library.decks.reduce((sum, deck) => sum + deck.cards.reduce((total, card) => total + card.progress.correct, 0), 0)
  const attempts = library.decks.reduce(
    (sum, deck) => sum + deck.cards.reduce((total, card) => total + card.progress.correct + card.progress.incorrect, 0),
    0,
  )
  const minutes = Math.round(sessions.reduce((sum, session) => sum + session.durationMs, 0) / 60_000)

  return (
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight">Progress</h1>
      <p className="mt-1 text-[13.5px] text-muted">What you have practised, and what is sticking.</p>

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Current streak" value={`${current} ${current === 1 ? 'day' : 'days'}`} />
        <Stat label="Longest streak" value={`${longest} ${longest === 1 ? 'day' : 'days'}`} />
        <Stat label="Sessions" value={sessions.length} hint={minutes ? `${minutes} min` : undefined} />
        <Stat label="Accuracy" value={attempts ? `${Math.round((correct / attempts) * 100)}%` : '—'} hint={`${correct} of ${attempts} answers`} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-2">
        <Stat label="Cards mastered" value={`${mastered}/${cards}`} />
        <Stat label="Decks" value={library.decks.length} />
      </div>

      <Card className="mt-4 p-4">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold">Last eight weeks</p>
          <p className="text-[12px] text-faint">box = cards studied</p>
        </div>
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {days.map((day) => (
            <div
              key={day.date}
              title={`${day.label}: ${day.count} cards${day.accuracy === null ? '' : `, ${day.accuracy}% correct`}`}
              data-level={level(day.count)}
              className="heat-cell aspect-square rounded-[5px] bg-raised"
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-faint">
          <span>{days[0]?.label}</span>
          <span>Today</span>
        </div>
      </Card>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <p className="border-b border-line px-4 py-3 text-[13px] font-semibold">Recent sessions</p>
          {sessions.length === 0 ? (
            <EmptyState icon={<Trophy />} title="No sessions yet" description="Study a deck and your rounds will show up here." />
          ) : (
            <ul className="divide-y divide-line">
              {sessions.slice(0, 8).map((session) => (
                <li key={session.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-tile text-[12px] font-semibold"
                    style={{ background: `hsl(${session.hue} 70% 95%)`, color: `hsl(${session.hue} 55% 36%)` }}
                    aria-hidden
                  >
                    {session.deckTitle.trim()[0]?.toUpperCase() ?? '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{session.deckTitle}</p>
                    <p className="text-[11.5px] text-muted">
                      {MODE_LABEL[session.mode]} · {session.score}/{session.total} correct
                    </p>
                  </div>
                  <span className="shrink-0 text-[11.5px] text-faint">{RELATIVE(session.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <p className="border-b border-line px-4 py-3 text-[13px] font-semibold">Mastery by deck</p>
          {library.decks.length === 0 ? (
            <EmptyState icon={<Target />} title="No decks yet" description="Create a deck to start tracking mastery." />
          ) : (
            <ul className="divide-y divide-line">
              {[...library.decks]
                .sort((a, b) => deckStats(b).mastery - deckStats(a).mastery)
                .map((deck) => {
                  const stats = deckStats(deck)
                  return (
                    <li key={deck.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-[13px] font-medium">{deck.title}</p>
                        <span className="shrink-0 text-[12px] text-muted tabular-nums">{stats.mastery}%</span>
                      </div>
                      <Progress value={stats.mastery} className="mt-2" />
                      <p className="mt-1 text-[11.5px] text-faint">
                        {stats.mastered} of {stats.cards} mastered · {stats.due} due
                      </p>
                    </li>
                  )
                })}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-6 flex items-center gap-1.5 text-[12px] text-faint">
        <Flame className="size-3.5" />A streak counts any day you finish at least one session.
      </p>
    </div>
  )
}
