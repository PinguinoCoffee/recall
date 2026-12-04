import { useRef } from 'react'

import { recordSession, type StudyMode } from './store'

/** Times a round and writes it to the store once, no matter how it ends. */
export function useRound(deckId: string, mode: StudyMode) {
  const started = useRef(Date.now())
  const recorded = useRef(false)
  return (results: { cardId: string; correct: boolean }[]) => {
    if (recorded.current) return
    recorded.current = true
    recordSession(deckId, mode, results, Date.now() - started.current)
  }
}
