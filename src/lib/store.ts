// Recall's data layer. Decks live in localStorage, so the app needs no account
// and no server; everything here is pure except the tiny persistence shim.

import { useSyncExternalStore } from 'react'

export type StudyMode = 'flashcards' | 'learn' | 'match' | 'quiz'

export const MODE_LABEL: Record<StudyMode, string> = {
  flashcards: 'Flashcards',
  learn: 'Learn',
  match: 'Match',
  quiz: 'Quiz',
}

export interface CardProgress {
  correct: number
  incorrect: number
  streak: number
  mastery: number
  nextDue: number | null
  lastSeen: number | null
}

export interface Card {
  id: string
  term: string
  definition: string
  createdAt: number
  progress: CardProgress
}

export interface Session {
  id: string
  mode: StudyMode
  score: number
  total: number
  durationMs: number
  createdAt: number
}

export interface Deck {
  id: string
  title: string
  description: string
  hue: number
  createdAt: number
  cards: Card[]
  sessions: Session[]
}

export interface Library {
  decks: Deck[]
}

export const DAY = 86_400_000

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`)

export function hueFor(text: string): number {
  let hue = 0
  for (const char of text) hue = (hue * 31 + char.charCodeAt(0)) % 360
  return hue
}

export const emptyProgress = (): CardProgress => ({ correct: 0, incorrect: 0, streak: 0, mastery: 0, nextDue: null, lastSeen: null })

export function makeCard(term: string, definition: string, at = Date.now()): Card {
  return { id: newId(), term: term.trim(), definition: definition.trim(), createdAt: at, progress: emptyProgress() }
}

/** One correct answer lifts mastery by at least 10 points, a miss halves it.
 *  The interval doubles with each correct streak, capped at 30 days. */
export function nextProgress(progress: CardProgress, correct: boolean, now = Date.now()): CardProgress {
  const streak = correct ? progress.streak + 1 : 0
  const mastery = correct
    ? Math.min(100, progress.mastery + Math.max(10, Math.round((100 - progress.mastery) * 0.35)))
    : Math.max(0, Math.round(progress.mastery * 0.5))
  return {
    correct: progress.correct + (correct ? 1 : 0),
    incorrect: progress.incorrect + (correct ? 0 : 1),
    streak,
    mastery,
    nextDue: now + (correct ? Math.min(30, 2 ** streak) * DAY : 0),
    lastSeen: now,
  }
}

export const isDue = (card: Card, now = Date.now()) => card.progress.nextDue === null || card.progress.nextDue <= now

export interface DeckStats {
  cards: number
  mastered: number
  mastery: number
  due: number
  accuracy: number | null
  sessions: number
}

export function deckStats(deck: Deck, now = Date.now()): DeckStats {
  const cards = deck.cards.length
  const mastery = cards ? Math.round(deck.cards.reduce((sum, card) => sum + card.progress.mastery, 0) / cards) : 0
  const correct = deck.cards.reduce((sum, card) => sum + card.progress.correct, 0)
  const attempts = deck.cards.reduce((sum, card) => sum + card.progress.correct + card.progress.incorrect, 0)
  return {
    cards,
    mastered: deck.cards.filter((card) => card.progress.mastery >= 80).length,
    mastery,
    due: deck.cards.filter((card) => isDue(card, now)).length,
    accuracy: attempts ? Math.round((correct / attempts) * 100) : null,
    sessions: deck.sessions.length,
  }
}

const dayKey = (ts: number) => {
  const date = new Date(ts)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export interface ActivityDay {
  date: string
  label: string
  count: number
  accuracy: number | null
}

export function activity(library: Library, days = 56, now = Date.now()): ActivityDay[] {
  const byDay = new Map<string, { score: number; total: number }>()
  for (const deck of library.decks) {
    for (const session of deck.sessions) {
      const key = dayKey(session.createdAt)
      const entry = byDay.get(key) ?? { score: 0, total: 0 }
      entry.score += session.score
      entry.total += session.total
      byDay.set(key, entry)
    }
  }
  const out: ActivityDay[] = []
  const cursor = new Date(now)
  cursor.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(cursor)
    date.setDate(date.getDate() - i)
    const key = dayKey(date.getTime())
    const entry = byDay.get(key)
    out.push({
      date: key,
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count: entry ? Math.max(1, Math.round(entry.total / 8)) : 0,
      accuracy: entry && entry.total ? Math.round((entry.score / entry.total) * 100) : null,
    })
  }
  return out
}

export function streaks(library: Library, now = Date.now()): { current: number; longest: number } {
  const days = new Set<string>()
  for (const deck of library.decks) for (const session of deck.sessions) days.add(dayKey(session.createdAt))
  if (!days.size) return { current: 0, longest: 0 }
  const cursor = new Date(now)
  cursor.setHours(0, 0, 0, 0)
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1)
  let current = 0
  while (days.has(dayKey(cursor.getTime()))) {
    current++
    cursor.setDate(cursor.getDate() - 1)
  }
  const sorted = [...days].sort()
  let longest = 0
  let run = 0
  let previous: string | null = null
  for (const day of sorted) {
    if (!previous) run = 1
    else {
      const next = new Date(`${previous}T00:00:00`)
      next.setDate(next.getDate() + 1)
      run = dayKey(next.getTime()) === day ? run + 1 : 1
    }
    longest = Math.max(longest, run)
    previous = day
  }
  return { current, longest: Math.max(longest, current) }
}

// ------------------------------------------------------------------- quizzes

export type QuizStyle = 'choice' | 'typed' | 'mixed'

export interface QuizQuestion {
  cardId: string
  prompt: string
  answer: string
  options: string[] | null
}

const shuffle = <T,>(items: T[]): T[] => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Marks a typed answer. Exact match, a contained phrase, or most words right. */
export function gradeTyped(input: string, answer: string): boolean {
  const expected = normalize(answer)
  const given = normalize(input)
  if (!given) return false
  if (given === expected) return true
  if (expected.includes(given) && given.length >= Math.min(4, expected.length)) return true
  const expectedWords = expected.split(' ')
  const givenWords = given.split(' ')
  const hits = givenWords.filter((word) => expectedWords.includes(word)).length
  return givenWords.length >= 3 && hits / givenWords.length >= 0.7
}

/** Weak cards first, with a little jitter so repeat quizzes are not identical. */
export function buildQuiz(deck: Deck, size: number, style: QuizStyle): QuizQuestion[] {
  const pool = deck.cards
    .map((card) => ({ card, rank: card.progress.mastery + Math.random() * 18 }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, Math.min(size, deck.cards.length))
    .map((entry) => entry.card)

  return pool.map((card, index) => {
    const wantsChoice = style === 'choice' || (style === 'mixed' && index % 2 === 0)
    let options: string[] | null = null
    if (wantsChoice && deck.cards.length >= 4) {
      const distractors = shuffle(deck.cards.filter((other) => other.id !== card.id && other.definition !== card.definition).map((other) => other.definition)).slice(
        0,
        3,
      )
      if (distractors.length === 3) options = shuffle([card.definition, ...distractors])
    }
    return { cardId: card.id, prompt: card.term, answer: card.definition, options }
  })
}

// --------------------------------------------------------------- persistence

const KEY = 'recall.library.v1'

function sampleDecks(): Deck[] {
  const at = Date.now()
  const deck = (title: string, description: string, pairs: [string, string][]): Deck => ({
    id: newId(),
    title,
    description,
    hue: hueFor(title),
    createdAt: at,
    cards: pairs.map(([term, definition], index) => makeCard(term, definition, at + index)),
    sessions: [],
  })
  return [
    deck('Spanish basics', 'The hundred words you reach for first.', [
      ['la casa', 'the house'],
      ['el perro', 'the dog'],
      ['el libro', 'the book'],
      ['la ciudad', 'the city'],
      ['el agua', 'the water'],
      ['la comida', 'the food'],
      ['el trabajo', 'the job'],
      ['la noche', 'the night'],
      ['el día', 'the day'],
      ['la semana', 'the week'],
    ]),
    deck('Biology: the cell', 'Organelles and what they do.', [
      ['Nucleus', 'Stores DNA and directs the cell’s activity'],
      ['Mitochondrion', 'Produces energy as ATP'],
      ['Ribosome', 'Builds proteins'],
      ['Cell membrane', 'Controls what enters and leaves the cell'],
      ['Golgi apparatus', 'Packages and ships proteins'],
      ['Lysosome', 'Breaks down waste and worn-out parts'],
      ['Vacuole', 'Stores water and nutrients'],
      ['Cytoplasm', 'The jelly that holds the organelles'],
    ]),
  ]
}

function normalizeLibrary(value: unknown): Library {
  if (!value || typeof value !== 'object') return { decks: sampleDecks() }
  const decks = Array.isArray((value as Library).decks) ? (value as Library).decks : []
  return {
    decks: decks
      .filter((deck): deck is Deck => Boolean(deck) && Array.isArray((deck as Deck).cards))
      .map((deck) => ({
        id: deck.id || newId(),
        title: deck.title || 'Untitled deck',
        description: deck.description ?? '',
        hue: typeof deck.hue === 'number' ? deck.hue : hueFor(deck.title ?? 'deck'),
        createdAt: deck.createdAt ?? Date.now(),
        sessions: Array.isArray(deck.sessions) ? deck.sessions : [],
        cards: deck.cards.map((card) => ({
          id: card.id || newId(),
          term: card.term ?? '',
          definition: card.definition ?? '',
          createdAt: card.createdAt ?? Date.now(),
          progress: { ...emptyProgress(), ...(card.progress ?? {}) },
        })),
      })),
  }
}

function read(): Library {
  if (typeof localStorage === 'undefined') return { decks: sampleDecks() }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { decks: sampleDecks() }
    return normalizeLibrary(JSON.parse(raw))
  } catch {
    return { decks: sampleDecks() }
  }
}

let state: Library = read()
const listeners = new Set<() => void>()

function save() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked */
  }
}

function commit(next: Library) {
  state = next
  save()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLibrary(): Library {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export const getLibrary = () => state
export const findDeck = (id: string | undefined) => state.decks.find((deck) => deck.id === id)

if (typeof localStorage !== 'undefined' && !localStorage.getItem(KEY)) save()

// ----------------------------------------------------------------- mutations

function updateDeck(id: string, change: (deck: Deck) => Deck) {
  commit({ decks: state.decks.map((deck) => (deck.id === id ? change(deck) : deck)) })
}

export function createDeck(input: { title: string; description?: string; cards?: { term: string; definition: string }[] }): string {
  const title = input.title.trim().slice(0, 80) || 'Untitled deck'
  const at = Date.now()
  const deck: Deck = {
    id: newId(),
    title,
    description: (input.description ?? '').trim().slice(0, 200),
    hue: hueFor(title),
    createdAt: at,
    cards: (input.cards ?? [])
      .map((card, index) => ({ term: card.term.trim(), definition: card.definition.trim(), index }))
      .filter((card) => card.term && card.definition)
      .map((card) => makeCard(card.term, card.definition, at + card.index)),
    sessions: [],
  }
  commit({ decks: [deck, ...state.decks] })
  return deck.id
}

export function updateDeckInfo(id: string, patch: { title?: string; description?: string }) {
  updateDeck(id, (deck) => ({
    ...deck,
    title: patch.title?.trim().slice(0, 80) || deck.title,
    description: patch.description === undefined ? deck.description : patch.description.trim().slice(0, 200),
    hue: patch.title ? hueFor(patch.title) : deck.hue,
  }))
}

export function deleteDeck(id: string) {
  commit({ decks: state.decks.filter((deck) => deck.id !== id) })
}

export function addCards(id: string, cards: { term: string; definition: string }[]) {
  const at = Date.now()
  const cleaned = cards
    .map((card, index) => ({ term: card.term.trim(), definition: card.definition.trim(), index }))
    .filter((card) => card.term && card.definition)
  if (!cleaned.length) return 0
  updateDeck(id, (deck) => ({ ...deck, cards: [...deck.cards, ...cleaned.map((card) => makeCard(card.term, card.definition, at + card.index))] }))
  return cleaned.length
}

export function updateCard(deckId: string, cardId: string, patch: { term: string; definition: string }) {
  updateDeck(deckId, (deck) => ({
    ...deck,
    cards: deck.cards.map((card) => (card.id === cardId ? { ...card, term: patch.term.trim(), definition: patch.definition.trim() } : card)),
  }))
}

export function deleteCard(deckId: string, cardId: string) {
  updateDeck(deckId, (deck) => ({ ...deck, cards: deck.cards.filter((card) => card.id !== cardId) }))
}

/** Record a finished round once: updates mastery, due dates and the session log. */
export function recordSession(deckId: string, mode: StudyMode, results: { cardId: string; correct: boolean }[], durationMs: number) {
  const at = Date.now()
  const deck = state.decks.find((item) => item.id === deckId)
  if (!deck || !results.length) return
  const byId = new Map(results.map((result) => [result.cardId, result.correct]))
  let score = 0
  const cards = deck.cards.map((card) => {
    const result = byId.get(card.id)
    if (result === undefined) return card
    if (result) score++
    return { ...card, progress: nextProgress(card.progress, result, at) }
  })
  const session: Session = { id: newId(), mode, score, total: results.length, durationMs: Math.max(0, Math.round(durationMs)), createdAt: at }
  updateDeck(deckId, (current) => ({ ...current, cards, sessions: [session, ...current.sessions].slice(0, 40) }))
}

export function resetProgress(deckId: string) {
  updateDeck(deckId, (deck) => ({ ...deck, sessions: [], cards: deck.cards.map((card) => ({ ...card, progress: emptyProgress() })) }))
}

export function restoreSamples() {
  commit({ decks: [...state.decks, ...sampleDecks()] })
}

export function clearAll() {
  commit({ decks: [] })
}

export function exportLibrary(): string {
  return JSON.stringify(state, null, 2)
}

export function importLibrary(raw: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(raw) as unknown
    const next = normalizeLibrary(parsed)
    if (!next.decks.length) return { ok: false, error: 'That file has no decks in it.' }
    commit(next)
    return { ok: true }
  } catch {
    return { ok: false, error: 'That is not a Recall export file.' }
  }
}

export const RELATIVE = (ts: number, now = Date.now()): string => {
  const diff = now - ts
  const minutes = Math.round(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export const formatDuration = (ms: number): string => {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ${seconds % 60}s`
}
