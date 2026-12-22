// Design system reference page (dev only): http://localhost:1420/design-system.html
// Styles come from the real index.css. Components marked LIVE are imported from ui.jsx, so
// they change when the source changes. Components marked COPY only exist inline in a screen.
// Their class strings are copied exactly from the file:line shown next to them. Change the
// source first, then update the copy here.
import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/zalando-sans'
import '@fontsource/lora/400.css'
import '@fontsource/lora/400-italic.css'
import '@fontsource/lora/600.css'
import '@fontsource/balsamiq-sans/400.css'
import '@fontsource/geist-mono/400.css'
import '@fontsource/geist-mono/500.css'
import './index.css'
import {
  ArrowLeft, ChartColumn, ChevronLeft, ChevronRight, CloudOff, Copy, Eye, LibraryBig, ListChecks, Loader2, Lock, Merge, MessageSquareQuote,
  Monitor, Moon, MoreHorizontal, Newspaper, RefreshCw, Search, Server, Settings as SettingsIcon, Star, Sun, Trash2, User, Inbox, BookOpen, Pencil,
} from 'lucide-react'
import {
  ActionSheet, Bone, Card, Cover, EmptyAction, EmptyState, ErrorNote, Eyebrow, LogoLoader, PageSkeleton, ProgressBar,
  RefreshPill, Sheet, Spinner, STATUS, Tabs, Toaster, Toggle, ViaHardcover, arrowButton, notify,
} from './ui.jsx'
import { useTheme } from './theme.js'

if (!('__TAURI_INTERNALS__' in window)) document.documentElement.classList.add('in-browser')

// ---- Page scaffolding (not part of the design system) ------------------------------

const SECTIONS = [
  ['colors', 'Colors'], ['type', 'Typography'], ['shape', 'Radius & texture'], ['buttons', 'Buttons'],
  ['inputs', 'Inputs'], ['controls', 'Controls'], ['cards', 'Cards & lists'], ['badges', 'Badges'],
  ['feedback', 'Feedback & loading'], ['empty', 'Empty states'], ['dialogs', 'Dialogs & menus'], ['nav', 'Navigation'],
]

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-stone-200 pt-10 pb-6">
      <h2 className="font-display text-3xl font-semibold tracking-tight text-stone-900">{title}</h2>
      <div className="mt-6 grid gap-6">{children}</div>
    </section>
  )
}

// One specimen: what it is, where it lives, the exact classes, and a rendered sample.
function Spec({ name, source, live = false, code, children, wide = false, note }) {
  return (
    <div className="rounded-xl bg-surface ring-1 ring-stone-950/5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-stone-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-stone-900">{name}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[0.65rem] font-semibold ${live ? 'bg-brand-50 text-brand-700' : 'bg-stone-100 text-stone-600'}`}>
          {live ? 'LIVE' : 'COPY'}
        </span>
        <span className="font-mono text-xs text-stone-500">{source}</span>
      </div>
      <div className={`px-4 py-5 ${wide ? '' : 'flex flex-wrap items-center gap-4'}`}>{children}</div>
      {note && <p className="px-4 pb-3 text-xs/5 text-stone-500">{note}</p>}
      {code && (
        <div className="space-y-1 border-t border-stone-100 bg-stone-50 px-4 py-3">
          {[].concat(code).map((c) => (
            <code key={c} className="block font-mono text-[0.7rem]/5 break-all text-stone-600 select-all">{c}</code>
          ))}
        </div>
      )}
    </div>
  )
}

// Contains `position: fixed` children so shell pieces render in place.
function Frame({ className = 'h-64', children }) {
  return <div className={`relative w-full overflow-hidden rounded-xl bg-stone-50 ring-1 ring-stone-950/10 [transform:translateZ(0)] ${className}`}>{children}</div>
}

// Any CSS colour (rgb, oklch, color-mix…) to hex, via a 1px canvas.
const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
const toHex = (css) => {
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = css
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  const hex = '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')
  return a < 255 ? `${hex} @ ${(a / 255).toFixed(2)}` : hex
}

// Reads the colour the browser actually painted, so the label follows index.css and the theme.
function Swatch({ cls, name, theme }) {
  const ref = useRef(null)
  const [value, setValue] = useState('')
  useEffect(() => {
    const read = () => ref.current && setValue(toHex(getComputedStyle(ref.current).backgroundColor))
    read()
    const t = setTimeout(read, 50)
    return () => clearTimeout(t)
  }, [theme])
  return (
    <div className="min-w-0">
      <div ref={ref} className={`h-14 rounded-lg ring-1 ring-stone-950/10 ${cls}`} />
      <p className="mt-1.5 truncate text-xs font-semibold text-stone-800">{name}</p>
      <p className="truncate font-mono text-[0.65rem] text-stone-500">{value}</p>
    </div>
  )
}

// Tailwind only generates classes it can find written out in full, so each swatch is spelled out.
const PALETTES = [
  ['Stone (paper & olive neutrals)', [
    ['bg-stone-50', '50'], ['bg-stone-100', '100'], ['bg-stone-200', '200'], ['bg-stone-300', '300'], ['bg-stone-400', '400'], ['bg-stone-500', '500'],
    ['bg-stone-600', '600'], ['bg-stone-700', '700'], ['bg-stone-800', '800'], ['bg-stone-900', '900'], ['bg-stone-950', '950'],
  ]],
  ['Brand (forest green, the single accent)', [
    ['bg-brand-50', '50'], ['bg-brand-100', '100'], ['bg-brand-200', '200'], ['bg-brand-300', '300'], ['bg-brand-400', '400'], ['bg-brand-500', '500'],
    ['bg-brand-600', '600'], ['bg-brand-700', '700'], ['bg-brand-800', '800'], ['bg-brand-900', '900'], ['bg-brand-950', '950'],
  ]],
  ['Surfaces', [['bg-surface', 'surface'], ['bg-raised', 'raised'], ['bg-cover', 'cover']]],
  ['Status & extras', [
    ['bg-red-50', 'red-50'], ['bg-red-500', 'red-500'], ['bg-red-600', 'red-600'], ['bg-red-700', 'red-700'],
    ['bg-amber-500', 'amber-500'], ['bg-amber-700', 'amber-700'], ['bg-royalty', 'royalty'], ['bg-royalty-dark', 'royalty-dark'],
  ]],
]

// ---- Copied class strings (source of truth is the file:line in each Spec) ------------

const C = {
  // Buttons
  primaryXL: 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 text-base font-semibold text-white shadow-sm transition active:scale-[0.98] active:bg-brand-600 disabled:opacity-60',
  primaryLG: 'mt-5 h-12 w-full rounded-xl bg-brand-500 text-base font-semibold text-white active:bg-brand-600 disabled:opacity-60',
  dangerLG: 'h-12 rounded-xl text-base font-semibold text-white disabled:opacity-60 bg-red-600 active:bg-red-700',
  primaryMD: 'flex h-11 w-full items-center justify-center rounded-xl bg-brand-500 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-50',
  primaryInline: 'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-50 md:hover:bg-brand-600',
  pillCta: 'mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-500 px-3.5 text-xs font-semibold text-white transition active:scale-[0.98]',
  secondaryLG: 'h-12 w-full rounded-2xl bg-surface text-sm font-semibold text-stone-700 ring-1 ring-stone-950/10 active:bg-stone-100',
  cancelLG: 'h-12 rounded-xl bg-surface text-base font-semibold text-stone-700 ring-1 ring-stone-950/10 active:bg-stone-100 disabled:opacity-60',
  tonal: 'flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-stone-100 text-sm font-semibold text-stone-800 active:bg-stone-200 disabled:opacity-50',
  tonalTall: 'min-h-11 rounded-xl bg-stone-100 px-4 text-sm font-semibold text-stone-800 disabled:opacity-50',
  outlinePill: 'h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold text-brand-600 ring-1 ring-brand-200 active:bg-brand-50',
  ghost: 'h-9 rounded-full px-3 text-sm font-medium text-brand-600 active:bg-stone-100 md:hover:bg-stone-100',
  ghostDanger: 'h-9 rounded-full px-3 text-sm font-medium text-red-600 active:bg-stone-100 md:hover:bg-stone-100',
  textLink: 'font-semibold text-brand-600',
  textLinkSm: 'text-xs font-medium text-brand-600',
  iconHeader: 'native-hide grid size-11 place-items-center rounded-full text-stone-600 transition active:bg-stone-200/70 md:hover:bg-stone-100',
  iconBrand: 'grid size-11 place-items-center rounded-full text-brand-600 active:bg-stone-100',
  iconRow: 'grid size-9 place-items-center rounded-full text-stone-500 active:bg-stone-100 md:hover:bg-stone-100',
  iconDelete: 'grid size-11 shrink-0 place-items-center rounded-full text-stone-500 active:bg-stone-100 disabled:opacity-50',
  backLink: 'native-hide -ml-2 flex h-11 items-center gap-1.5 rounded-full pr-4 pl-2 text-lg font-semibold text-brand-600 transition active:bg-stone-200/70 md:hover:bg-stone-100',
  backIcon: 'native-hide grid size-11 shrink-0 place-items-center rounded-full text-brand-600 transition active:bg-stone-200/70 md:hidden',
  rate: 'relative z-10 inline-flex h-8 shrink-0 items-center gap-1 self-center rounded-full text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-brand-500/60 md:self-start border border-stone-200 bg-surface/60 px-3 text-stone-600 active:bg-stone-100 md:hover:border-stone-300',
  // Inputs
  fieldWrap: 'flex h-14 items-center gap-3 rounded-2xl bg-surface px-4 ring-1 ring-stone-950/10 transition focus-within:ring-2 focus-within:ring-brand-500/60',
  fieldIcon: 'size-5 shrink-0 text-stone-400',
  fieldInput: 'h-full min-w-0 flex-1 bg-transparent text-base text-stone-900 outline-none placeholder:text-stone-400',
  fieldSettings: 'h-11 w-full rounded-xl bg-stone-50 px-3 text-sm text-stone-900 ring-1 ring-stone-950/10 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500/60',
  fieldBook: 'h-11 w-full rounded-xl bg-surface px-3 text-base text-stone-900 ring-1 ring-stone-950/10 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-brand-500/60',
  fieldSheet: 'mt-2 h-12 w-full rounded-xl bg-surface px-3 text-base text-stone-900 ring-1 ring-stone-950/10 outline-none focus:ring-2 focus:ring-brand-500/60 disabled:opacity-60',
  searchWrap: 'flex h-11 items-center gap-2 rounded-xl bg-surface px-3 ring-1 ring-stone-950/10 focus-within:ring-2 focus-within:ring-brand-500/60',
  searchInput: 'h-full min-w-0 flex-1 bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400',
  select: 'h-9 rounded-lg bg-stone-50 px-2 text-sm text-stone-900 ring-1 ring-stone-950/10 outline-none',
  checkbox: 'size-5 accent-brand-500',
  copyBox: 'mt-3 flex items-center gap-1 rounded-xl bg-stone-100 py-1 pr-1 pl-3',
  // Controls
  segTrack: 'grid grid-cols-3 gap-1 rounded-xl bg-stone-200/60 p-1',
  segItem: 'flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition',
  segOn: 'bg-raised text-stone-900 shadow-sm',
  segOff: 'text-stone-500 active:bg-stone-200',
  segTrackLg: 'mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-stone-200/60 p-1',
  segItemLg: 'h-10 rounded-xl text-sm font-semibold transition',
  segTrackSm: 'grid w-full grid-cols-3 gap-1 rounded-xl bg-stone-200/60 p-1 sm:w-auto',
  segItemSm: 'h-8 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition',
  statusTab: 'flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 py-2 text-sm font-medium transition',
  statusOn: 'border-brand-500 text-brand-700',
  statusOff: 'border-transparent text-stone-500',
  // Cards & lists
  listRow: 'flex items-center gap-3 px-4 py-3 text-sm font-medium text-stone-800',
  statStrip: 'mt-4 grid grid-cols-3 divide-x divide-stone-200 rounded-xl bg-surface py-3 text-center ring-1 ring-stone-950/5',
  notice: 'mt-4 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 active:bg-brand-100',
  errorBanner: 'mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700',
  offline: 'flex items-center justify-center gap-2 bg-stone-800 px-4 py-2 text-xs font-medium text-stone-100',
  readingCard: 'relative mt-5 flex items-start gap-4 rounded-xl bg-surface p-4 ring-1 ring-stone-950/5 md:gap-8 md:p-6',
  bookRow: 'group relative flex items-center gap-3 py-3 active:bg-stone-100 md:flex-col md:items-stretch md:gap-2.5 md:py-0 md:active:bg-transparent',
  // Badges
  beta: 'rounded-full bg-stone-100 px-1.5 py-0.5 text-[0.6rem] font-medium text-stone-500',
  menuBadge: 'ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[0.65rem] font-semibold text-brand-700',
  chip: 'rounded-full bg-stone-200/60 px-3 py-1 text-xs font-medium text-stone-600',
  step: 'grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700',
  avatar: 'grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 font-display text-lg font-semibold text-brand-700',
  countDot: 'grid size-5 place-items-center rounded-full bg-brand-500 font-mono text-[0.6rem] text-white ring-2 ring-surface',
  // Menu
  menu: 'absolute top-12 right-0 z-30 w-64 divide-y divide-stone-100 overflow-hidden rounded-xl bg-surface shadow-lg ring-1 ring-stone-950/10',
  menuItem: 'flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium active:bg-stone-50 md:hover:bg-stone-50',
  // Navigation
  tabBar: 'fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur',
  tabItem: 'flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.7rem] font-semibold',
  sidebar: 'app-sidebar fixed top-[env(safe-area-inset-top)] bottom-0 left-0 flex w-[calc(15rem+env(safe-area-inset-left))] flex-col border-r border-stone-200 bg-surface/60 pt-6 pr-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[calc(1rem+env(safe-area-inset-left))] lg:w-[calc(16rem+env(safe-area-inset-left))]',
  sideItem: 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition',
  sideOn: 'bg-brand-50 text-brand-700',
  sideOff: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
}

const TYPE = [
  ['Page title', 'Library.jsx:154', 'font-display text-3xl font-semibold tracking-tight text-stone-900 md:text-4xl', 'Your library'],
  ['Greeting (hand)', 'Library.jsx:153', 'mb-1 inline-block -rotate-1 pr-12 font-hand text-xl/7 text-brand-600', 'Good evening'],
  ['Section heading', 'Settings.jsx:1256', 'mt-8 font-display text-[1.375rem] font-semibold text-stone-900', 'Preferences'],
  ['Sub heading', 'Settings.jsx:1257', 'mt-5 text-xs font-semibold tracking-wide text-stone-500 uppercase', 'Appearance'],
  ['Card heading', 'Stats.jsx:73', 'font-display text-lg font-semibold text-stone-900', 'Pages per week'],
  ['Sheet title', 'ui.jsx:98', 'pr-10 font-display text-xl font-semibold text-stone-900', 'Remove this book?'],
  ['Book title (feature)', 'Library.jsx:28', 'mt-2 line-clamp-3 font-display text-xl/snug font-semibold text-stone-900 md:text-2xl/snug', 'The Left Hand of Darkness'],
  ['Book title (row)', 'Library.jsx:96', 'block truncate font-display md:text-sm text-[0.95rem] font-semibold text-stone-900', 'A Wizard of Earthsea'],
  ['Stat value', 'Stats.jsx:210', 'mt-0.5 font-display text-xl font-semibold text-stone-900 md:text-2xl', '1,284'],
  ['Body', 'ui.jsx:128', 'mt-3 text-sm/6 text-stone-600', 'Your old recovery token no longer works. Save it in a password manager or another safe place.'],
  ['Help text', 'App.jsx:119', 'mt-1 text-sm/6 text-stone-500', 'Use the username and password from CrossPoint Sync on your reader.'],
  ['Row label', 'Settings.jsx:1361', 'text-sm font-medium text-stone-800', 'Enable CrossPoint OPDS'],
  ['Caption', 'Library.jsx:97', 'truncate text-xs text-stone-500', 'Ursula K. Le Guin'],
  ['Kicker (brand)', 'Library.jsx:27', 'text-xs font-medium text-brand-600', 'Continue reading'],
  ['Mono detail', 'Settings.jsx:1274', 'truncate font-mono text-xs text-stone-500', 'sync.crosspointreader.com'],
  ['Error', 'ui.jsx:187', 'mt-3 text-sm text-red-600', 'Couldn’t reach the server.'],
]

const FONTS = [
  ['font-sans', 'Zalando Sans — body & UI'],
  ['font-display', 'Lora — headlines'],
  ['font-serif', 'Lora — serif text'],
  ['font-mono', 'Geist Mono — technical text'],
  ['font-hand', 'Balsamiq Sans — margin notes'],
  ['font-eink', 'Noto Serif — e-ink previews'],
]

const demoBook = { document: 'demo', title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', cover_url: 'data:,' }
const longBook = { document: 'demo2', title: 'A Very Long Title That Keeps Going To Test How Covers And Rows Wrap', author: 'Someone With A Long Name', cover_url: 'data:,' }

// ---- The page ----------------------------------------------------------------------

function DesignSystem() {
  const [theme, setTheme] = useTheme()
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const dsTab = hash.startsWith('#/ds/') ? hash.slice(5) : ''

  const [seg, setSeg] = useState('system')
  const [seg2, setSeg2] = useState(false)
  const [seg3, setSeg3] = useState('week')
  const [status, setStatus] = useState('reading')
  const [on, setOn] = useState(true)
  const [off, setOff] = useState(false)
  const [checked, setChecked] = useState(true)
  const [sheet, setSheet] = useState(false)
  const [action, setAction] = useState(null)
  const [menu, setMenu] = useState(false)
  const [refresh, setRefresh] = useState(false)
  const [spinnerKey, setSpinnerKey] = useState(0)

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 md:px-8">
      {/* Header */}
      <header className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-b border-stone-200 bg-stone-50/90 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
        <img src="./logo.png" alt="" className="size-7 rounded-lg" />
        <p className="font-display text-lg font-semibold text-stone-900">Design system</p>
        <nav className="order-last -mx-1 flex w-full gap-1 overflow-x-auto [scrollbar-width:none] lg:order-none lg:w-auto lg:flex-1">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: 'smooth' }) }}
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap text-stone-600 hover:bg-stone-200/60">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto grid grid-cols-3 gap-1 rounded-xl bg-stone-200/60 p-1" role="radiogroup" aria-label="Theme">
          {[['system', 'Auto', Monitor], ['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([v, l, Icon]) => (
            <button key={v} type="button" role="radio" aria-checked={theme === v} onClick={() => setTheme(v)}
              className={`flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition ${theme === v ? C.segOn : C.segOff}`}>
              <Icon className="size-3.5" strokeWidth={2} /> {l}
            </button>
          ))}
        </div>
      </header>

      <div className="pt-10 pb-8">
        <Eyebrow>CrossPoint Sync</Eyebrow>
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-stone-900 md:text-5xl">Design system</h1>
        <p className="mt-3 max-w-2xl text-sm/6 text-stone-600">
          Every token and component in the app, rendered with the real <code className="font-mono text-xs">src/index.css</code>.{' '}
          <span className="font-semibold text-brand-700">LIVE</span> components are imported from <code className="font-mono text-xs">src/ui.jsx</code>, so they change when the source does.{' '}
          <span className="font-semibold text-stone-700">COPY</span> components only exist inline in a screen. Their classes are copied exactly from the file and line shown. Edit them there.
        </p>
      </div>

      {/* ---------------- Colors ---------------- */}
      <Section id="colors" title="Colors">
        <p className="-mt-2 text-sm/6 text-stone-500">
          Tokens from <code className="font-mono text-xs">@theme</code> in index.css. Dark mode remaps the same names on <code className="font-mono text-xs">:root[data-theme=&quot;dark&quot;]</code>, so switch the theme above to see both. Values are read from the page.
        </p>
        {PALETTES.map(([title, swatches]) => (
          <div key={title}>
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{title}</h3>
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-11">
              {swatches.map(([cls, name]) => <Swatch key={cls} cls={cls} name={name} theme={theme} />)}
            </div>
          </div>
        ))}
        <Spec name="Text contrast rules" source="app/AGENTS.md" code={['text-stone-500 (minimum for text)', 'text-stone-600 on bg-stone-200', 'text-stone-400 (icons only)']}>
          <p className="text-sm text-stone-900">stone-900 strongest</p>
          <p className="text-sm text-stone-800">stone-800</p>
          <p className="text-sm text-stone-600">stone-600</p>
          <p className="text-sm text-stone-500">stone-500 minimum</p>
          <span className="rounded-md bg-stone-200 px-2 py-1 text-sm text-stone-600">stone-600 on stone-200</span>
          <Star className="size-5 text-stone-400" aria-label="stone-400 icon" />
        </Spec>
      </Section>

      {/* ---------------- Typography ---------------- */}
      <Section id="type" title="Typography">
        <Spec name="Font families" source="index.css @theme" live wide code={FONTS.map(([c]) => c)}>
          <div className="grid gap-3 sm:grid-cols-2">
            {FONTS.map(([cls, label]) => (
              <div key={cls} className="rounded-lg bg-stone-50 p-3">
                <p className={`${cls} text-2xl text-stone-900`}>Aa Bb Cc 123</p>
                <p className="mt-1 font-mono text-[0.7rem] text-stone-500">{cls} · {label}</p>
              </div>
            ))}
          </div>
        </Spec>
        <Spec name="Display headings" source="index.css :is(h1,h2,h3).font-display" live wide note="An h1–h3 with font-display gets weight 400, -0.045em tracking and balanced wrapping. font-semibold overrides the weight."
          code=":is(h1, h2, h3).font-display { font-weight: 400; letter-spacing: -0.045em; text-wrap: balance; }">
          <h2 className="font-display text-3xl text-stone-900">Heading with font-display only</h2>
          <h2 className="mt-2 font-display text-3xl font-semibold text-stone-900">Heading with font-display + font-semibold</h2>
        </Spec>
        <div className="grid gap-3">
          {TYPE.map(([name, source, cls, sample]) => (
            <div key={name} className="grid items-baseline gap-2 rounded-xl bg-surface px-4 py-3 ring-1 ring-stone-950/5 md:grid-cols-[12rem_1fr]">
              <div>
                <p className="text-sm font-semibold text-stone-900">{name}</p>
                <p className="font-mono text-[0.65rem] text-stone-500">{source}</p>
              </div>
              <div className="min-w-0">
                {name === 'Page title' || name === 'Section heading' || name === 'Card heading' || name === 'Sheet title' || name === 'Book title (feature)'
                  ? <h2 className={cls}>{sample}</h2>
                  : <p className={cls}>{sample}</p>}
                <code className="mt-1 block font-mono text-[0.65rem] break-all text-stone-500 select-all">{cls}</code>
              </div>
            </div>
          ))}
        </div>
        <Spec name="Eyebrow" source="ui.jsx:209" live code="inline-block -rotate-1 font-hand text-lg/6 text-brand-600">
          <Eyebrow>Margin note eyebrow</Eyebrow>
        </Spec>
      </Section>

      {/* ---------------- Radius & texture ---------------- */}
      <Section id="shape" title="Radius & texture">
        <Spec name="Radius scale" source="index.css @theme" live
          code={['--radius-xl: 0.375rem', '--radius-2xl: 0.375rem', '--radius-3xl: 0.5rem', 'Sheets use rounded-[28px]; pills use rounded-full']}>
          {['rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-3xl', 'rounded-[28px]', 'rounded-full'].map((r) => (
            <div key={r} className="text-center">
              <div className={`size-16 bg-brand-100 ring-1 ring-brand-300 ${r}`} />
              <p className="mt-1 font-mono text-[0.65rem] text-stone-500">{r}</p>
            </div>
          ))}
        </Spec>
        <Spec name="Elevation" source="Card / menu / toast" live
          code={['ring-1 ring-stone-950/5 (card)', 'ring-1 ring-stone-950/10 (control)', 'shadow-sm (cover, selected segment)', 'shadow-lg ring-1 ring-stone-950/10 (menu, toast)', 'Dark mode drops all shadows; rings stay']}>
          <div className="size-20 rounded-xl bg-surface ring-1 ring-stone-950/5" />
          <div className="size-20 rounded-xl bg-surface ring-1 ring-stone-950/10" />
          <div className="size-20 rounded-xl bg-surface shadow-sm ring-1 ring-stone-950/10" />
          <div className="size-20 rounded-xl bg-surface shadow-lg ring-1 ring-stone-950/10" />
        </Spec>
        <Spec name="Textures" source="index.css @utility" live code={['paper-grain opacity-[0.12]', 'grid-field text-stone-950/[0.06]', 'grid-field-sm text-stone-200']}>
          <div className="relative size-32 overflow-hidden rounded-xl bg-cover ring-1 ring-stone-950/10"><div className="paper-grain absolute inset-0 opacity-[0.12]" /><p className="relative p-2 font-mono text-[0.65rem] text-stone-500">paper-grain</p></div>
          <div className="relative size-32 overflow-hidden rounded-xl bg-surface ring-1 ring-stone-950/10"><div className="grid-field absolute inset-0 text-stone-950/[0.06]" /><p className="relative p-2 font-mono text-[0.65rem] text-stone-500">grid-field</p></div>
          <div className="relative size-32 overflow-hidden rounded-xl bg-surface ring-1 ring-stone-950/10"><div className="grid-field-sm absolute inset-0 text-stone-200" /><p className="relative p-2 font-mono text-[0.65rem] text-stone-500">grid-field-sm</p></div>
        </Spec>
      </Section>

      {/* ---------------- Buttons ---------------- */}
      <Section id="buttons" title="Buttons">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Primary · XL (sign in)" source="App.jsx:219" code={C.primaryXL}>
            <button type="button" className={C.primaryXL}>Sign in</button>
            <button type="button" disabled className={C.primaryXL}>Disabled</button>
          </Spec>
          <Spec name="Primary · LG (sheet)" source="ui.jsx:144, 189" live code={C.primaryLG}>
            <button type="button" className={C.primaryLG}>Done</button>
            <button type="button" disabled className={C.primaryLG}>Disabled</button>
          </Spec>
          <Spec name="Danger · LG (sheet)" source="ui.jsx:189 (danger)" live code={C.dangerLG}>
            <button type="button" className={`w-full ${C.dangerLG}`}>Remove</button>
          </Spec>
          <Spec name="Secondary · LG" source="App.jsx:257 · ui.jsx:192" code={[C.secondaryLG, C.cancelLG]}>
            <button type="button" className={C.secondaryLG}>Continue without an account</button>
            <button type="button" className={`w-full ${C.cancelLG}`}>Cancel</button>
          </Spec>
          <Spec name="Primary · MD (forms)" source="Settings.jsx:167" code={C.primaryMD}>
            <button type="button" className={C.primaryMD}>Save Client ID</button>
            <button type="button" disabled className={C.primaryMD}>Disabled</button>
          </Spec>
          <Spec name="Primary · inline" source="CrossPaper.jsx:22" code={C.primaryInline}>
            <button type="button" className={C.primaryInline}><Newspaper className="size-4" /> Make edition</button>
            <button type="button" disabled className={C.primaryInline}>Disabled</button>
          </Spec>
          <Spec name="Pill CTA · small" source="Book.jsx:1170" code={C.pillCta}>
            <button type="button" className={C.pillCta}><Pencil className="size-3.5" /> Add details</button>
          </Spec>
          <Spec name="Empty-state action" source="ui.jsx:619 EmptyAction" live
            code="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-center text-sm font-semibold text-white transition active:scale-[0.98] md:hover:bg-brand-600">
            <EmptyAction onClick={() => {}}>Browse catalogs</EmptyAction>
          </Spec>
          <Spec name="Tonal (stone)" source="Settings.jsx:1093 · 1017" code={[C.tonal, C.tonalTall]}>
            <div className="flex w-full gap-2">
              <button type="button" className={C.tonal}><Copy className="size-4" /> Copy</button>
              <button type="button" className={C.tonal}><RefreshCw className="size-4" /> Refresh</button>
            </div>
            <button type="button" className={C.tonalTall}>Export CSV</button>
          </Spec>
          <Spec name="Outline pill · Ghost · Ghost danger" source="Settings.jsx:667 · 647 · 657" code={[C.outlinePill, C.ghost, C.ghostDanger]}>
            <button type="button" className={C.outlinePill}>Link</button>
            <button type="button" className={C.ghost}>Relink</button>
            <button type="button" className={C.ghostDanger}>Unlink</button>
          </Spec>
          <Spec name="Text links" source="App.jsx:232 · Settings.jsx:373" code={[C.textLink, C.textLinkSm]}>
            <p className="text-sm text-stone-500">New here? <button type="button" className={C.textLink}>Create an account</button></p>
            <button type="button" className={C.textLinkSm}>Use your own Client ID</button>
          </Spec>
          <Spec name="Rate button" source="Library.jsx:73" code={C.rate}>
            <button type="button" className={C.rate}><Star className="size-3.5 text-stone-400" strokeWidth={1.75} />Rate</button>
          </Spec>
        </div>
        <Spec name="Icon buttons" source="Book.jsx:915 · Stats arrows (ui.jsx:218) · Settings.jsx:490 · 1370"
          code={[C.iconHeader, arrowButton, C.iconBrand, C.iconRow, C.iconDelete]}>
          <button type="button" aria-label="More" className={C.iconHeader}><MoreHorizontal className="size-6" /></button>
          <button type="button" aria-label="Earlier" className={arrowButton}><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Later" disabled className={arrowButton}><ChevronRight className="size-5" /></button>
          <button type="button" aria-label="Share" className={C.iconBrand}><RefreshCw className="size-5" strokeWidth={1.75} /></button>
          <button type="button" aria-label="Matches" className={C.iconRow}><ListChecks className="size-4" /></button>
          <button type="button" aria-label="Sync" className={C.iconRow}><RefreshCw className="size-4" /></button>
          <button type="button" aria-label="Remove" className={C.iconDelete}><Trash2 className="size-4" /></button>
        </Spec>
        <Spec name="Back links" source="Book.jsx:1213 · Settings.jsx:1262" code={[C.backLink, C.backIcon]}
          note="native-hide hides these on iOS 26, where native glass buttons replace them. The icon-only back link is phone-only (md:hidden).">
          <a href="#buttons" className={C.backLink}><ArrowLeft className="size-6" strokeWidth={2} /> Library</a>
          <a href="#buttons" aria-label="Back to Library" className={C.backIcon}><ArrowLeft className="size-6" strokeWidth={2} /></a>
        </Spec>
      </Section>

      {/* ---------------- Inputs ---------------- */}
      <Section id="inputs" title="Inputs">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Field with icon (sign in)" source="App.jsx:25 Field" wide code={[C.fieldWrap, C.fieldIcon, C.fieldInput]}>
            <div className="space-y-3">
              <label className={C.fieldWrap}>
                <User className={C.fieldIcon} strokeWidth={1.75} />
                <input className={C.fieldInput} placeholder="Username" />
              </label>
              <label className={C.fieldWrap}>
                <Lock className={C.fieldIcon} strokeWidth={1.75} />
                <input className={C.fieldInput} type="password" placeholder="Password" defaultValue="secret" />
                <button type="button" aria-label="Show password" className="-mr-2 grid size-10 place-items-center rounded-full text-stone-400 active:bg-stone-100">
                  <Eye className="size-5" strokeWidth={1.75} />
                </button>
              </label>
              <p className="flex items-center gap-2 px-1 font-mono text-xs text-stone-500"><Server className="size-3.5" /> sync.crosspointreader.com</p>
            </div>
          </Spec>
          <Spec name="Search bar" source="Plugins.jsx:114" wide code={[C.searchWrap, C.searchInput]}>
            <label className={C.searchWrap}>
              <Search className="size-4 text-stone-400" />
              <input type="search" aria-label="Search plugins" placeholder="Search plugins" className={C.searchInput} />
            </label>
          </Spec>
          <Spec name="Text field · on card" source="Settings.jsx:78" wide code={C.fieldSettings}>
            <div className="space-y-2">
              <input className={C.fieldSettings} aria-label="Username" placeholder="Username" />
              <input className={`${C.fieldSettings} font-mono`} aria-label="API key" placeholder="API key (bok_…)" />
            </div>
          </Spec>
          <Spec name="Text field · on page" source="Book.jsx:500" wide code={C.fieldBook}>
            <input className={C.fieldBook} aria-label="Title" placeholder="Search title, author or file" />
          </Spec>
          <Spec name="Labelled field (sheet)" source="ui.jsx:182" live wide code={['mt-3 block text-sm font-medium text-stone-600', C.fieldSheet]}>
            <label className="block text-sm font-medium text-stone-600">
              Shelf name
              <input className={C.fieldSheet} defaultValue="Summer reads" />
            </label>
          </Spec>
          <Spec name="Select · Checkbox · Copy box" source="Settings.jsx:748 · ui.jsx:141 · ui.jsx:131" wide code={[C.select, C.checkbox, C.copyBox]}>
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-3 text-sm text-stone-700">
                Sync direction
                <select className={C.select} defaultValue="both"><option value="both">Both ways</option><option value="push">Push only</option></select>
              </label>
              <label className="flex items-center gap-3 text-sm text-stone-700">
                <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className={C.checkbox} />
                I saved it somewhere safe
              </label>
              <div className={C.copyBox}>
                <code className="min-w-0 flex-1 select-all break-all font-mono text-xs text-stone-800">xp1_4f9a2c7e1b3d8f60a5e9</code>
                <button type="button" aria-label="Copy" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-stone-600 active:bg-stone-200"><Copy className="size-4" /></button>
              </div>
            </div>
          </Spec>
        </div>
      </Section>

      {/* ---------------- Controls ---------------- */}
      <Section id="controls" title="Controls">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Toggle" source="ui.jsx:642" live code="relative h-7 w-12 shrink-0 rounded-full transition … ${checked ? 'bg-brand-500' : 'bg-stone-300'}">
            <Toggle checked={on} onChange={setOn} label="Demo on" />
            <Toggle checked={off} onChange={setOff} label="Demo off" />
            <Toggle checked disabled onChange={() => {}} label="Disabled" />
          </Spec>
          <Spec name="Segmented · with icons" source="Settings.jsx:30 Appearance" wide code={[C.segTrack, C.segItem, `on: ${C.segOn}`, `off: ${C.segOff}`]}>
            <div className={C.segTrack} role="radiogroup" aria-label="Appearance demo">
              {[['system', 'Auto', Monitor], ['light', 'Light', Sun], ['dark', 'Dark', Moon]].map(([v, l, Icon]) => (
                <button key={v} type="button" role="radio" aria-checked={seg === v} onClick={() => setSeg(v)} className={`${C.segItem} ${seg === v ? C.segOn : C.segOff}`}>
                  <Icon className="size-4" strokeWidth={2} />{l}
                </button>
              ))}
            </div>
          </Spec>
          <Spec name="Segmented · large" source="App.jsx:126" wide code={[C.segTrackLg, C.segItemLg]}>
            <div className={C.segTrackLg.replace('mt-5 ', '')}>
              {[[false, 'CrossPoint'], [true, 'Self-hosted']].map(([v, l]) => (
                <button key={l} type="button" onClick={() => setSeg2(v)} className={`${C.segItemLg} ${seg2 === v ? C.segOn : C.segOff}`}>{l}</button>
              ))}
            </div>
          </Spec>
          <Spec name="Segmented · small" source="Stats.jsx:458" wide code={[C.segTrackSm, C.segItemSm]}>
            <div className={C.segTrackSm}>
              {[['week', 'Week'], ['month', 'Month'], ['year', 'Year']].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setSeg3(v)} className={`${C.segItemSm} ${seg3 === v ? C.segOn : C.segOff}`}>{l}</button>
              ))}
            </div>
          </Spec>
        </div>
        <Spec name="Tabs (underline, in URL)" source="ui.jsx:701" live wide
          code="-mb-px shrink-0 border-b-2 pb-2.5 text-sm font-semibold whitespace-nowrap transition ${on ? 'border-brand-500 text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-800'}">
          <Tabs route="ds" tab={dsTab} className="mt-0" tabs={[['', 'Overview'], ['history', 'History'], ['year', 'Year in books']]} />
        </Spec>
        <Spec name="Status filter (library)" source="Library.jsx:194" wide code={[C.statusTab, `on: ${C.statusOn}`, `off: ${C.statusOff}`]}>
          <div className="flex gap-5 overflow-x-auto pb-1 [scrollbar-width:none]">
            {STATUS.map((s, i) => (
              <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => setStatus(s.id)} className={`${C.statusTab} ${status === s.id ? C.statusOn : C.statusOff}`}>
                {s.label} <span className="ml-0.5 text-xs tabular-nums">{[3, 1, 42, 2][i]}</span>
              </button>
            ))}
          </div>
        </Spec>
        <Spec name="Progress bar" source="ui.jsx:228" live wide code={['h-1.5 overflow-hidden rounded-full bg-stone-200', 'h-full rounded-full bg-brand-500']}>
          <div className="space-y-3">
            <ProgressBar value={0.12} />
            <ProgressBar value={0.64} />
            <div className="flex items-center gap-2">
              <ProgressBar value={1} className="flex-1" />
              <span className="w-9 text-right font-mono text-[0.7rem] text-stone-500">100%</span>
            </div>
          </div>
        </Spec>
      </Section>

      {/* ---------------- Cards & lists ---------------- */}
      <Section id="cards" title="Cards & lists">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Card" source="ui.jsx:220" live wide code="rounded-xl bg-surface ring-1 ring-stone-950/5">
            <Card className="p-4">
              <h2 className="font-display text-lg font-semibold text-stone-900">Card heading</h2>
              <p className="mt-1 text-sm/6 text-stone-500">A plain card with p-4. Most screens add mt-3 or mt-4.</p>
            </Card>
          </Spec>
          <Spec name="Settings list card" source="Settings.jsx:1360" wide code={['mt-3 divide-y divide-stone-100 (on Card)', C.listRow]}>
            <Card className="divide-y divide-stone-100">
              <label className={C.listRow}><span className="flex-1">Enable CrossPoint OPDS</span><Toggle checked={on} onChange={setOn} label="Enable CrossPoint OPDS" /></label>
              <a href="#cards" className={C.listRow}><Monitor className="size-5 text-stone-500" /><span className="flex-1">Reader settings</span><ChevronRight className="size-4 text-stone-400" /></a>
              <div className="flex items-center gap-3 py-2 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-800">Standard Ebooks</p>
                  <p className="truncate font-mono text-xs text-stone-500">https://standardebooks.org/opds</p>
                </div>
                <button type="button" aria-label="Remove" className={C.iconDelete}><Trash2 className="size-4" /></button>
              </div>
            </Card>
          </Spec>
          <Spec name="Profile card" source="Settings.jsx:1268" wide code={['mt-6 flex items-center gap-3 p-4 (on Card)', C.avatar]}>
            <Card className="flex items-center gap-3 p-4">
              <div className={C.avatar}>P</div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-stone-900">papaya</p>
                <p className="truncate font-mono text-xs text-stone-500">sync.crosspointreader.com</p>
              </div>
            </Card>
          </Spec>
          <Spec name="Stat strip" source="Library.jsx:157" wide code={C.statStrip}>
            <div className={C.statStrip.replace('mt-4 ', '')}>
              {[['12', 'day streak'], ['48h', 'read'], ['31', 'finished']].map(([v, l]) => (
                <div key={l}><p className="font-display text-xl font-semibold text-stone-900">{v}</p><p className="text-xs text-stone-500">{l}</p></div>
              ))}
            </div>
          </Spec>
        </div>
        <Spec name="Stat tiles" source="Stats.jsx:206 Tiles" wide code={['mt-4 grid grid-cols-2 gap-px overflow-hidden bg-stone-100 md:grid-cols-4 (on Card)', 'bg-surface px-4 py-3']}>
          <Card className="grid grid-cols-2 gap-px overflow-hidden bg-stone-100 md:grid-cols-4">
            {[['Books finished', '31'], ['Pages read', '9,402'], ['Time read', '148h'], ['Longest streak', '27 days']].map(([l, v]) => (
              <div key={l} className="bg-surface px-4 py-3"><p className="text-xs text-stone-500">{l}</p><p className="mt-0.5 font-display text-xl font-semibold text-stone-900 md:text-2xl">{v}</p></div>
            ))}
          </Card>
        </Spec>
        <Spec name="Continue reading card" source="Library.jsx:22 ReadingCard" wide code={[C.readingCard, 'paper-grain … opacity-[0.09]', 'grid-field-sm … text-stone-200 [mask-image:linear-gradient(to_left,black,transparent)]']}>
          <div className={C.readingCard.replace('mt-5 ', '')}>
            <div aria-hidden="true" className="paper-grain pointer-events-none absolute inset-0 rounded-xl opacity-[0.09]" />
            <div aria-hidden="true" className="grid-field-sm pointer-events-none absolute inset-y-0 right-0 w-1/2 rounded-r-xl text-stone-200 [mask-image:linear-gradient(to_left,black,transparent)]" />
            <Cover book={demoBook} className="w-28 sm:w-36 md:w-40" />
            <div className="relative flex min-w-0 flex-1 flex-col self-stretch">
              <p className="text-xs font-medium text-brand-600">Continue reading</p>
              <h2 className="mt-2 line-clamp-3 font-display text-xl/snug font-semibold text-stone-900 md:text-2xl/snug">{demoBook.title}</h2>
              <p className="truncate text-sm text-stone-500 md:text-base">{demoBook.author}</p>
              <div className="mt-auto pt-3 md:max-w-md">
                <div className="mb-1.5 flex justify-between text-xs tabular-nums text-stone-500"><span className="font-semibold text-brand-600">64%</span><span>2h ago</span></div>
                <ProgressBar value={0.64} />
              </div>
            </div>
          </div>
        </Spec>
        <Spec name="Book row / grid tile" source="Library.jsx:93 Row" wide note="One row on phone; the same markup becomes a grid tile at md and up. Resize the window to see both."
          code={[C.bookRow, 'divide-y divide-stone-200 md:grid md:grid-cols-4 md:gap-x-6 md:gap-y-8 md:divide-y-0 lg:grid-cols-5 xl:grid-cols-6']}>
          <div className="divide-y divide-stone-200 md:grid md:grid-cols-4 md:gap-x-6 md:gap-y-8 md:divide-y-0 lg:grid-cols-5 xl:grid-cols-6">
            {[[demoBook, 0.64], [longBook, 0.08], [{ ...demoBook, document: 'd3', title: 'Untitled draft', author: '' }, 0.33]].map(([b, p]) => (
              <div key={b.document} className={C.bookRow}>
                <Cover book={b} small className="w-12 transition md:w-full md:group-hover:-translate-y-0.5 md:group-hover:shadow-md" />
                <div className="min-w-0 flex-1">
                  <a href="#cards" className="block truncate font-display md:text-sm text-[0.95rem] font-semibold text-stone-900 outline-none after:absolute after:inset-0 focus-visible:underline">{b.title}</a>
                  <p className="truncate text-xs text-stone-500">{b.author}</p>
                  <div className="mt-2 flex items-center gap-2"><ProgressBar value={p} className="flex-1" /><span className="w-9 text-right font-mono text-[0.7rem] text-stone-500">{Math.round(p * 100)}%</span></div>
                </div>
              </div>
            ))}
          </div>
        </Spec>
        <Spec name="Cover (fallback title page)" source="ui.jsx:250" live
          code={['relative aspect-[2/3] shrink-0 overflow-hidden rounded-md shadow-sm ring-1 ring-stone-950/10', 'fallback: bg-cover + paper-grain opacity-[0.12]']}
          note="Shown without artwork. Sizes: default, small (phone rows), tiny.">
          <Cover book={demoBook} className="w-32" />
          <Cover book={longBook} className="w-32" />
          <Cover book={demoBook} small className="w-12" />
          <Cover book={demoBook} tiny className="w-8" />
        </Spec>
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Notice banner" source="Library.jsx:179" wide code={C.notice}>
            <a href="#cards" className={C.notice.replace('mt-4 ', '')}>
              <Merge className="size-4 shrink-0" />
              <span className="min-w-0 flex-1"><span className="font-semibold">Dune</span> appears more than once. Merge the copies to keep progress together.</span>
              <ChevronRight className="size-4 shrink-0" />
            </a>
          </Spec>
          <Spec name="Error banner" source="App.jsx:214" wide code={C.errorBanner}>
            <p role="alert" className={C.errorBanner.replace('mt-3 ', '')}>Wrong username or password.</p>
          </Spec>
          <Spec name="Offline bar" source="App.jsx:600" wide code={`sticky top-[env(safe-area-inset-top)] z-30 ${C.offline}`}>
            <div className={`rounded-lg ${C.offline}`}><CloudOff className="size-3.5" /> Offline. Showing what was saved on this device.</div>
          </Spec>
          <Spec name="Numbered steps" source="Settings.jsx:115" wide code={C.step}>
            <ol className="space-y-3 text-sm/6 text-stone-600">
              {['Create an app', 'Add this redirect URI', 'Paste the Client ID'].map((t, i) => (
                <li key={t} className="flex gap-2.5"><span className={C.step}>{i + 1}</span><p className="font-semibold text-stone-900">{t}</p></li>
              ))}
            </ol>
          </Spec>
        </div>
      </Section>

      {/* ---------------- Badges ---------------- */}
      <Section id="badges" title="Badges">
        <Spec name="Badges & chips" source="Settings.jsx:625 · Book.jsx:933 · Browse.jsx:378 · Stats.jsx:116" code={[C.beta, C.menuBadge, C.chip, C.countDot]}>
          <span className={C.beta}>Beta</span>
          <span className={C.menuBadge.replace('ml-auto ', '')}>New</span>
          <span className={C.chip}>Science fiction</span>
          <span className={C.chip}>Classics</span>
          <span className="relative inline-block"><BookOpen className="size-6 text-stone-400" /><span className={`absolute -top-2.5 -right-2 ${C.countDot}`}>3</span></span>
          <span className="inline-flex items-center gap-2"><ViaHardcover inline /><span className="font-mono text-[0.65rem] text-stone-500">← ViaHardcover (LIVE, ui.jsx:557)</span></span>
        </Spec>
      </Section>

      {/* ---------------- Feedback ---------------- */}
      <Section id="feedback" title="Feedback & loading">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Toast" source="ui.jsx:442 Toaster · notify()" live
            code={['toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-raised px-4 py-3 text-left shadow-lg ring-1 ring-stone-950/10', 'icon: bg-brand-50 text-brand-600 | error: bg-red-50 text-red-600']}>
            <button type="button" className={C.tonalTall} onClick={() => notify({ title: 'Copied', detail: 'Recovery token is on your clipboard.' })}>Show toast</button>
            <button type="button" className={C.tonalTall} onClick={() => notify({ error: true, title: "Couldn't copy", detail: 'Select the text and copy it instead.' })}>Show error toast</button>
          </Spec>
          <Spec name="Refresh pill" source="ui.jsx:534" live code="rounded-full bg-raised p-2 shadow-md ring-1 ring-stone-950/10" note="Appears at the top of the window after 350 ms.">
            <button type="button" className={C.tonalTall} onClick={() => setRefresh(!refresh)}>{refresh ? 'Hide' : 'Show'} refresh pill</button>
          </Spec>
          <Spec name="Logo loader" source="ui.jsx:289 · index.css .cp-loader-*" live code="cp-loader text-brand-500 size-10">
            <LogoLoader className="size-6" />
            <LogoLoader />
            <LogoLoader className="size-16" />
          </Spec>
          <Spec name="Spinner (delayed loader)" source="ui.jsx:303" live code="grid place-items-center py-16 · loader shows after 300 ms">
            <div className="w-full">
              <Spinner key={spinnerKey} />
              <button type="button" className={C.textLinkSm} onClick={() => setSpinnerKey((k) => k + 1)}>Replay</button>
            </div>
          </Spec>
          <Spec name="Inline spinners" source="lucide Loader2" code={['size-5 animate-spin text-brand-500', 'size-5 animate-spin text-stone-400']}>
            <Loader2 className="size-5 animate-spin text-brand-500" />
            <Loader2 className="size-5 animate-spin text-stone-400" />
            <p role="status" className="flex items-center gap-1.5 text-xs text-stone-500"><Loader2 className="size-3.5 animate-spin" /> Waiting for approval…</p>
          </Spec>
          <Spec name="Error note" source="ui.jsx:316" live code="my-12 text-center text-sm text-stone-500">
            <div className="w-full"><ErrorNote error={new Error('Couldn’t load your library.')} /></div>
          </Spec>
        </div>
        <Spec name="Bone" source="ui.jsx:480" live code="animate-pulse rounded-md bg-stone-200/80">
          <Bone className="h-4 w-48" />
          <Bone className="h-10 w-28 rounded-full" />
          <Bone className="aspect-[2/3] w-12" />
        </Spec>
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Page skeleton · default" source="ui.jsx:497" live wide>
            <Frame className="h-[30rem]"><PageSkeleton /></Frame>
          </Spec>
          <Spec name="Page skeleton · stats" source="ui.jsx:497" live wide>
            <Frame className="h-[30rem]"><PageSkeleton route="stats" /></Frame>
          </Spec>
        </div>
      </Section>

      {/* ---------------- Empty ---------------- */}
      <Section id="empty" title="Empty states">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Empty state · full" source="ui.jsx:579" live wide code="relative overflow-hidden rounded-xl bg-surface px-6 py-10 text-center ring-1 ring-stone-950/5">
            <EmptyState icon={Inbox} note="Nothing finished yet" title="Your shelf is waiting" action={<EmptyAction onClick={() => {}}>Browse catalogs</EmptyAction>}>
              Books you finish on your reader show up here.
            </EmptyState>
          </Spec>
          <Spec name="Empty state · compact" source="ui.jsx:579 (compact)" live wide code="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Card><EmptyState compact icon={MessageSquareQuote} title="No clippings yet">Highlights you make on your reader appear here.</EmptyState></Card>
          </Spec>
        </div>
      </Section>

      {/* ---------------- Dialogs ---------------- */}
      <Section id="dialogs" title="Dialogs & menus">
        <div className="grid gap-6 md:grid-cols-2">
          <Spec name="Sheet" source="ui.jsx:25" live
            code="relative max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] bg-stone-50 p-5 … md:max-w-lg md:rounded-[28px] md:p-6"
            note="Bottom sheet on phones, centered dialog at md and up. Handles focus and pins the page.">
            <button type="button" className={C.tonalTall} onClick={() => setSheet(true)}>Open sheet</button>
          </Spec>
          <Spec name="Action sheet" source="ui.jsx:152" live code="Sheet + form: body text, optional input, primary/danger + Cancel">
            <button type="button" className={C.tonalTall} onClick={() => setAction('confirm')}>Confirm</button>
            <button type="button" className={C.tonalTall} onClick={() => setAction('input')}>With input</button>
            <button type="button" className={C.tonalTall} onClick={() => setAction('danger')}>Danger</button>
          </Spec>
        </div>
        <Spec name="Overflow menu" source="Book.jsx:907 BookMenu" wide code={[C.iconHeader, C.menu, C.menuItem, 'icon: size-4 text-stone-400 | destructive: text-red-600']}>
          <div className="relative flex h-80 justify-end">
            <div className="relative">
              <button type="button" aria-label="More" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className={C.iconHeader}>
                <MoreHorizontal className="size-6" />
              </button>
              {menu && (
                <div role="menu" className={C.menu}>
                  {[['Edit details', Pencil], ['Find matches', ListChecks, 'New'], ['Merge copies', Merge], ['Remove from library', Trash2, null, true]].map(([t, Icon, badge, destructive]) => (
                    <button key={t} type="button" role="menuitem" onClick={() => setMenu(false)} className={`${C.menuItem} ${destructive ? 'text-red-600' : 'text-stone-800'}`}>
                      <Icon className={`size-4 ${destructive ? '' : 'text-stone-400'}`} /> {t}
                      {badge && <span className={C.menuBadge}>{badge}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Spec>
      </Section>

      {/* ---------------- Navigation ---------------- */}
      <Section id="nav" title="Navigation">
        <Spec name="Page header" source="App.jsx:567 · Library.jsx:153" wide code={['px-4 pt-6 pb-4 md:px-8 md:pt-6 lg:px-12 (page padding)', 'native-hide absolute top-4 right-3 z-20 grid size-11 place-items-center rounded-full text-stone-600 active:bg-stone-200/70 md:hidden (settings gear)']}>
          <Frame className="h-48">
            <div className="px-4 pt-6 pb-4 md:px-8 md:pt-6 lg:px-12">
              <a href="#nav" aria-label="Settings" className="native-hide absolute top-4 right-3 z-20 grid size-11 place-items-center rounded-full text-stone-600 active:bg-stone-200/70 md:hidden">
                <SettingsIcon className="size-6" strokeWidth={1.75} />
              </a>
              <p className="mb-1 inline-block -rotate-1 pr-12 font-hand text-xl/7 text-brand-600">Good evening</p>
              <h1 className="pr-12 font-display text-3xl font-semibold tracking-tight text-stone-900 md:text-4xl">Your library</h1>
            </div>
          </Frame>
        </Spec>
        <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <Spec name="Sidebar (iPad / desktop)" source="App.jsx:388" wide note="Shown here at every width. In the app it adds hidden md:flex and only appears from md up."
            code={[C.sidebar, C.sideItem, `on: ${C.sideOn}`, `off: ${C.sideOff}`]}>
            <Frame className="h-96">
              <aside className={C.sidebar}>
                <div className="flex h-11 items-center gap-2.5 px-2">
                  <img src="./logo.png" alt="" className="size-8 rounded-lg" />
                  <span className="font-display text-lg font-semibold text-stone-900">CrossPoint Sync</span>
                </div>
                <nav className="mt-8 space-y-1">
                  {[['Library', LibraryBig, true], ['Clippings', MessageSquareQuote], ['Stats', ChartColumn], ['CrossPaper', Newspaper]].map(([l, Icon, active]) => (
                    <a key={l} href="#nav" className={`${C.sideItem} ${active ? C.sideOn : C.sideOff}`}><Icon className="size-5" strokeWidth={1.75} />{l}</a>
                  ))}
                </nav>
                <div className="mt-auto border-t border-stone-200 pt-4">
                  <a href="#nav" className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${C.sideOff}`}>
                    <SettingsIcon className="size-5 shrink-0" strokeWidth={1.75} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">Settings</span>
                      <span className="block truncate font-mono text-xs text-stone-500">papaya · sync.crosspointreader.com</span>
                    </span>
                  </a>
                </div>
              </aside>
            </Frame>
          </Spec>
          <Spec name="Tab bar (phone)" source="App.jsx:354" wide note="Shown here at every width. In the app it adds md:hidden. On iOS 26 the native tab bar replaces it."
            code={[C.tabBar, C.tabItem, "on: text-brand-600 | off: text-stone-500"]}>
            <Frame className="h-96">
              <nav className={C.tabBar}>
                <div className="mx-auto flex max-w-xl">
                  {[['Library', LibraryBig, true], ['Clippings', MessageSquareQuote], ['Stats', ChartColumn], ['CrossPaper', Newspaper]].map(([l, Icon, active]) => (
                    <a key={l} href="#nav" className={`${C.tabItem} ${active ? 'text-brand-600' : 'text-stone-500'}`}><Icon className="size-6" strokeWidth={1.75} />{l}</a>
                  ))}
                </div>
              </nav>
            </Frame>
          </Spec>
        </div>
      </Section>

      {/* Overlays */}
      <Toaster />
      <RefreshPill active={refresh} />
      {sheet && (
        <Sheet title="Save your new recovery token" onClose={() => setSheet(false)}>
          <p className="mt-3 text-sm/6 text-stone-600">Your old recovery token no longer works. You need this one to reset a forgotten password.</p>
          <div className={C.copyBox}>
            <code className="min-w-0 flex-1 select-all break-all font-mono text-xs text-stone-800">xp1_4f9a2c7e1b3d8f60a5e9</code>
            <button type="button" aria-label="Copy" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-stone-600 active:bg-stone-200"><Copy className="size-4" /></button>
          </div>
          <button type="button" onClick={() => setSheet(false)} className={C.primaryLG}>Done</button>
        </Sheet>
      )}
      {action === 'confirm' && (
        <ActionSheet title="Separate merged copies?" actionLabel="Separate" pendingLabel="Separating…" onConfirm={() => new Promise((r) => setTimeout(r, 800))} onClose={() => setAction(null)}>
          Each copy keeps its own progress from now on.
        </ActionSheet>
      )}
      {action === 'input' && (
        <ActionSheet title="New shelf" actionLabel="Create" pendingLabel="Creating…" inputLabel="Shelf name" onConfirm={() => new Promise((r) => setTimeout(r, 800))} onClose={() => setAction(null)} />
      )}
      {action === 'danger' && (
        <ActionSheet danger title={'Remove "Dune" from your library?'} actionLabel="Remove" pendingLabel="Removing…" onConfirm={() => Promise.reject(new Error('Demo error: the server said no.'))} onClose={() => setAction(null)}>
          Its progress and clippings are deleted too.
        </ActionSheet>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DesignSystem />
  </StrictMode>
)
