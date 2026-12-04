# Recall

A free memory app: build decks, then drill them four ways — flashcards, multiple
choice, a timed matching board, and a scored **quiz** with a full review at the
end. Per-card mastery and a light spaced-repetition schedule decide what comes
back next.

Everything lives in the browser (localStorage). There is no account, no server
and no upload; export a JSON backup from Settings if you want to move decks
between browsers.

## Run it

```sh
bun install
bun run dev        # http://127.0.0.1:5190
bun run build      # static site in dist/, base path /recall/
```

## Study modes

- **Flashcards** — flip (click, space or enter), then grade yourself with
  `1` (again) or `2` (got it). Due cards come first.
- **Learn** — multiple choice built from the deck, weak cards first. Needs at
  least four cards so the options are believable.
- **Match** — six pairs on a shuffled board against a timer. A wrong pair costs
  that card its point for the round.
- **Quiz** — choose 5, 10, 20 or all cards, and answer by multiple choice,
  typing, or a mix. Typed answers are marked loosely (case, punctuation and
  word-order tolerant). The end screen scores the round and reviews every
  question with the answer you gave.

All four record the same per-card progress, so mixing modes works.

## Scheduling

A correct answer lifts mastery by at least 10 points and doubles the interval
(2 days, 4, 8 … capped at 30). A miss halves mastery and the card is due again
immediately. Mastery above 80 counts as "mastered"; a streak is any day with at
least one finished session.

## Where things are

- `src/lib/store.ts` — types, localStorage store, spaced repetition, streaks,
  activity, and the quiz builder (`buildQuiz`, `gradeTyped`).
- `src/app/pages/` — `Library`, `Deck`, the four study modes, `Summary`
  (shared results), `Stats`, `Settings`.
- `src/app/Shell.tsx` — header, mobile nav and the full-screen study frame.
- `src/styles.css` — design tokens plus the card-flip and heatmap styles.

## Limits

One browser, one library: there is no sync and no user account. Clearing site
data deletes the decks, so export first. The quiz is self-marking, not a
proctored exam — typed answers are compared on words, not meaning.
