import { Navigate, useNavigate, useParams } from 'react-router'

import { useLibrary } from '../../lib/store'
import { Button } from '../ui'
import { Flashcards } from './Flashcards'
import { Learn } from './Learn'
import { Match } from './Match'
import { Quiz } from './Quiz'

export function StudyRoute() {
  const { id, mode } = useParams()
  const library = useLibrary()
  const navigate = useNavigate()
  const deck = library.decks.find((item) => item.id === id)

  if (!deck) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="max-w-sm rounded-card bg-surface p-6 text-center shadow-card">
          <p className="text-[15px] font-semibold">That deck is gone</p>
          <p className="mt-1 text-[13px] text-muted">It may have been deleted from this browser.</p>
          <Button variant="primary" className="mt-4" onClick={() => navigate('/')}>
            Back to the library
          </Button>
        </div>
      </div>
    )
  }

  if (mode === 'flashcards') return <Flashcards deck={deck} />
  if (mode === 'learn') return <Learn deck={deck} />
  if (mode === 'match') return <Match deck={deck} />
  if (mode === 'quiz') return <Quiz deck={deck} />
  return <Navigate to={`/deck/${deck.id}`} replace />
}
