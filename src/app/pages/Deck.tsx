import { Brain, ChevronLeft, GraduationCap, Layers, LayoutGrid, Pencil, Plus, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import {
  addCards,
  deckStats,
  deleteCard,
  deleteDeck,
  updateCard,
  updateDeckInfo,
  useLibrary,
  type Card,
} from '../../lib/store'
import { Badge, Button, EmptyState, Input, Modal, Progress, Stat, Textarea } from '../ui'

const MODES = [
  { id: 'flashcards', label: 'Flashcards', icon: <Layers />, blurb: 'Flip, then judge yourself' },
  { id: 'learn', label: 'Learn', icon: <GraduationCap />, blurb: 'Multiple choice, adaptive' },
  { id: 'match', label: 'Match', icon: <LayoutGrid />, blurb: 'Connect pairs against the clock' },
  { id: 'quiz', label: 'Quiz', icon: <Brain />, blurb: 'Scored test, then a review', isNew: true },
] as const

function parsePairs(value: string) {
  return value
    .split('\n')
    .map((line) => {
      const parts = line.split(/\s*(?:=|—|–|\||\t)\s*/)
      const term = (parts[0] ?? '').trim()
      const definition = parts.slice(1).join(' ').trim()
      return { term, definition }
    })
    .filter((pair) => pair.term && pair.definition)
}

export function DeckPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const library = useLibrary()
  const deck = library.decks.find((item) => item.id === id)

  const [editOpen, setEditOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [bulk, setBulk] = useState('')
  const [editing, setEditing] = useState<Card | null>(null)
  const [cardTerm, setCardTerm] = useState('')
  const [cardDefinition, setCardDefinition] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (!deck) {
    return (
      <div className="rounded-card bg-surface shadow-card">
        <EmptyState
          title="That deck is gone"
          description="It may have been deleted from this browser."
          action={
            <Link to="/">
              <Button variant="primary">Back to the library</Button>
            </Link>
          }
        />
      </div>
    )
  }

  const stats = deckStats(deck)
  const hasCards = deck.cards.length > 0

  function openEdit() {
    if (!deck) return
    setTitle(deck.title)
    setDescription(deck.description)
    setEditOpen(true)
  }

  function saveDeck() {
    if (!deck || !title.trim()) return
    updateDeckInfo(deck.id, { title, description })
    setEditOpen(false)
  }

  function openCard(card: Card) {
    setEditing(card)
    setCardTerm(card.term)
    setCardDefinition(card.definition)
  }

  function saveCard() {
    if (!deck || !editing || !cardTerm.trim() || !cardDefinition.trim()) return
    updateCard(deck.id, editing.id, { term: cardTerm, definition: cardDefinition })
    setEditing(null)
  }

  function addBulk() {
    if (!deck) return
    const added = addCards(deck.id, parsePairs(bulk))
    if (added) {
      setBulk('')
      setAddOpen(false)
    }
  }

  return (
    <div>
      <Link to="/" className="inline-flex items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-fg">
        <ChevronLeft className="size-4" />
        Library
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-tile text-[17px] font-semibold"
            style={{ background: `hsl(${deck.hue} 70% 95%)`, color: `hsl(${deck.hue} 55% 36%)` }}
            aria-hidden
          >
            {deck.title.trim()[0]?.toUpperCase() ?? '?'}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[24px] font-semibold tracking-tight">{deck.title}</h1>
            <p className="mt-0.5 text-[13.5px] text-muted">{deck.description || 'No description yet'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={openEdit}>
            <Pencil />
            Edit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDeleteOpen(true)} aria-label="Delete deck">
            <X />
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Cards" value={stats.cards} />
        <Stat label="Due" value={stats.due} />
        <Stat label="Mastered" value={`${stats.mastered}/${stats.cards}`} />
        <Stat label="Accuracy" value={stats.accuracy === null ? '—' : `${stats.accuracy}%`} />
      </div>

      <div className="mt-4 rounded-card bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between text-[12.5px] text-muted">
          <span>{stats.mastery}% average mastery</span>
          <span>
            {stats.sessions} {stats.sessions === 1 ? 'session' : 'sessions'}
          </span>
        </div>
        <Progress value={stats.mastery} className="mt-2" />
      </div>

      <h2 className="mt-8 text-[15px] font-semibold">Study</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {MODES.map((mode) => (
          <Link
            key={mode.id}
            to={hasCards ? `/deck/${deck.id}/study/${mode.id}` : '#'}
            aria-disabled={!hasCards}
            onClick={(event) => !hasCards && event.preventDefault()}
            className={`group flex items-start gap-3 rounded-card bg-surface p-4 shadow-card transition-[transform,box-shadow] duration-200 ${
              hasCards ? 'hover:-translate-y-0.5 hover:shadow-pop' : 'cursor-not-allowed opacity-55'
            }`}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-tile bg-accent-soft text-accent [&_svg]:size-4">{mode.icon}</span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                {mode.label}
                {'isNew' in mode && mode.isNew && <Badge tone="accent">New</Badge>}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{mode.blurb}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          Cards <span className="font-normal text-faint">{deck.cards.length}</span>
        </h2>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus />
          Add cards
        </Button>
      </div>

      {deck.cards.length === 0 ? (
        <div className="mt-3 rounded-card bg-surface shadow-card">
          <EmptyState icon={<Sparkles />} title="This deck is empty" description="Add a few pairs and the study modes unlock." action={<Button variant="primary" onClick={() => setAddOpen(true)}>Add cards</Button>} />
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card">
          {deck.cards.map((card) => (
            <li key={card.id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium">{card.term}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{card.definition}</p>
              </div>
              <Badge
                tone={card.progress.mastery >= 80 ? 'success' : card.progress.mastery > 0 ? 'warning' : 'neutral'}
                className="mt-0.5 shrink-0"
              >
                {card.progress.mastery}%
              </Badge>
              <Button size="icon-sm" variant="ghost" onClick={() => openCard(card)} aria-label={`Edit ${card.term}`}>
                <Pencil />
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => deleteCard(deck.id, card.id)} aria-label={`Delete ${card.term}`}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit deck"
        footer={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={saveDeck} disabled={!title.trim()}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Title</span>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Description</span>
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
        </div>
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add cards"
        description="One card per line, term first: “term = definition”."
        width={560}
        footer={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={addBulk} disabled={!parsePairs(bulk).length}>
              Add {parsePairs(bulk).length || ''}
            </Button>
          </>
        }
      >
        <Textarea
          autoFocus
          value={bulk}
          onChange={(event) => setBulk(event.target.value)}
          placeholder={'la casa = the house\nel perro = the dog'}
          className="min-h-[160px] font-mono text-[12.5px]"
        />
        <p className="mt-2 text-[12px] text-faint">You can also use a tab, a dash or a pipe between the two sides.</p>
      </Modal>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit card"
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" onClick={saveCard} disabled={!cardTerm.trim() || !cardDefinition.trim()}>
              Save card
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Term</span>
            <Input value={cardTerm} onChange={(event) => setCardTerm(event.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">Definition</span>
            <Textarea value={cardDefinition} onChange={(event) => setCardDefinition(event.target.value)} />
          </label>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this deck?"
        description="Its cards, progress and session history go with it. This cannot be undone."
        footer={
          <>
            <Button onClick={() => setDeleteOpen(false)}>Keep it</Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteDeck(deck.id)
                navigate('/')
              }}
            >
              Delete deck
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          “{deck.title}” has {deck.cards.length} cards.
        </p>
      </Modal>
    </div>
  )
}
