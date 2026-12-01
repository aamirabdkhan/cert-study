# Flashcard Review UX — Implementation Spec (React 18 / Astro Island)

## 1. Keyboard Map

Attach a single `keydown` listener on `document` (cleaned up on unmount). Ignore all events if `document.activeElement` is an `INPUT` or `TEXTAREA` (and `isContentEditable` if applicable). Before executing any action, if `document.activeElement` is a `BUTTON`, call `.blur()` on it so pressing `Space` never double-triggers a focused button.

| Key | Condition | Action |
|---|---|---|
| `Space` (`e.code === "Space"`) | Always (calls `e.preventDefault()`) | Toggle card between Front (question) and Back (answer). |
| `C` or `1` | Only when flipped | Grade **Again** (`< 1m`), show toast, advance to next card. |
| `V` or `2` | Only when flipped | Grade **Hard** (`12h`), show toast, advance to next card. |
| `B` or `3` | Only when flipped | Grade **Good** (`1d`), show toast, advance to next card. |
| `N` or `4` | Only when flipped | Grade **Easy** (`4d`), show toast, advance to next card. |
| `R` | Always (front or back) | Re-filter active tier, Fisher-Yates shuffle, reset to card `1 / N` (unflipped), show toast `"🔀 Deck randomized"`. |

---

## 2. Flip / Crossfade Animation

Do **not** use a 3D `rotateY` flip. Place both Front and Back faces inside a single-cell CSS Grid (`display: grid`; both faces `grid-area: 1 / 1`) so they overlap and the stage height tracks the taller face without layout shift.

- **Face transition**: `opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1), transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.25s ease`.
- **Front face**:
  - Unflipped (active): `opacity: 1`, `transform: translateY(0) scale(1)`, `pointer-events: auto`, `z-index: 2`.
  - Flipped (hidden): `opacity: 0`, `transform: translateY(-10px) scale(0.98)`, `pointer-events: none`, `z-index: 1`.
- **Back face**:
  - Unflipped (hidden): `opacity: 0`, `transform: translateY(10px) scale(0.98)`, `pointer-events: none`, `z-index: 1`.
  - Flipped (active): `opacity: 1`, `transform: translateY(0) scale(1)`, `pointer-events: auto`, `z-index: 2`.
- **Hover state** (on card box): Border shifts to accent color (`--secondary`), shadow becomes `0 6px 24px rgba(0, 0, 0, 0.3)`.
- **Reduced motion**: The original Quartz stylesheet has no `@media (prefers-reduced-motion: reduce)` rule; in the Astro/React island, add a `prefers-reduced-motion: reduce` rule that removes the `translateY(±10px) scale(0.98)` transforms (`transform: none`) and collapses transition duration (`0.01ms`) so front/back swap cleanly via opacity without motion.

---

## 3. Header Bar (Filters + Counter Badge)

Single horizontal flex row (`justify-content: space-between; align-items: center; padding-bottom: 0.5rem`):

- **Left — Segmented Filter Tabs (`ALL` | `CORE` | `SKIM`)**:
  - Default on mount: `ALL`.
  - Clicking a tab sets it active, filters from the immutable master deck (`ALL` = full deck; `CORE` / `SKIM` = `card.tier === filter`), runs a fresh Fisher-Yates shuffle on the filtered subset, resets index to `0`, and returns the card to the unflipped Front state.
- **Right — Counter Badge**:
  - Monospace readout `{currentIndex + 1} / {filteredDeck.length}` (render `0 / 0` if a filtered subset is empty).
  - Updates immediately on rating advance, filter switch, or `R` randomize.

---

## 4. Card Front/Back Structure & Reveal Interaction

- **Stage click**: Clicking anywhere on the card box toggles flip state (`stopPropagation`, blur focused button).
- **Front Face** (3-row flex column, `justify-content: space-between`):
  1. **Meta row**: Left = tier pill (`CORE` in accent tint; `SKIM` in muted gray tint); Right = topic slug in muted monospace.
  2. **Center body** (centered horizontally & vertically, `padding: 1rem 0`): Question text (`1.2rem`, `line-height: 1.55`, `font-weight: 500`, `max-width: 680px`).
  3. **Footer row**: Left = accent hint text (`0.7rem` mono, `opacity: 0.9`); Right = compact keycap chip (`Space`).
- **Back Face** (same 3-row flex column, slightly deeper surface tint):
  1. **Meta row**: Same tier pill (`CORE` / `SKIM`) + metadata slot.
  2. **Center body**: Answer callout box (`1.15rem`, `line-height: 1.5`, `font-weight: 500`, `max-width: 680px`, `width: 100%`) with green/tertiary text (`#4ade80` fallback), 10% tinted fill, 25% tinted `1px` border, `0.85rem 1.35rem` padding, `8px` radius.
  3. **Footer row**: Muted monospace hint + keycap chips.
- **Controls Panel** below the card (`min-height: 50px`, centered flex to prevent vertical jump):
  - **Unflipped**: Single **Reveal** button (`gap: 0.5rem`, accent-tinted fill/border, `Space` keycap hint). Clicking it (or pressing `Space`) flips to Back.
  - **Flipped**: Hide Reveal button; render a 4-column equal-width grid (`repeat(4, minmax(0, 1fr))`, `gap: 0.5rem`) of rating buttons, each stacking label (`0.75rem` mono) over interval hint (`0.65rem` muted mono, `gap: 0.2rem`):
    - **Again** (`< 1m`, hover `#f87171`)
    - **Hard** (`12h`, hover `#fb923c`)
    - **Good** (`1d`, hover accent `--secondary`)
    - **Easy** (`4d`, hover `#4ade80`)
- **Floating Toast**: Fixed bottom-right (`1.5rem` inset, `z-index: 999`, `pointer-events: none`), animates `opacity: 0 → 1` and `translateY(6px → 0)` over `0.25s ease`, auto-hides after `1800ms` (clear previous timer on consecutive actions). Shows `"Graded: Again|Hard|Good|Easy"` or `"🔀 Deck randomized"`.

---

## 5. Session & Order Logic

- **Card schema**: `{ id: number, tier: "CORE" | "SKIM", topic: string, question: string, answer: string }`.
- **In-memory loop only**: No `localStorage`, no persisted mastery, and no re-queuing by interval—the rating intervals (`< 1m`, `12h`, `1d`, `4d`) are UI cues/toast feedback only.
- **Shuffling**: Unbiased Fisher-Yates shuffle on a cloned array (`for i = n - 1 down to 1`, swap `i` with random `0..i`).
- **Hydration safety (Astro + React 18)**: If SSR-rendered by Astro, initialize deterministically (e.g., unshuffled or placeholder) and run the initial Fisher-Yates shuffle inside `useEffect` (or mount with `client:only="react"`) to avoid SSR/client text mismatch.
- **Advancement**: Grading any card increments `currentIndex = (currentIndex + 1) % filteredDeck.length` (wraps infinitely) and resets `isFlipped = false`.
- **Re-shuffle triggers**: Only changing the filter tab or pressing `R` re-shuffles the deck and resets `currentIndex = 0`.

---

## 6. Visual Tokens & Sizing

Define semantic tokens mapped to your site theme (dark-mode reference base ~`#131822`, hairline border, high-contrast ink, muted gray, primary accent, success green `#4ade80`):

- **Layout & Spacing**:
  - Outer wrapper: flex column, `gap: 1rem`, `margin: 1.5rem 0`, `width: 100%`.
  - Card box & faces: `min-height: 280px`, `padding: 1.75rem`.
  - Filter tray: `padding: 3px`, `gap: 0.25rem`; Tab button: `padding: 0.3rem 0.65rem`.
  - Tier pill: `padding: 0.15rem 0.45rem`; Keycap chip: `padding: 0.1rem 0.35rem`.
  - Reveal button: `padding: 0.65rem 1.75rem`; Rating button: `padding: 0.5rem`; Toast: `padding: 0.5rem 0.85rem`.
- **Surface Mixes** (expressed as `color-mix` from base `--bg` and ink `--fg`, or direct hex tokens):
  - Filter tray: `90% bg / 10% fg`; Active tab: `75% bg / 25% fg`.
  - Card front: `95% bg / 5% fg`; Card back: `92% bg / 8% fg`; Rating button: `94% bg / 6% fg`.
  - Reveal button: `12%` accent fill (`25%` on hover), `30%` accent border.
  - Toast: inverted (`--fg` background, `--bg` text).
- **Borders & Radii**:
  - `1px solid` hairline borders on filter tray, card faces, rating buttons, and toast.
  - Radii: `12px` card faces; `8px` filter tray, answer box, reveal button, rating buttons; `6px` toast; `5px` active tab; `4px` tier pill; `3px` keycap chip.
- **Typography**:
  - Question: `1.2rem` UI sans, weight `500`, line-height `1.55`.
  - Answer: `1.15rem` UI sans, weight `500`, line-height `1.5`.
  - Reveal button: `0.9rem` heading/UI font, weight `500`.
  - Mono labels (`font-mono`): `0.75rem` (tabs, counter, rating titles, toast), `0.7rem` (card meta & footer), `0.65rem` (keycap chips & rating intervals).
