import { useEffect, useRef, useState } from 'react';
import type { Card } from '../../lib/study/deck.ts';
import { initialState, review, type Rating } from '../../lib/srs/schedule.ts';
import { localStorageBackend, type SrsBackend } from '../../lib/srs/store.ts';
import { getSupabaseClient } from '../../lib/auth/supabase-client.ts';
import { chooseSyncedBackend } from '../auth/sync.ts';
import { SignIn } from '../auth/SignIn.tsx';
import { createReviewSession, mergeReviewSession, nextCard, type ReviewSession } from './review-core.ts';
import '../../styles/flashcard.css';

type Filter = 'ALL' | 'CORE' | 'SKIM';
const ratings: Rating[] = ['again', 'hard', 'good', 'easy'];
const keys: Record<Rating, string> = { again: '1 / C', hard: '2 / V', good: '3 / B', easy: '4 / N' };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const replacement = Math.floor(Math.random() * (index + 1));
    [result[index], result[replacement]] = [result[replacement]!, result[index]!];
  }
  return result;
}

function intervalHint(days: number): string {
  if (days <= 1 / 1_440) return '< 1m';
  if (days < 1) return `${Math.round(days * 24)}h`;
  return `${Number.isInteger(days) ? days : days.toFixed(1)}d`;
}

export function FlashcardReview({ cards, noteHref, cert }: { cards: Card[]; noteHref: string; cert: string }) {
  const backend = useRef<SrsBackend>();
  const hydrated = useRef(false);
  const history = useRef<{ session: ReviewSession; cardId: string; previous: ReturnType<SrsBackend['getAll']>[string] | undefined }[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [session, setSession] = useState(() => createReviewSession(cards, {}, Date.now()));
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [toast, setToast] = useState('');
  const hasTiers = cards.some((card) => card.tier);
  const activeCards = (selected = filter) => cards.filter((card) => selected === 'ALL' || card.tier === selected);
  const current = session.queue[0]?.card;

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1800);
  };
  const reset = (selected = filter, randomized = false) => {
    const now = Date.now();
    const deck = randomized ? shuffle(activeCards(selected)) : activeCards(selected);
    setSession(createReviewSession(deck, backend.current?.getAll() ?? {}, now));
    setPosition(0);
    setFlipped(false);
  };

  useEffect(() => {
    const local = localStorageBackend();
    backend.current = local;
    if (!hydrated.current) {
      hydrated.current = true;
      const now = Date.now();
      setSession(createReviewSession(shuffle(activeCards('ALL')), local.getAll(), now));
      setPosition(0);
      setFlipped(false);
    }
    const select = async (userId: string | null) => {
      backend.current = await chooseSyncedBackend(getSupabaseClient(), userId, local, cert);
      setSession((currentSession) => mergeReviewSession(currentSession, backend.current?.getAll() ?? {}));
    };
    const client = getSupabaseClient();
    if (client) void client.auth.getSession().then(({ data }) => select(data.session?.user.id ?? null));
    const onAuth = (event: Event) => void select((event as CustomEvent<string | null>).detail);
    window.addEventListener('cert-sync-auth', onAuth);
    return () => { window.removeEventListener('cert-sync-auth', onAuth); if (toastTimer.current) clearTimeout(toastTimer.current); };
    // Mount only: hydrate and shuffle once after client render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const grade = (rating: Rating) => {
    if (!current || !flipped) return;
    const now = Date.now();
    const previous = session.states[current.cardId];
    const next = nextCard(session, rating, now);
    history.current.push({ session, cardId: current.cardId, previous });
    const saved = next.states[current.cardId]!;
    backend.current?.set(current.cardId, saved);
    setSession(next);
    setPosition((value) => value + 1);
    setFlipped(false);
    showToast(`Graded: ${rating[0]!.toUpperCase()}${rating.slice(1)}`);
  };

  const undo = () => {
    const last = history.current.pop();
    if (!last) return;
    backend.current?.set(last.cardId, last.previous ?? initialState(Date.now()));
    setSession(last.session);
    setPosition((value) => Math.max(0, value - 1));
    setFlipped(false);
    showToast('Last rating undone');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = document.activeElement as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable) return;
      if (target?.tagName === 'BUTTON') target.blur();
      if (event.code === 'Space') { event.preventDefault(); if (current) setFlipped((value) => !value); return; }
      const key = event.key.toLowerCase();
      if (key === 'r') { reset(filter, true); showToast('🔀 Deck randomized'); return; }
      if (key === 'u') { undo(); return; }
      if (key === 'e') { window.location.assign(noteHref); return; }
      const rating = ({ '1': 'again', c: 'again', '2': 'hard', v: 'hard', '3': 'good', b: 'good', '4': 'easy', n: 'easy' } as Record<string, Rating>)[key];
      if (rating && flipped) grade(rating);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  const switchFilter = (selected: Filter) => { setFilter(selected); history.current = []; reset(selected, true); };
  const toggle = () => { if (current) setFlipped((value) => !value); };

  return <section className="flashcard-review" aria-label="Flashcard review">
    <header className="flashcard-head">
      {hasTiers && <div className="filter-tray" role="group" aria-label="Card tier filter">{(['ALL', 'CORE', 'SKIM'] as Filter[]).map((item) => <button type="button" className={filter === item ? 'active' : ''} onClick={() => switchFilter(item)}>{item}</button>)}</div>}
      <SignIn />
      <span className="flashcard-counter">{current ? Math.min(position + 1, activeCards().length) : 0} / {activeCards().length}</span>
    </header>
    {current ? <>
      <div className={`flashcard-stage ${flipped ? 'is-flipped' : ''}`} onClick={toggle} role="button" tabIndex={0} aria-label="Toggle flashcard answer">
        {/* Ruling: Quartz crossfade replaces plan's rotateY flip. */}
        <article className="flashcard-face flashcard-front"><div className="card-meta"><Tier card={current} /><span>{current.topic ?? current.section}</span></div><p className="card-question">{current.front}</p><div className="card-footer"><span>Reveal answer</span><kbd>Space</kbd></div></article>
        <article className="flashcard-face flashcard-back"><div className="card-meta"><Tier card={current} /><span>{current.topic ?? current.section}</span></div><div className="card-answer">{current.back}</div><div className="card-footer"><span>Rate card</span><span><kbd>1</kbd>–<kbd>4</kbd></span></div></article>
      </div>
      <div className="flashcard-controls">{flipped ? <div className="rating-grid">{ratings.map((rating) => <button type="button" className={`rating ${rating}`} onClick={(event) => { event.stopPropagation(); grade(rating); }}><span>{rating}</span><small>{intervalHint(review(session.states[current.cardId], rating, Date.now()).intervalDays)} · {keys[rating]}</small></button>)}</div> : <button type="button" className="reveal" onClick={toggle}>Reveal <kbd>Space</kbd></button>}</div>
      <footer className="flashcard-tools"><button type="button" onClick={undo} disabled={history.current.length === 0}>Undo <kbd>U</kbd></button><a href={noteHref}>Edit in vault <kbd>E</kbd></a><button type="button" onClick={() => { reset(filter, true); showToast('🔀 Deck randomized'); }}>Shuffle <kbd>R</kbd></button></footer>
    </> : <div className="flashcard-empty"><p>No cards due in this filter.</p><button type="button" onClick={() => reset(filter, true)}>Reload deck</button></div>}
    {toast && <output className="flashcard-toast">{toast}</output>}
  </section>;
}

function Tier({ card }: { card: Card }) { return card.tier ? <span className={`tier ${card.tier.toLowerCase()}`}>{card.tier}</span> : <span className="tier">CARD</span>; }
