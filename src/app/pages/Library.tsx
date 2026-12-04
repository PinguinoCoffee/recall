import { LibraryBig, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { createDeck, deckStats, useLibrary } from '../../lib/store'
import { Badge, Button, EmptyState, Input, Modal, Progress, Textarea } from '../ui'

export function Library() {
  const library = useLibrary()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const decks = library.decks
  const due = decks.reduce((sum, deck) => sum + deckStats(deck).due, 0)
  const cards = decks.reduce((sum, deck) => sum + deck.cards.length, 0)

  function submit() {
    if (!title.trim()) return
    createDeck({ title, description })
    setTitle('')
    setDescription('')
    setOpen(false)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight">Your library</h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {decks.length} {decks.length === 1 ? 'deck' : 'decks'} · {cards} cards
            {due > 0 ? ` · ${due} due today` : ''}
          </p>
        </div>
        <Button variant="primary" onClick={() => setOpen(true)}>
          <Plus />
          New deck
        </Button>
      </div>

      {decks.length === 0 ? (
        <div className="mt-6 rounded-card bg-surface shadow-card">
          <EmptyState
            icon={<LibraryBig />}
            title="No decks yet"
            description="Make a deck for anything you want to hold on to: vocabulary, formulas, names, the bones of a speech."
            action={
              <Button variant="primary" onClick={() => setOpen(true)}>
                <Plus />
                Create your first deck
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const stats = deckStats(deck)
            return (
              <Link
                key={deck.id}
                to={`/deck/${deck.id}`}
                className="group flex flex-col rounded-card bg-surface p-5 shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="grid size-10 place-items-center rounded-tile text-[15px] font-semibold"
                    style={{ background: `hsl(${deck.hue} 70% 95%)`, color: `hsl(${deck.hue} 55% 36%)` }}
                    aria-hidden
                  >
                    {deck.title.trim()[0]?.toUpperCase() ?? '?'}
                  </span>
                  {stats.due > 0 ? <Badge tone="accent">{stats.due} due</Badge> : <Badge tone="success" dot>Up to date</Badge>}
                </div>
                <h2 className="mt-4 line-clamp-1 text-[15.5px] font-semibold tracking-tight">{deck.title}</h2>
                <p className="mt-1 line-clamp-2 min-h-[34px] text-[13px] leading-relaxed text-muted">{deck.description || 'No description'}</p>
                <div className="mt-4 flex items-center justify-between text-[12px] text-muted">
                  <span>{stats.cards} cards</span>
                  <span className="tabular-nums">{stats.mastery}% mastered</span>
                </div>
                <Progress value={stats.mastery} className="mt-2" />
              </Link>
            )
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New deck"
        description="Name it first — cards come next."
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={submit} disabled={!title.trim()}>
              Create deck
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Title</span>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="World capitals" onKeyDown={(event) => event.key === 'Enter' && submit()} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Description (optional)</span>
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What this deck is for" />
          </label>
        </div>
      </Modal>
    </div>
  )
}
