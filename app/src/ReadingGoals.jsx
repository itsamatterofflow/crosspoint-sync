import { useEffect, useState } from 'react'
import { Check, PenLine } from 'lucide-react'
import { api, cached } from './api.js'
import { Card, Cover, SLIP_TAG, Slip, pct, useLoad } from './ui.jsx'

const TILTS = ['-rotate-[4deg]', 'rotate-[3deg]', '-rotate-[2deg]', 'rotate-[5deg]', '-rotate-[3deg]', 'rotate-[2deg]', '-rotate-[5deg]', 'rotate-[4deg]', '-rotate-1', 'rotate-[3deg]', '-rotate-[3deg]', 'rotate-1']
const MAX_SLOTS = 100
const finishedOn = (b) => new Date(b.finished_at * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// One slot per book of the goal: finished books as covers, the book you're furthest into
// filling up from the bottom, the rest as dashed outlines. Up to 24 slots sit in one row on
// wide screens (two on phones); bigger goals wrap into more rows.
function GoalShelf({ session, goal, finished, next }) {
  const slots = Math.min(Math.max(goal.target, goal.completed), MAX_SLOTS)
  const cols = Math.max(12, slots <= 24 ? slots : slots <= 60 ? Math.ceil(slots / 2) : Math.ceil(slots / 4))
  const gap = cols <= 12 ? 'gap-x-[18px] gap-y-3.5 md:gap-3.5' : cols <= 24 ? 'gap-2.5 md:gap-2' : 'gap-1.5 md:gap-[5px]'
  const lift = 'block transition motion-reduce:transition-none md:hover:-translate-y-0.5'
  return (
    <ol aria-label="Books toward your goal" style={{ '--cols': cols, '--half': Math.ceil(cols / 2) }}
      className={`grid min-w-0 flex-[1_1_100%] grid-cols-[repeat(var(--half),minmax(0,1fr))] md:flex-[3_1_400px] md:grid-cols-[repeat(var(--cols),minmax(0,1fr))] ${gap}`}>
      {Array.from({ length: slots }, (_, i) => {
        const tilt = TILTS[i % TILTS.length]
        // The server counts finishes; a count past the books here shows as plain spines.
        const book = i < goal.completed ? finished[i] : null
        let slot
        if (book) {
          const label = `Book ${i + 1}: ${book.title || book.filename || 'Untitled book'}, finished ${finishedOn(book)}`
          slot = (
            <a href={`#/book/${book.document}`} aria-label={label} title={label} className={`${lift} ${tilt}`}>
              <Cover session={session} book={book} tiny className="w-full rounded-[2px]!" />
            </a>
          )
        } else if (i < goal.completed) {
          slot = <span className={`block aspect-[2/3] rounded-[2px] bg-brand-500 ${tilt}`} />
        } else if (i === goal.completed && next) {
          const label = `Book ${i + 1}, up next: ${next.title || next.filename || 'Untitled book'}, ${pct(next.percentage)} read`
          slot = (
            <a href={`#/book/${next.document}`} aria-label={label} title={label} className={`${lift} relative aspect-[2/3] overflow-hidden rounded-[2px] border border-stone-400 bg-stone-100 ${tilt}`}>
              <span className="absolute inset-x-0 bottom-0 bg-brand-500" style={{ height: pct(next.percentage) }} />
            </a>
          )
        } else {
          slot = <span className={`block aspect-[2/3] rounded-[2px] border border-dashed border-stone-400 ${tilt}`} />
        }
        return <li key={i} aria-hidden={slot.type === 'span' || undefined}>{slot}</li>
      })}
    </ol>
  )
}

// finished: the books finished this year, oldest first. next: the book in progress that's furthest along.
export function ReadingGoalCard({ session, goals, finished = [], next = null }) {
  const year = new Date().getFullYear()
  const goal = goals?.goals?.find(g => g.year === year)
  if (!goal) return null
  const remaining = goal.target - goal.completed
  return (
    <Slip paper="bg-brand-50 ring-brand-200" className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4">
      <span aria-hidden="true" className="washi washi-diagonal absolute -top-3.5 left-1/2 h-[30px] w-[132px] -ml-[66px] -rotate-3 md:left-[45%] md:ml-0" />
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-2 md:max-w-[340px]">
        <div className="flex items-center gap-1.5">
          <h2 className={SLIP_TAG}>{year} reading goal</h2>
          <a href="#/settings/goals" aria-label="Edit reading goal" className="-my-3 grid size-11 place-items-center rounded-full text-stone-600 active:bg-stone-100 md:hover:bg-stone-100">
            <PenLine className="size-4" strokeWidth={2} />
          </a>
        </div>
        <p className="text-[2.375rem]/none font-bold text-stone-900 md:text-[2.75rem]/none">
          {goal.completed} <span className="text-[1.375rem] font-normal text-stone-600">of {goal.target} books</span>
        </p>
        {remaining <= 0 ? (
          <p className="flex items-center gap-1 text-[0.8125rem] font-medium text-brand-600"><Check className="size-3.5" strokeWidth={2.5} /> Goal reached</p>
        ) : (
          <p role="progressbar" aria-label={`${year} reading goal`} aria-valuemin={0} aria-valuemax={goal.target} aria-valuenow={goal.completed} aria-valuetext={`${goal.completed} of ${goal.target} books finished`} className="text-[0.8125rem] text-stone-700">
            {remaining} more {remaining === 1 ? 'book' : 'books'} to reach your goal
          </p>
        )}
      </div>
      <GoalShelf session={session} goal={goal} finished={finished} next={remaining > 0 ? next : null} />
    </Slip>
  )
}

export default function ReadingGoals({ session }) {
  // A keyed inner editor discards drafts and pending UI updates on account changes.
  return <GoalEditor key={JSON.stringify([session.server, session.username])} session={session} />
}

function GoalEditor({ session }) {
  const [loaded, error, reload] = useLoad(() => api.readingGoals(session), [session], undefined, () => cached.readingGoals(session))
  const [saved, setSaved] = useState(null)
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const data = saved ?? loaded
  const goal = data?.goals?.find(g => g.year === Number(year))
  useEffect(() => { setSaved(null) }, [loaded])
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') reload() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  })
  useEffect(() => {
    window.addEventListener('crosspoint-goals-changed', reload)
    return () => window.removeEventListener('crosspoint-goals-changed', reload)
  })
  // Saved when the field is left: a number sets the year's goal, an empty field removes it.
  const commit = async () => {
    if (draft === null) return
    const n = Number(draft)
    const remove = draft.trim() === ''
    if (remove ? !goal : !Number.isInteger(n) || n < 1 || n > 10000 || n === goal?.target) return setDraft(null)
    setBusy(true)
    setFailure('')
    try {
      setSaved(remove ? await api.removeReadingGoal(session, Number(year)) : await api.setReadingGoal(session, Number(year), n))
      setDraft(null)
    } catch (e) { setFailure(e.message) }
    finally { setBusy(false) }
  }
  const row = 'flex items-center gap-3 px-4 py-3 text-sm font-medium text-stone-800'
  const inputClass = 'h-9 w-20 rounded-lg bg-stone-100 px-3 text-right text-sm tabular-nums text-stone-900 outline-none focus:ring-2 focus:ring-brand-300 disabled:opacity-50'
  if (error && !data) return <Card className="mt-3 p-4"><p className="text-sm text-stone-500">{error.status === 404 ? 'This server does not support reading goals yet.' : `Could not load reading goals: ${error.message}`}</p><button className="mt-2 min-h-11 text-sm font-semibold text-brand-600" onClick={reload}>Retry</button></Card>
  if (!data) return <p className="mt-3 text-sm text-stone-500">Loading reading goals…</p>
  return (
    <Card className="mt-3 divide-y divide-stone-100">
      <label className={row}>
        <span className="flex-1">Set a reading goal</span>
        <input aria-label="Books to finish" type="number" inputMode="numeric" min="1" max="10000" step="1" placeholder="Books" value={draft ?? goal?.target ?? ''} disabled={busy} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className={inputClass} />
      </label>
      <label className={row}>
        <span className="flex-1">Year</span>
        <input aria-label="Goal year" type="number" min="2000" max="9999" step="1" value={year} disabled={busy} onChange={e => { setYear(e.target.value); setDraft(null); setFailure('') }} className={inputClass} />
      </label>
      {(goal || failure || error) && (
        <div className="space-y-1 px-4 py-3 text-sm text-stone-500">
          {goal && <p>{goal.completed} of {goal.target} books finished</p>}
          {failure && <p role="alert" className="text-red-600">Could not save your change: {failure}</p>}
          {error && <p role="status">Showing saved goals. Refresh when you are back online.</p>}
        </div>
      )}
    </Card>
  )
}
