import { hasReadingTime, readingStreak } from './readingHistory.js'
import Stats from './Stats.jsx'
import { useEffect, useMemo, useState } from 'react'
import { BookOpen, ChevronRight, Merge, Plus, Star } from 'lucide-react'
import { isApp } from './api.js'
import { countFinishedBooks, useIncludeCrossPaperInFinishedBooks } from './crossPaperCounts.js'
import { StarRating, firstDuplicate } from './Book.jsx'
import { STATUS, Sheet, Cover, EmptyAction, EmptyState, FOLDER_ROW, FOLDERS, Paperclip, ProgressBar, SLIP_H2, ago, duration, folderTab, pct, useSwipeTabs } from './ui.jsx'

function greeting() {
  const now = new Date()
  const h = now.getHours() + now.getMinutes() / 60
  // 5am-noon morning, noon-4:30pm afternoon, 4:30-10pm evening; the small hours get their own.
  if (h >= 5 && h < 12) return 'Good morning'
  if (h >= 12 && h < 16.5) return 'Good afternoon'
  if (h >= 16.5 && h < 22) return 'Good evening'
  return 'Hello, night owl'
}

// Hand-placed paper: each card in the reading stack gets its own tilt.
const TILT = [
  { card: '-rotate-[0.25deg]', book: '-rotate-[4deg]' },
  { card: 'rotate-[0.2deg]', book: 'rotate-[3deg]' },
  { card: '', book: '-rotate-[2deg]' },
  { card: '-rotate-[0.2deg]', book: 'rotate-[5deg]' },
  { card: 'rotate-[0.25deg]', book: '-rotate-[3.5deg]' },
]

// The cover as a held book: a darker spine down its left edge and the page block showing under it.
function HeldBook({ session, book, tilt }) {
  return (
    <div className={`relative w-[78px] shrink-0 self-start rounded-[3px] bg-brand-600 pb-4 pl-3 md:w-[114px] md:pb-5 ${tilt}`}>
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-3 rounded-l-[3px] bg-black/20" />
      <div aria-hidden="true" className="absolute right-1 bottom-1 left-3 h-3.5 border-t-2 border-stone-100 bg-[repeating-linear-gradient(to_bottom,var(--color-paper)_0_2px,var(--color-paper-edge)_2px_3px)]" />
      <Cover session={session} book={book} className="w-full rounded-l-none rounded-r-[3px] shadow-none ring-0" />
    </div>
  )
}

function ReadingCard({ session, book, index = 0 }) {
  const look = TILT[index % TILT.length]
  // A clipped-on note for a book in its last stretch.
  const almostDone = !book.history_only && book.percentage >= 0.8
  return (
    <a href={`#/book/${book.document}`} className="block">
      <div className={`relative flex h-full gap-3.5 slip p-4 md:gap-5 md:px-5 md:py-[18px] ${look.card}`}>
        {almostDone && (
          <span aria-hidden="true" className="absolute top-2 right-2.5 z-10 rotate-[5deg] rounded-[2px_2px_2px_8px] border border-note-edge bg-note px-2.5 pt-3 pb-1.5 sm:-top-1 sm:rounded-[2px_2px_2px_10px] sm:px-3.5 sm:pt-4 sm:pb-2 shadow-[1px_2px_0_rgb(0_0_0/0.12)]">
            <Paperclip className="absolute -top-3 left-3 h-7 w-3 sm:-top-3.5 sm:left-4 sm:h-9 sm:w-3.5 -rotate-[62deg] text-stone-400" />
            <span className="font-hand text-sm/none whitespace-nowrap text-note-ink sm:text-lg/none">Almost done</span>
          </span>
        )}
        <HeldBook session={session} book={book} tilt={look.book} />
        <div className="relative flex min-w-0 flex-1 flex-col self-stretch">
          <p className="self-start rounded-full bg-brand-100 px-[11px] py-1 text-[0.6875rem] font-bold tracking-[0.02em] text-brand-800">{book.history_only ? 'Reading history' : 'Continue reading'}</p>
          <h2 className={`mt-2 line-clamp-3 font-display text-xl/[1.15] font-medium text-stone-900 md:text-2xl/[1.1] ${almostDone ? 'sm:pr-28' : ''}`}>{book.title || book.filename || 'Untitled book'}</h2>
          <p className="mt-1 truncate text-[0.9375rem] text-stone-500">{book.author}</p>
          <div className="mt-auto pt-3">
            <div className="mb-1.5 flex justify-between text-xs tabular-nums text-stone-500">
              <span className="font-semibold text-brand-600">{book.history_only ? 'Historical reading' : pct(book.percentage)}</span>
              <span>{ago(book.timestamp)}</span>
            </div>
            {!book.history_only && (
              <div className="h-2 bg-stone-100">
                <div className="h-full bg-brand-500" style={{ width: `${Math.round(book.percentage * 100)}%` }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </a>
  )
}

// The empty slot after the books in progress: a dashed outline waiting for the next one.
function NextBookSlot() {
  return (
    <div className="flex items-start gap-3.5 border-[1.5px] border-dashed border-stone-300 p-4 md:gap-5 md:px-5 md:py-[18px]">
      <div aria-hidden="true" className="flex h-[118px] w-[78px] shrink-0 rotate-[3deg] items-center justify-center rounded-[3px] border-[1.5px] border-dashed border-stone-300 bg-[repeating-linear-gradient(135deg,transparent_0_8px,color-mix(in_srgb,var(--color-brand-500)_8%,transparent)_8px_9px)] text-brand-600 md:h-[172px] md:w-[114px]">
        <Plus className="size-7" strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="inline-block rounded-full border border-dashed border-brand-300 px-2.5 py-1 text-xs font-medium text-brand-600">Your next favorite book</p>
        <h2 className="mt-2 font-display text-xl/[1.15] font-medium text-stone-900 md:text-2xl/[1.1]">Room for one more?</h2>
        <p className="mt-1 text-[0.9375rem] text-stone-500">Books you open on any synced device show up here.</p>
      </div>
    </div>
  )
}

// Your rating as small display-only stars; partial fills for imported halves.
function MiniStars({ value }) {
  return (
    <span className="inline-flex gap-px">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.min(1, Math.max(0, value - (n - 1)))
        return (
          <span key={n} className="relative">
            <Star className="size-3.5 text-stone-300" strokeWidth={1.5} />
            <Star className="absolute inset-0 size-3.5 text-amber-500" fill="currentColor" strokeWidth={1.5} style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }} />
          </span>
        )
      })}
    </span>
  )
}

// Finished and abandoned books show your rating (or a "Rate" button) on the author line.
// Rating happens in a sheet with the book page's full-size stars.
function RowRating({ session, book, onChange }) {
  const [rating, setRating] = useState(book.user_rating || null)
  const [open, setOpen] = useState(false)
  useEffect(() => setRating(book.user_rating || null), [book.user_rating])
  const title = book.title || 'this book'
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={rating ? `Your rating for ${title}: ${rating} of 5. Change` : `Rate ${title}`}
        className={`relative z-10 inline-flex h-8 shrink-0 items-center gap-1 self-center rounded-full text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-brand-500/60 md:self-start ${
          rating ? 'px-1.5 active:bg-stone-100' : 'border border-stone-200 bg-surface/60 px-3 text-stone-600 active:bg-stone-100 md:hover:border-stone-300'
        }`}
      >
        {rating ? <MiniStars value={rating} /> : <><Star className="size-3.5 text-stone-400" strokeWidth={1.75} />Rate</>}
      </button>
      {open && (
        <Sheet title={title} onClose={() => setOpen(false)}>
          <p className="text-sm text-stone-500">How was it?</p>
          <StarRating session={session} book={{ ...book, user_rating: rating }} onChange={(next, here) => { setRating(next); if (next && here) setOpen(false); onChange?.() }} />
        </Sheet>
      )}
    </>
  )
}

// Short date for a list row: "Oct 6", with the year when it isn't this one.
function shortDate(unix) {
  if (!unix) return null
  const d = new Date(unix * 1000)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

// One numbered line on the index card: Nº, a small cover, title and author, the date it landed here.
function Row({ session, book, no, date, onChange }) {
  const rate = book.status === 'finished' || book.status === 'dnf'
  return (
    // The link covers the whole row; the stars sit above it so they stay tappable.
    <div className="group relative flex items-center gap-3.5 border-b border-dashed border-stone-200 py-3.5 md:py-2.5 last:border-b-0 active:bg-stone-100 md:active:bg-transparent">
      <span className="w-9 shrink-0 font-mono text-xs text-stone-500">Nº {String(no).padStart(2, '0')}</span>
      <Cover session={session} book={book} tiny className="w-7 transition md:group-hover:-translate-y-0.5 md:group-hover:shadow-md" />
      <div className="min-w-0 flex-1">
        <a href={`#/book/${book.document}`} className="line-clamp-2 font-display text-base/snug font-semibold md:line-clamp-1 text-stone-900 outline-none after:absolute after:inset-0 focus-visible:underline">{book.title || book.filename || 'Untitled book'}</a>
        <p className="truncate text-xs text-stone-500 md:text-sm">{book.author}</p>
        {book.status === 'finished' ? null : book.history_only ? <p className="mt-1.5 text-xs text-stone-500">Historical reading</p> : <div className="mt-1.5 flex items-center gap-2 md:max-w-xs">
          <ProgressBar value={book.percentage} className="flex-1" />
          <span className="w-9 text-right font-mono text-[0.7rem] text-stone-500">{pct(book.percentage)}</span>
        </div>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5 md:flex-row-reverse md:items-center md:gap-3">
        {date && <span className="font-mono text-xs font-semibold text-brand-600">{date}</span>}
        {rate && <RowRating session={session} book={book} onChange={onChange} />}
      </div>
      <ChevronRight aria-hidden="true" className="-ml-1.5 size-4 shrink-0 text-stone-400 transition md:group-hover:translate-x-0.5 md:group-hover:text-stone-600" />
    </div>
  )
}

// Newest first, by what each tab is about: finish date for Finished, when the
// status was set for Paused / Did not finish, last sync for Reading.
function tabDate(tab, activity) {
  const finishedAt = new Map((activity?.books ?? []).map((b) => [b.document, b.finished_at]))
  return tab === 'finished'
    ? (b) => finishedAt.get(b.document) ?? b.status_at ?? b.timestamp ?? 0
    : tab === 'reading'
      ? (b) => b.timestamp ?? 0
      : (b) => b.status_at ?? b.timestamp ?? 0
}
function sortForTab(list, tab, activity) {
  const key = tabDate(tab, activity)
  return [...list].sort((a, b) => key(b) - key(a))
}

const phone = () => matchMedia('(max-width: 767px)').matches

// The stats slip clipped to the Library. A link to Stats; on phones a tap pulls the whole Stats page up in a sheet.
function Glance({ session, books, summary, activity, stats, counts, finishedCount, read }) {
  const [open, setOpen] = useState(false)
  const [statsTab, setStatsTab] = useState('')
  const openSheet = (e) => {
    if (!stats || !phone()) return // desktop, or no Stats data passed: go to the Stats page
    e.preventDefault()
    setStatsTab('')
    setOpen(true)
  }
  return (
    <div className="mt-4 md:mt-0 md:shrink-0">
      <a href="#/stats" onClick={openSheet} aria-haspopup={stats ? 'dialog' : undefined}
        className="group relative block slip rounded-xl py-3 outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <Paperclip className="absolute -top-4 right-3.5 z-10 h-12 w-5 rotate-[28deg] text-stone-400 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:rotate-[20deg]" />
        <h2 className={`${SLIP_H2} mb-3 px-4 pt-1 md:hidden`}>at a glance</h2>
        <div className="grid grid-cols-3 divide-x divide-stone-200 text-center md:flex md:divide-dashed md:divide-stone-300 md:text-left">
          {(hasReadingTime(summary)
            ? [
                [readingStreak(summary, activity), 'day streak'],
                [duration(summary.seconds).split(' ')[0], 'read'],
                [finishedCount, 'finished'],
              ]
            : [
                [counts.reading, 'reading'],
                [read.reduce((n, b) => n + (b.pages_read ?? 0), 0).toLocaleString(), 'pages read'],
                [finishedCount, 'finished'],
              ]
          ).map(([v, l], i) => (
            <div key={l} className="md:px-6">
              <p className={`font-display text-xl font-semibold md:text-3xl/9 ${i === 0 ? 'text-stone-900 md:text-brand-600' : 'text-stone-900'}`}>{v}</p>
              <p className="text-xs text-stone-500">{l}</p>
            </div>
          ))}
        </div>
      </a>
      {open && (
        <Sheet full title="Your reading log" onClose={() => setOpen(false)}>
          <Stats session={session} summary={summary} activity={activity} books={books} {...stats} tab={statsTab} onTab={setStatsTab} />
        </Sheet>
      )}
    </div>
  )
}

export default function Library({ session, books, summary, activity, stats, tab: initialTab, onChange }) {
  const includeCrossPaper = useIncludeCrossPaperInFinishedBooks(session)
  const [tab, setTabState] = useState(STATUS.some((s) => s.id === initialTab) ? initialTab : 'reading')
  // The Library nav link (#/) keeps this page mounted: follow the URL back to Reading.
  useEffect(() => {
    const on = () => {
      const m = /^#\/library\/([\w-]+)$/.exec(location.hash)
      if (m || location.hash === '#/' || location.hash === '') setTabState(STATUS.some((s) => s.id === m?.[1]) ? m[1] : 'reading')
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  // In the URL (#/library/<tab>), so back from a book returns here. replaceState: switching
  // tabs adds no history entries.
  const setTab = (id) => {
    setTabState(id)
    history.replaceState(history.state, '', id === 'reading' ? '#/' : `#/library/${id}`)
  }
  useSwipeTabs(STATUS.map((s) => s.id), tab, setTab)
  const counts = Object.fromEntries(STATUS.map((s) => [s.id, books.filter((b) => b.status === s.id).length]))
  const finishedCount = countFinishedBooks(books, includeCrossPaper)
  const dateOf = tabDate(tab, activity)
  const shown = sortForTab(books.filter((b) => b.status === tab), tab, activity)
  // First book that looks like another synced copy of itself.
  // Only when the books change, not on every render.
  const dupe = useMemo(() => firstDuplicate(books), [books])
  // Totals count only books the library shows, as Stats does: metadata-less
  // syncs are hidden everywhere (unless Settings shows them), so they mustn't add a "finished" here (#18).
  const listed = new Set(books.map((b) => b.document))
  const read = (activity?.books ?? []).filter((b) => listed.has(b.document))

  return (
    <div className="relative isolate px-4 pt-6 pb-4 md:px-8 md:pt-6 lg:px-12">
      <div aria-hidden="true" className="grid-field grid-bleed pointer-events-none absolute top-0 -z-10 h-72 text-brand-500/15 [mask-image:linear-gradient(to_bottom,black_25%,transparent_95%)]" />
      {/* Desktop: title on the left, the stats slip clipped on at the right of the same row. */}
      <div className="md:flex md:items-end md:justify-between md:gap-8">
        <div className="min-w-0">
          <p className="mb-1 inline-block -rotate-1 pr-12 font-hand text-xl/7 text-brand-600 md:-rotate-2 md:text-2xl/8">{greeting()}</p>
          <h1 className="pr-12 font-display text-3xl font-semibold tracking-tight text-stone-900 md:pr-0 md:text-5xl">Your library</h1>
        </div>

        {(hasReadingTime(summary) || activity) && (
          <Glance session={session} books={books} summary={summary} activity={activity} stats={stats} counts={counts} finishedCount={finishedCount} read={read} />
        )}
      </div>

      {dupe && (
        <a href={`#/book/${dupe.document}`} className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 active:bg-brand-100">
          <Merge className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{dupe.title}</span> appears more than once. Merge the copies to keep progress together.
          </span>
          <ChevronRight className="size-4 shrink-0" />
        </a>
      )}

      {/* Folder tabs, as on Stats. */}
      <div className={`mt-6 md:mt-[26px] ${FOLDER_ROW}`}>
        <div className={`${FOLDERS} overflow-x-auto [scrollbar-width:none] max-md:auto-cols-max`}>
          {STATUS.map((s) => (
            <button key={s.id} type="button" aria-pressed={tab === s.id} onClick={() => setTab(s.id)} className={`gap-1.5 ${folderTab(tab === s.id)}`}>
              {s.label}{' '}
              <span className="text-xs font-semibold tabular-nums text-stone-500 md:border md:border-current md:px-1.5 md:py-px md:text-[0.6875rem] md:font-bold md:leading-none">{counts[s.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'reading' && shown.length > 0 && (
        <div className="mt-5 grid gap-7 md:gap-[18px] md:grid-cols-[repeat(auto-fill,minmax(420px,1fr))]">
          {shown.map((book, i) => <ReadingCard key={book.document} session={session} book={book} index={i} />)}
          <NextBookSlot />
        </div>
      )}

      <div className="mt-4">
        {tab !== 'reading' && shown.length > 0 && (
          <div className="relative mt-6 slip px-4 py-1.5 md:mt-8 md:px-6">
            <div className="relative">
              {shown.map((b, i) => (
                <Row key={b.document} session={session} book={b} no={i + 1} date={shortDate(dateOf(b))} onChange={onChange} />
              ))}
            </div>
          </div>
        )}
        {shown.length === 0 && <LibraryEmpty tab={tab} hasBooks={books.length > 0} />}
      </div>

    </div>
  )
}

// What each Library tab says when it's empty, and where to go instead.
const EMPTY = {
  reading: {
    note: 'Your shelf is waiting',
    title: 'Nothing in progress',
    body: 'Open a book on your CrossPoint and it shows up here as it syncs.',
    action: isApp ? ['#/browse', 'Find a book'] : null,
  },
  paused: {
    note: 'Taking a breather?',
    title: 'No paused books',
    body: 'Set a book aside from its page and it waits here until you pick it back up.',
  },
  finished: {
    note: 'The best part is ahead',
    title: 'No finished books yet',
    body: 'Books you finish land here, along with how long each one took.',
    action: ['#/stats', 'See your stats'],
  },
  dnf: {
    note: 'Life is too short',
    title: 'Nothing abandoned',
    body: 'Books you stop reading go here, guilt-free. Not every book is for everyone.',
  },
}

function LibraryEmpty({ tab, hasBooks }) {
  if (!hasBooks) {
    return (
      <EmptyState
        icon={BookOpen}
        note="Let's get reading"
        title="No books synced yet"
        action={isApp ? <EmptyAction href="#/send">Send a book to your reader</EmptyAction> : null}
      >
        Turn on CrossPoint Sync in your reader&apos;s settings and your books appear here as you read.
      </EmptyState>
    )
  }
  const e = EMPTY[tab]
  const status = STATUS.find((s) => s.id === tab)
  return (
    <EmptyState icon={status?.icon} note={e.note} title={e.title} action={e.action && <EmptyAction href={e.action[0]}>{e.action[1]}</EmptyAction>}>
      {e.body}
    </EmptyState>
  )
}
