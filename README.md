# cert-study

Reusable, mobile-first cert-study app (Astro + Vercel). Notes, flashcards, MCQ quizzes, and a timed
practice-exam runner — one content folder per cert. See `docs/superpowers/specs/` for the design and
`docs/superpowers/plans/` for the implementation plans.

```bash
npm install && npm run dev     # http://localhost:4321
npm test                       # node:test via tsx
npm run build                  # → dist/
```

## Content ingest (vault TSVs + quiz notes)

Convert vault flashcard TSV exports and `ANSWER KEY`-table quiz notes into normalized, slugified seed content under `src/content/certs/<cert>/`:

```bash
npm run ingest -- --cert ceh \
  --tsv /path/to/vault/flashcards \
  --quizzes /path/to/vault/quizzes
```

- **Decks (`--tsv`):** strips Anki `#` header directives and malformed rows, normalizes to `front\tback`, and writes `src/content/certs/<cert>/decks/<slug>.tsv`.
- **Quizzes (`--quizzes`):** keeps markdown files containing `**N. question**` + `- [ ]` blocks, warns on blank answer-key cells, and writes `src/content/certs/<cert>/quizzes/<slug>.md`.
