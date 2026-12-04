import { Download, RotateCcw, Upload } from 'lucide-react'
import { useRef, useState } from 'react'

import { clearAll, exportLibrary, importLibrary, restoreSamples, useLibrary } from '../../lib/store'
import { Button, Card, Modal } from '../ui'

export function Settings() {
  const library = useLibrary()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const cards = library.decks.reduce((sum, deck) => sum + deck.cards.length, 0)

  function download() {
    const blob = new Blob([exportLibrary()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'recall-backup.json'
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage('Backup downloaded.')
  }

  async function upload(file: File | undefined) {
    if (!file) return
    const result = importLibrary(await file.text())
    setMessage(result.ok ? 'Library imported.' : (result.error ?? 'That import failed.'))
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="max-w-[720px]">
      <h1 className="text-[26px] font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-[13.5px] text-muted">
        {library.decks.length} decks · {cards} cards, stored in this browser.
      </p>

      <Card className="mt-6 p-5">
        <h2 className="text-[14.5px] font-semibold">Your data</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Recall keeps everything in this browser’s local storage. There is no account and no upload. Clearing site data, or using a different
          browser, loses the decks — so export a backup if you care about them.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={download}>
            <Download />
            Export backup
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload />
            Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void upload(event.target.files?.[0])}
          />
          <Button
            variant="ghost"
            onClick={() => {
              restoreSamples()
              setMessage('Sample decks added.')
            }}
          >
            <RotateCcw />
            Add sample decks
          </Button>
        </div>
        {message && <p className="mt-3 text-[12.5px] text-muted">{message}</p>}
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[14.5px] font-semibold">How the scheduling works</h2>
        <ul className="mt-2 space-y-2 text-[13px] leading-relaxed text-muted">
          <li>A card you get right gains mastery (at least 10 points) and its next review doubles: 2 days, 4, 8, up to 30.</li>
          <li>A card you miss halves its mastery and comes back immediately in the next session.</li>
          <li>Flashcards, Learn, Match and Quiz all feed the same per-card history, so mixing modes works.</li>
          <li>Nothing expires. If you skip a week, the due count just grows.</li>
        </ul>
      </Card>

      <Card className="mt-4 border-danger/20 p-5">
        <h2 className="text-[14.5px] font-semibold">Clear everything</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">Deletes every deck, card and session in this browser. Export first if you might want it back.</p>
        <Button variant="danger" className="mt-4" onClick={() => setConfirmClear(true)} disabled={library.decks.length === 0}>
          Delete all decks
        </Button>
      </Card>

      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Delete every deck?"
        description="All decks, cards, mastery and history in this browser are removed. This cannot be undone."
        footer={
          <>
            <Button onClick={() => setConfirmClear(false)}>Keep them</Button>
            <Button
              variant="danger"
              onClick={() => {
                clearAll()
                setConfirmClear(false)
                setMessage('Library cleared.')
              }}
            >
              Delete everything
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">
          {library.decks.length} decks and {cards} cards will be deleted.
        </p>
      </Modal>
    </div>
  )
}
