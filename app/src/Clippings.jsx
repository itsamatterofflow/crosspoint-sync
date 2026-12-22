import { useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Calendar, ChevronsUpDown, Copy, FileDown, MessageSquareQuote, Pencil, Search } from 'lucide-react'
import { api, cached, isApp } from './api.js'
import { saveFile } from './shareCard.js'
import { crossPaperCredit } from './crossPaperAttribution.js'
import { ClipMenu, ClipShare, DeleteClip, hold, textWidth } from './Book.jsx'
import ClippingNoteEditor from './ClippingNoteEditor.jsx'
import { ActionSheet, Cover, EmptyState, ErrorNote, ShareIcon, Spinner, useLoad, useSwipeTabs } from './ui.jsx'

const date = (unix) => unix && new Date(unix * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

// Same clipping all day, a different one tomorrow.
function ofTheDay(items) {
  const d = new Date()
  const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()
  return items[(seed * 2654435761) % items.length]
}

function markdown(groups) {
  return groups
    .map(({ book, clips }) =>
      [
        `## ${bookName(book)}${book.author ? ` by ${book.author}` : ''}`,
        ...clips.map((c) => [`> ${c.text.replace(/\n/g, '\n> ')}`, c.chapter ? `\n*${c.chapter}*` : '', c.source ? `\n${crossPaperCredit(c.source)}` : '', c.note ? `\n${c.note}` : ''].join('')),
      ].join('\n\n')
    )
    .join('\n\n---\n\n')
}

const bookName = (book) => book.title || book.filename || 'Untitled book'

// Phones show one book at a time, picked from tabs (below Tailwind's md breakpoint).
const phoneQuery = window.matchMedia('(max-width: 767px)')
function usePhone() {
  const [phone, setPhone] = useState(phoneQuery.matches)
  useEffect(() => {
    const on = () => setPhone(phoneQuery.matches)
    phoneQuery.addEventListener('change', on)
    return () => phoneQuery.removeEventListener('change', on)
  }, [])
  return phone
}

// Past this many books the tabs scroll, and a picker jumps to any of them.
const TAB_LIMIT = 6

// Book tabs for phones: every book with clippings, scrolling sideways, with the native picker after six.
function BookTabs({ books, counts, current, onSelect }) {
  const strip = useRef(null)
  useEffect(() => {
    const tab = strip.current?.querySelector('[aria-selected="true"]')
    tab?.scrollIntoView?.({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' })
  }, [current])
  return (
    <div className="mt-4 flex items-end gap-1 border-b border-stone-200">
      <div ref={strip} role="tablist" aria-label="Books" className={`-ml-4 flex min-w-0 flex-1 gap-5 overflow-x-auto pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${counts.size > TAB_LIMIT ? 'pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)]' : '-mr-4 pr-4'}`}>
        {[...counts].map(([doc, n]) => {
          const selected = doc === current
          return (
            <button
              key={doc}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-label={`${bookName(books.get(doc))}, ${n} ${n === 1 ? 'clipping' : 'clippings'}`}
              onClick={() => onSelect(doc)}
              className={`-mb-px flex min-h-11 max-w-[11rem] shrink-0 items-center gap-1.5 border-b-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 ${selected ? 'border-brand-500 text-stone-900' : 'border-transparent text-stone-500'}`}
            >
              <span className="truncate">{bookName(books.get(doc))}</span>
              <span className="shrink-0 text-xs font-medium text-stone-500">{n}</span>
            </button>
          )
        })}
      </div>
      {counts.size > TAB_LIMIT && (
        <div className="relative -mr-2 mb-px grid size-11 shrink-0 place-items-center rounded-full text-stone-600 focus-within:ring-2 focus-within:ring-brand-500/60">
          <ChevronsUpDown aria-hidden="true" className="size-5" strokeWidth={1.75} />
          {/* The native picker, invisible on top of the icon. */}
          <select aria-label={`Choose a book (${counts.size} books)`} value={current} onChange={(e) => onSelect(e.target.value)} className="absolute inset-0 w-full cursor-pointer text-base opacity-0">
            {[...counts].map(([doc, n]) => (
              <option key={doc} value={doc}>{bookName(books.get(doc))} ({n})</option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}

// Long titles get smaller on a phone, as on the book page.
function headingSize(title) {
  const width = textWidth(title)
  return `${width > 60 ? 'text-base/tight' : width > 32 ? 'text-lg/tight' : 'text-xl/tight'} md:text-[1.625rem]/[1.15]`
}

// A note this long reads better under the quote than squeezed into the margin.
const SHORT_NOTE = 90
const stop = (event) => event.stopPropagation()

// Steady widths for the greeked page lines around a clipping, picked from its id.
function greekWidths(id) {
  let h = 2166136261
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const pick = (n) => ((h >>> (n * 7)) % 100) / 100
  return [70 + pick(0) * 28, 80 + pick(1) * 18, 35 + pick(2) * 40].map((w) => `${Math.round(w)}%`)
}

function Arrow({ big, dashed }) {
  return big ? (
    <svg aria-hidden="true" width="40" height="24" viewBox="0 0 40 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="shrink-0 text-brand-700"><path d="M38 4C26 4 14 8 4 18M4 18l2-7M4 18l7-1" /></svg>
  ) : (
    <svg aria-hidden="true" width="30" height="18" viewBox="0 0 30 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={dashed ? '3 3' : undefined} className={`shrink-0 ${dashed ? 'text-stone-300' : 'text-brand-700'}`}><path d="M28 3C20 3 11 6 3 14M3 14l1.5-5.5M3 14l5.5-.8" /></svg>
  )
}

const tagButton = 'tag-card inline-flex min-h-11 items-center gap-1.5 px-2.5 pt-3.5 pb-1.5 text-xs font-bold text-brand-700 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'
// Desktop shows the hanging tags on hover or focus; touch screens always show them.
const reveal = '[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 motion-safe:transition-opacity'

// A clipping as a torn-out leaf: the quote highlighted among greeked lines, the
// note handwritten in the margin, and Share / note tags hanging off the edge.
function Clip({ session, clip, book, onShare, onDelete, onSaved, daily, tilt = 0, onMicroblog, sending }) {
  const [editing, setEditing] = useState(null)
  const close = () => setEditing((current) => current === editing ? null : current)
  const note = clip.note
  const long = note && note.length > SHORT_NOTE
  const [w1, w2, w3] = greekWidths(clip.id)
  const credit = clip.source ? crossPaperCredit(clip.source) : clip.chapter
  return (
    <article
      aria-label={daily ? 'Clipping of the day' : undefined}
      style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}
      className={`group relative grid border border-stone-300 bg-surface shadow-[0_2px_6px_rgb(40_30_10/0.08)] pointer-coarse:select-none [-webkit-touch-callout:none] ${long ? 'grid-cols-1' : daily ? 'grid-cols-[minmax(0,1fr)_96px] md:grid-cols-[minmax(0,1fr)_170px]' : 'grid-cols-[minmax(0,1fr)_96px] md:grid-cols-[minmax(0,1fr)_132px]'} ${daily ? 'mb-5 -rotate-[0.3deg] md:mt-10 md:mb-0' : 'mt-5 mb-2 md:mt-[34px] md:mb-0'}`}
      {...hold(() => onDelete(clip))}
    >
      {daily && (
        <div className="absolute right-2.5 -bottom-[22px] z-10 md:-top-2 md:right-auto md:bottom-auto md:left-[calc(100%-85px)] md:-translate-x-1/2">
          <p className="tag-card rotate-[4deg] px-4.5 pt-3.5 pb-2 text-sm font-bold whitespace-nowrap text-brand-700 max-md:before:hidden md:px-4">
            <span aria-hidden="true" className="tape-scallop absolute -top-2 left-1/2 -ml-7 h-4 w-14 -rotate-[4deg] md:hidden" />
            Clipping of the day
          </p>
        </div>
      )}
      <div className={`absolute z-10 flex items-start gap-2 ${reveal} ${daily ? 'left-3 -bottom-[22px] md:-top-2 md:right-[196px] md:bottom-auto md:left-auto' : 'right-3 -bottom-3 md:-top-2 md:right-[22px] md:bottom-auto'}`}>
        <button type="button" onPointerDown={stop} onClick={() => onShare(clip)} className={`${tagButton} -rotate-3`}>
          <ShareIcon className="size-3.5" />Share
        </button>
        {!editing && (
          <button type="button" onPointerDown={stop} onClick={() => setEditing({})} className={`${tagButton} ${daily ? 'rotate-[5deg]' : 'rotate-[4deg]'}`}>
            <Pencil aria-hidden="true" className="size-3.5" strokeWidth={1.75} />{note ? 'Edit note' : 'Add a note'}
          </button>
        )}
      </div>

      {daily && (
        <a href={`#/book/${book.document}`} className="col-span-full flex items-center gap-2.5 border-b border-stone-100 bg-stone-50 px-4 py-3.5 text-left md:px-[30px] md:py-4">
          <Cover session={session} book={book} small className="w-[22px] shrink-0" />
          <div className="min-w-0 font-serif">
            <p className="text-[15px] font-medium text-stone-900">{bookName(book)}</p>
            {book.author && <p className="truncate text-[13px] text-stone-500">{book.author}</p>}
          </div>
        </a>
      )}

      <div className={`min-w-0 text-left ${daily ? 'px-4 pt-3.5 pb-4 md:px-[30px] md:pt-[22px] md:pb-[30px]' : 'px-3.5 pt-4 pb-[18px] md:px-5 md:pt-[18px] md:pb-5'}`}>
        <div className={`flex items-center justify-between gap-2 pb-1.5 font-serif text-stone-500 ${daily ? 'mb-3.5 text-[13px]' : 'mb-2 text-xs'}`}>
          {credit ? <span className="flex min-w-0 items-center gap-1.5"><Bookmark aria-hidden="true" className="size-3 shrink-0" strokeWidth={1.75} /><span className="min-w-0 text-pretty">{credit}</span></span> : <span />}
          <span className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            {clip.created_at && <><Calendar aria-hidden="true" className="size-3" strokeWidth={1.75} />{date(clip.created_at)}</>}
            <span className="-my-2 font-sans"><ClipMenu onDelete={() => onDelete(clip)} /></span>
          </span>
        </div>
        <div aria-hidden="true" className="greek" style={{ width: daily ? '96%' : w1 }} />
        {daily && <div aria-hidden="true" className="greek w-[88%]" />}
        <blockquote className={`font-serif text-stone-900 ${daily ? 'my-3.5 text-[26px]/[1.3] font-medium md:text-[34px]/[1.3]' : 'my-2 text-base/[1.55]'}`}>
          <span className="highlight">{clip.text}</span>
        </blockquote>
        <div aria-hidden="true" className="greek" style={{ width: daily ? '92%' : w2 }} />
        <div aria-hidden="true" className="greek" style={{ width: daily ? '61%' : w3 }} />
        {onMicroblog && (
          <button type="button" disabled={sending} onPointerDown={stop} onClick={() => onMicroblog(clip)} className="mt-2 -mb-3 -ml-2 min-h-11 rounded-full px-2 font-sans text-sm font-medium text-brand-600 disabled:opacity-50">
            Add clipping to Micro.blog
          </button>
        )}
      </div>

      {!long && (
        <div className={`flex flex-col gap-1 border-l border-stone-100 ${daily ? 'items-center px-2 pt-5 pb-4 text-center md:px-4 md:pt-11 md:pb-5' : 'px-2 pt-[18px] pb-3.5 md:px-3 md:pt-11'}`}>
          {note ? (
            <>
              <Arrow big={daily} />
              <p className={`block font-hand break-words whitespace-pre-wrap text-brand-700 ${daily ? '-rotate-4 text-[19px]/[1.2] md:text-2xl/[1.2]' : '-rotate-3 text-[15px]/[1.25]'}`}>{note}</p>
            </>
          ) : (
            <>
              <Arrow dashed />
              {/* A bigger target for the Add a note tag; the tag is the one in the tab order. */}
              {!editing && (
                <button type="button" aria-hidden="true" tabIndex={-1} onPointerDown={stop} onClick={() => setEditing({})} className="note-slip flex min-h-[84px] w-full -rotate-2 flex-col items-start gap-1.5 px-2.5 py-2 text-left font-hand text-sm/tight text-stone-500 hover:rotate-0 hover:text-brand-700 motion-safe:transition-transform">
                  <Pencil className="size-4" strokeWidth={1.5} />Your thoughts here…
                </button>
              )}
            </>
          )}
        </div>
      )}

      {long && !editing && (
        <div className="col-span-full flex items-start gap-2 border-t border-stone-100 px-4 pt-3 pb-5 text-left md:px-5">
          <Arrow />
          <p className="min-w-0 flex-1 -rotate-1 font-hand text-[15px]/[1.35] break-words whitespace-pre-wrap text-brand-700 md:text-base/[1.35]">{note}</p>
        </div>
      )}

      {editing && (
        <div className="col-span-full">
          <ClippingNoteEditor session={session} clip={clip} onClose={close} onDone={(saved) => {
            onSaved(clip, saved)
            close()
          }} />
        </div>
      )}
    </article>
  )
}

export default function Clippings({ session, books }) {
  const [items, error, reload, , , , updateMemo] = useLoad(() => api.allClippings(session, books), [session, books], `clippings:${session.username}`, () => cached.clippings(session), { retries: 2 })
  const [connectors] = useLoad(() => api.connectors(session).then((r) => r.connectors), [session], `clipping-connectors:${session.username}`)
  const microblog = connectors?.some((c) => c.id === 'microblog' && c.linked)
  const [postData, postError, reloadPosts] = useLoad(() => microblog ? api.microblogClippingPosts(session) : Promise.resolve({ items: [] }), [session, microblog])
  const [recreating, setRecreating] = useState(null)
  const [query, setQuery] = useState('')
  const [picked, setOnly] = useState(null) // document
  const [sharing, setSharing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [note, setNote] = useState(null)
  const [sending, setSending] = useState(false)
  const pending = useRef(false)
  const [sendError, setSendError] = useState(null)
  const byDoc = useMemo(() => new Map(books.map((b) => [b.document, b])), [books])
  const phone = usePhone()
  const missingPosts = microblog ? (postData?.items || []).filter((post) => post.missing && byDoc.has(post.document)) : []

  // Only clippings of books the library shows (metadata-less ones are hidden everywhere unless Settings shows them).
  const all = (items ?? []).filter((c) => byDoc.has(c.document))
  const counts = all.reduce((m, c) => m.set(c.document, (m.get(c.document) ?? 0) + 1), new Map())
  // The filter ends with the book's last clipping. Phones always show one book: the first, until another is picked.
  const tabbed = phone && counts.size > 1
  const only = counts.has(picked) ? picked : tabbed ? counts.keys().next().value : null
  useSwipeTabs(tabbed ? [...counts.keys()] : [], only, setOnly)
  const q = query.trim().toLowerCase()
  const matches = all.filter((c) => {
    if (only && c.document !== only) return false
    // Search the clipped text only; the picker filters by book.
    return !q || [c.text, c.note].some((s) => s?.toLowerCase().includes(q))
  })
  const groups = [...new Set(matches.map((c) => c.document))].map((doc) => ({ book: byDoc.get(doc), clips: matches.filter((c) => c.document === doc) }))
  const daily = all.length ? ofTheDay(all) : null
  // Leaves lean left and right in turn down the page.
  const tilts = new Map(groups.flatMap((g) => g.clips).map((c, i) => [c, i % 2 ? 0.3 : -0.35]))

  async function addToMicroblog(clip) {
    if (pending.current) return
    pending.current = true
    setSending(true)
    setNote(null)
    setSendError(null)
    try {
      const result = await api.addMicroblogClipping(session, clip.document, clip.id)
      setNote(result.waiting_for_match
        ? 'Clipping saved for Micro.blog. Match this book in Settings; it will be included on the next sync.'
        : result.queued ? 'Clipping selected for the book’s Micro.blog post. The update is queued.'
          : 'Clipping is selected for the book’s Micro.blog post.')
    } catch (error) {
      setSendError(error.message || 'Could not add this clipping to Micro.blog.')
    } finally {
      pending.current = false
      setSending(false)
    }
  }

  async function exportMd(save, e) {
    // A <details> menu stays open until toggled; close it so the note shows.
    e.currentTarget.closest('details').open = false
    const md = `# Clippings\n\n${markdown(groups)}\n`
    if (save) {
      await saveFile(new Blob([md], { type: 'text/markdown' }), 'CrossPoint clippings.md')
      setNote(/iphone|ipad/i.test(navigator.userAgent) ? 'Saved in the Files app: On My iPhone › CrossPoint Sync.' : 'Saved to your Downloads folder.')
    } else {
      await navigator.clipboard.writeText(md)
      setNote(`Copied ${matches.length} clipping${matches.length === 1 ? '' : 's'} as Markdown.`)
    }
  }

  function savedNote(clip, saved) {
    const newer = (item) => item.id === clip.id && (item.revision ?? 0) <= (saved.revision ?? 0)
    updateMemo?.(`clippings:${session.username}`, (current) => current?.map((item) => newer(item) && item.document === clip.document ? { ...item, ...saved } : item))
    updateMemo?.(`clips:${clip.document}`, (current) => current?.map((item) => newer(item) ? { ...item, ...saved } : item))
  }

  return (
    <div className="relative isolate">
      <div aria-hidden="true" className="grid-field grid-bleed pointer-events-none absolute top-0 -z-10 h-72 text-brand-500/15 [mask-image:linear-gradient(to_bottom,black_25%,transparent_95%)]" />
      <div className="overflow-x-clip px-4 pt-6 pb-4 md:px-8 md:pt-6 lg:px-12">
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-stone-900 md:mt-0 md:text-5xl">Clippings</h1>
      {sendError && <p role="alert" className="mt-3 text-sm text-red-600">{sendError}</p>}
      {postError && microblog && <p role="alert" className="mt-3 text-sm text-red-600">Could not load Micro.blog post status: {postError.message}</p>}
      {note && <p role="status" className="mt-2 text-sm text-stone-600">{note}</p>}
      {missingPosts.length > 0 && <section aria-label="Paused Micro.blog posts" className="mt-6 rounded-xl bg-surface p-4 ring-1 ring-stone-200">
        <h2 className="font-medium text-stone-900">Micro.blog publishing paused</h2>
        {missingPosts.map((post) => {
          const book = byDoc.get(post.document)
          return <div key={post.document} className="mt-3 text-sm">
            <a href={`#/book/${post.document}`} className="font-medium text-stone-900">{bookName(book)}</a>
            {book.author && <p className="text-stone-500">{book.author}</p>}
            <p className="mt-1 text-stone-600">The Micro.blog post was deleted. Clippings are retained while publishing is paused.</p>
            <button type="button" onClick={() => setRecreating(post)} className="min-h-11 font-medium text-brand-600">Recreate clippings post</button>
          </div>
        })}
      </section>}

      {error && !items ? (
        <ErrorNote error={error} />
      ) : !items ? (
        <Spinner />
      ) : all.length === 0 ? (
        <div className="mt-6 md:max-w-2xl">
          <EmptyState icon={MessageSquareQuote} note="Clean margins, for now" title="No clippings yet">
            Clippings saved on your reader land here, ready to search and share.
          </EmptyState>
        </div>
      ) : (
        <>
          {daily && !q && (!only || tabbed) && (
            <section aria-label="Clipping of the day" className="mt-6 mb-10 md:mt-4 md:mb-8">
              <Clip key={`${daily.document}:${daily.id}`} session={session} clip={daily} book={byDoc.get(daily.document)} onShare={setSharing} onDelete={setDeleting} onSaved={savedNote} daily onMicroblog={microblog ? addToMicroblog : null} sending={sending} />
            </section>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-3.5 left-4 size-5 text-stone-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search clippings"
                placeholder="Search clippings"
                enterKeyHint="search"
                className="h-12 w-full rounded-xl bg-surface pr-4 pl-12 text-base text-stone-900 ring-1 ring-stone-950/10 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500/60"
              />
            </div>
            <details className="relative shrink-0">
              <summary aria-label="Export clippings" title="Export clippings" className="grid size-11 cursor-pointer list-none place-items-center rounded-full text-stone-600 hover:bg-stone-100 active:bg-stone-200 [&::-webkit-details-marker]:hidden">
                <FileDown aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </summary>
              <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl bg-surface p-2 shadow-lg ring-1 ring-stone-950/10">
                <button onClick={(e) => exportMd(false, e)} className="flex h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-stone-700 hover:bg-stone-100">
                  <Copy className="size-4" /> Copy Markdown
                </button>
                {isApp && (
                  <button onClick={(e) => exportMd(true, e)} className="flex h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-stone-700 hover:bg-stone-100">
                    <FileDown className="size-4" /> Save .md
                  </button>
                )}
              </div>
            </details>
          </div>

          {tabbed && <BookTabs books={byDoc} counts={counts} current={only} onSelect={setOnly} />}
          {counts.size > 1 && !tabbed && (
            <div className="mt-2 flex h-11 items-center justify-between text-sm font-medium">
              <div className="relative flex h-full items-center gap-1.5 rounded-lg text-stone-700 focus-within:ring-2 focus-within:ring-brand-500/60">
                {only ? `1 of ${counts.size} books` : `All ${counts.size} books`}
                <ChevronsUpDown aria-hidden="true" className="size-4 text-stone-500" />
                {/* The native picker, invisible on top of the text. */}
                <select aria-label="Filter clippings by book" value={only ?? ''} onChange={(e) => setOnly(e.target.value || null)} className="absolute inset-0 w-full cursor-pointer text-base opacity-0">
                  <option value="">All books ({all.length})</option>
                  {[...counts].map(([doc, n]) => (
                    <option key={doc} value={doc}>{bookName(byDoc.get(doc))} ({n})</option>
                  ))}
                </select>
              </div>
              {only && <button type="button" onClick={() => setOnly(null)} className="h-full text-brand-600">Show all books</button>}
            </div>
          )}
          {groups.length === 0 && (
            <EmptyState compact icon={Search} title="No clippings match">
              {tabbed ? 'Try another word, or another book.' : 'Try another word, or clear the book filter.'}
            </EmptyState>
          )}
          {groups.map(({ book, clips }, i) => (
            <section key={book.document} className={i ? 'mt-10 md:mt-12' : counts.size < 2 ? 'mt-8' : tabbed ? 'mt-5' : 'mt-4'}>
              <a href={`#/book/${book.document}`} className="flex items-center gap-3 border-b border-stone-300 pb-1">
                <Cover session={session} book={book} small className="w-[26px] shrink-0" />
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h2 className={`font-serif font-medium break-words text-pretty text-stone-900 ${headingSize(bookName(book))}`}>{bookName(book)}</h2>
                  {book.author && <span aria-hidden="true" className="hidden text-stone-400 md:inline">•</span>}
                  {book.author && <p className="text-sm text-stone-500">{book.author}</p>}
                </div>
                <span className="shrink-0 text-[11px] font-bold tracking-[0.02em] text-stone-500">{clips.length} {clips.length === 1 ? 'clipping' : 'clippings'}</span>
              </a>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] items-start gap-x-7">
                {clips.map((c) => (
                  <Clip key={c.id} session={session} clip={c} book={book} tilt={tilts.get(c) ?? 0} onShare={setSharing} onDelete={setDeleting} onSaved={savedNote} onMicroblog={microblog ? addToMicroblog : null} sending={sending} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {recreating && <RecreateClippingsPost session={session} post={recreating} onClose={() => setRecreating(null)} onDone={() => {
        reloadPosts()
        setNote('Replacement clippings post queued for Micro.blog.')
      }} />}
      {sharing && <ClipShare session={session} book={byDoc.get(sharing.document)} clip={sharing} onClose={() => setSharing(null)} />}
      {deleting && (
        <DeleteClip
          session={session}
          clip={deleting}
          document={deleting.document}
          onDone={() => {
            setDeleting(null)
            reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      </div>
    </div>
  )
}

function RecreateClippingsPost({ session, post, onClose, onDone }) {
  const [blogs, error, reload] = useLoad(() => api.microblogDestinations(session), [session])
  const [target, setTarget] = useState('original')
  const [busy, setBusy] = useState(false)
  const currentBlog = blogs?.items?.find((b) => b.uid === blogs.selected)
  const original = post.destination || post.url
  return (
    <ActionSheet title="Recreate clippings post?" actionLabel="Recreate post" pendingLabel="Queuing…" onClose={onClose} onConfirm={async () => {
      setBusy(true)
      try {
        await api.recreateMicroblogPost(session, post.document, target)
        onDone()
      } finally { setBusy(false) }
    }}>
      This republishes this book’s collected clippings. Future clippings for this book will update the replacement on the chosen blog.
      <label className="mt-3 flex items-start gap-2">
        <input type="radio" name="recreate-blog" value="original" checked={target === 'original'} disabled={busy} onChange={() => setTarget('original')} className="mt-1" />
        <span className="break-all">Previous blog: {original}</span>
      </label>
      {currentBlog?.uid !== post.destination && <label className="mt-3 flex items-start gap-2">
        <input type="radio" name="recreate-blog" value="current" checked={target === 'current'} disabled={busy || !currentBlog} onChange={() => setTarget('current')} className="mt-1" />
        <span className="break-all">Current clippings blog: {currentBlog ? `${currentBlog.name} (${currentBlog.uid})` : blogs ? 'Choose an available blog in Settings first.' : 'Loading…'}</span>
      </label>}
      {currentBlog?.uid === post.destination && <span className="mt-3 block">The current clippings blog is also the previous blog.</span>}
      {error && <span className="mt-3 block">Could not load the current clippings blog. <button type="button" onClick={reload} className="font-medium text-brand-600">Retry</button></span>}
    </ActionSheet>
  )
}
