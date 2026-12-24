'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  HeartHandshake,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Phone,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import {
  api,
  clearListenerSession,
  getListenerSession,
  timeAgo,
  waitMinOf,
  type ChatMsg,
  type ListenerSession,
  type QueueCase,
} from '@/lib/api'

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LS'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function lsGet<T>(k: string, fb: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? 'null')
    return v ?? fb
  } catch {
    return fb
  }
}

const SAMPLE_CLIENTS = [
  {
    alias: 'SunlitPine',
    lang: 'English',
    risk: 'Medium',
    time: 'Today, 7:12 PM',
    hop: 'You',
    diagnosis: 'Anxiety symptoms',
    lastSeen: 'Today, 7:12 PM',
    sessions: 8,
    summary: 'Working through exam pressure and sleep disruption.',
    history: ['Listener check-in completed', 'Breathing routine shared', 'Follow-up scheduled'],
  },
  {
    alias: 'MangoRiver',
    lang: 'Hindi',
    risk: 'High',
    time: 'Yesterday, 9:18 PM',
    hop: 'You',
    diagnosis: 'Acute stress response',
    lastSeen: 'Yesterday, 9:18 PM',
    sessions: 12,
    summary: 'Feeling overwhelmed after a difficult week.',
    history: ['Safety check completed', 'High-risk handoff sent to Dr. Mehta', 'Supervision review pending'],
  },
  {
    alias: 'SoftCloud',
    lang: 'Hindi',
    risk: 'Low',
    time: 'Mon, 8:40 PM',
    hop: 'You → Dr. N',
    diagnosis: 'Low mood',
    lastSeen: 'Mon, 8:40 PM',
    sessions: 5,
    summary: 'Building a steady support routine with weekly listening.',
    history: ['First conversation completed', 'Resource brief shared', 'Case reviewed with Dr. N'],
  },
]

function RiskBadge({ risk }: { risk: string }) {
  const r = (risk || 'low').toLowerCase()
  const cls =
    r === 'high'
      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
      : r === 'medium'
        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
        : 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
  const label = r === 'high' ? 'High' : r === 'medium' ? 'Medium' : 'Low'
  return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${cls}`}>{label}</span>
}

interface Session {
  session_id: string
  alias: string
  lang: string
  risk: string
  kind: string
}

interface Owned {
  alias: string
  lang: string
  risk: string
  time: string
}

export function ListenerDesk() {
  const router = useRouter()
  const [authChecking, setAuthChecking] = useState(true)
  const [listener, setListener] = useState<ListenerSession | null>(null)
  const [availability, setAvailability] = useState<'Available' | 'Paused' | 'Full'>('Available')
  const [activeQueue, setActiveQueue] = useState<QueueCase[]>([])
  const [queueLen, setQueueLen] = useState(0)
  const [onlineCount, setOnlineCount] = useState(0)
  const [session, setSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [draft, setDraft] = useState('')
  const [activeNav, setActiveNav] = useState('Desk')
  const [note, setNote] = useState('')
  const [ended, setEnded] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [owned, setOwned] = useState<Owned[]>([])
  const [seen, setSeen] = useState<string[]>([])
  const [err, setErr] = useState('')
  const [selectedClient, setSelectedClient] = useState<(typeof SAMPLE_CLIENTS)[number] | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [notice, setNotice] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [showMore, setShowMore] = useState(false)

  const online = availability === 'Available'

  const announce = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2400)
  }

  const queueLabel = useMemo(
    () => (availability === 'Available' ? 'You are visible in the queue' : 'New cases are paused'),
    [availability],
  )

  const directory = useMemo(() => {
    const live = owned
      .filter((o) => !SAMPLE_CLIENTS.some((c) => c.alias === o.alias))
      .map((o) => ({
        alias: o.alias,
        lang: o.lang,
        risk: o.risk,
        time: o.time,
        hop: 'You',
        diagnosis: 'Listening support',
        lastSeen: o.time,
        sessions: 1,
        summary: 'Accepted from the live queue.',
        history: ['Accepted from the live queue'],
      }))
    return [...live, ...SAMPLE_CLIENTS]
  }, [owned])

  const listenerId = listener?.listenerId || 'listener-1'
  const listenerName = listener?.displayName || 'Supervised Listener'
  const listenerInitials = initialsOf(listenerName)

  useEffect(() => {
    const sess = getListenerSession()
    if (!sess) {
      router.replace('/listener/login?reason=session_required')
      return
    }
    setListener(sess)
    setSeen(lsGet<string[]>(`pb_seen_${sess.listenerId}`, []))
    setOwned(lsGet<Owned[]>(`pb_clients_${sess.listenerId}`, []))
    setAuthChecking(false)
  }, [router])

  const refreshQueue = useCallback(async () => {
    try {
      const q = await api.queue()
      const cases = [...(q.cases || [])].sort((a, b) => {
        const rank = (c: QueueCase) =>
          (c.risk || '').toLowerCase() === 'high' ? 0 : waitMinOf(c.created_at) > 15 ? 1 : 2
        return rank(a) - rank(b) || +new Date(a.created_at) - +new Date(b.created_at)
      })
      setActiveQueue(cases)
      setQueueLen(q.queue_len ?? cases.length)
      setOnlineCount(q.online_listeners?.length ?? 0)
      setErr('')
    } catch (e) {
      setErr((e as Error).message)
    }
  }, [])

  useEffect(() => {
    if (!listener) return
    const apiMode = availability === 'Available' ? 'available' : availability === 'Paused' ? 'paused' : 'full'
    api.availability(listener.listenerId, apiMode).catch(() => {})
    refreshQueue()
    const hb =
      availability === 'Available'
        ? setInterval(() => api.availability(listener.listenerId, 'available').catch(() => {}), 30000)
        : null
    const q = setInterval(refreshQueue, availability === 'Available' ? 5000 : 8000)
    return () => {
      if (hb) clearInterval(hb)
      clearInterval(q)
    }
  }, [listener, availability, refreshQueue])

  useEffect(() => {
    if (!session || ended) return
    let stop = false
    const tick = async () => {
      try {
        const j = await api.getMessages(session.session_id)
        if (!stop) {
          setMessages(j.messages || [])
          if (j.ended) setEnded(true)
        }
      } catch {
        /* ignore transient poll errors */
      }
    }
    tick()
    const t = setInterval(tick, 2000)
    return () => {
      stop = true
      clearInterval(t)
    }
  }, [session, ended])

  async function handleSignOut() {
    if (listener) {
      await api.availability(listener.listenerId, 'paused').catch(() => {})
    }
    clearListenerSession()
    router.replace('/listener/login')
  }

  useEffect(() => {
    if (!session || ended) return
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [session, ended])

  const minsLeft = startedAt ? Math.max(0, 10 - (now - startedAt) / 60000) : 10

  async function acceptCase(caseId: string) {
    setErr('')
    if (!online) {
      setErr('Go Available first — Full means hidden from routing.')
      return
    }
    try {
      const j = await api.accept({ case_id: caseId, listener_id: listenerId })
      const returning = lsGet<string[]>(`pb_seen_${listenerId}`, []).includes(j.alias)
      setSession({
        session_id: j.session_id,
        alias: j.alias,
        lang: j.lang,
        risk: j.risk,
        kind: returning ? 'Returning' : 'First time',
      })
      setMessages([])
      setEnded(false)
      setNote('')
      setStartedAt(Date.now())
      const stamp = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
      const prev = lsGet<Owned[]>(`pb_clients_${listenerId}`, [])
      if (!prev.some((c) => c.alias === j.alias)) {
        const next = [{ alias: j.alias, lang: j.lang, risk: j.risk, time: stamp }, ...prev].slice(0, 30)
        localStorage.setItem(`pb_clients_${listenerId}`, JSON.stringify(next))
        setOwned(next)
      }
      const s = [...lsGet<string[]>(`pb_seen_${listenerId}`, []), j.alias]
      localStorage.setItem(`pb_seen_${listenerId}`, JSON.stringify(s))
      setSeen(s)
      refreshQueue()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  function acceptNext() {
    const next = activeQueue[0]
    if (!next) return
    acceptCase(next.id)
  }

  async function send() {
    const body = draft.trim()
    if (!body || !session || ended) return
    setDraft('')
    try {
      await api.postMessage({ session_id: session.session_id, sender: 'listener', body })
      const j = await api.getMessages(session.session_id)
      setMessages(j.messages || [])
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  async function endSession() {
    if (!session) return
    try {
      await api.endSession({ session_id: session.session_id })
      setEnded(true)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  function closeSession() {
    if (note.trim() && session) {
      const key = `pb_notes_${listenerId}`
      const prev = lsGet<{ at: string; alias: string; text: string }[]>(key, [])
      prev.push({ at: new Date().toISOString(), alias: session.alias, text: note.trim() })
      localStorage.setItem(key, JSON.stringify(prev))
    }
    setSession(null)
    setMessages([])
    setNote('')
  }

  if (authChecking || !listener) {
    return (
      <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] grid place-items-center px-4">
        <div className="flex items-center gap-2 text-sm text-[#52496B]">
          <Loader2 className="size-4 animate-spin text-[#584787]" />
          <span>Opening Listener Desk…</span>
        </div>
      </div>
    )
  }

  const kindOf = (nickname: string) => (seen.includes(nickname) ? 'Returning' : 'First time')

  const navItems: Array<[string, React.ComponentType<{ className?: string }>, string?]> = [
    ['Desk', LayoutDashboard],
    ['Analytics', BarChart3],
    ['My clients', Users],
    ['Schedule', Clock3],
    ['Briefs', BookOpen, '2'],
    ['Settings', Settings2],
  ]

  return (
    <div className="min-h-screen bg-[#F9F5FA] text-[#231B38] flex">
      {/* Clean White Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[#E8DFEE] bg-white transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-18 px-2.5 py-5' : 'w-60 px-4 py-5'
        }`}
      >
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          className="flex items-center gap-2.5 text-left mb-6"
          aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
        >
          <img src="/psycbridge-logo.png" alt="psycBridge" width={32} height={32} className="size-8 shrink-0 rounded-lg object-cover" />
          {!sidebarCollapsed && (
            <span>
              <strong className="block text-sm font-semibold leading-tight text-[#231B38]">psycBridge</strong>
              <span className="block text-[11px] text-[#6B6285]">Listener Desk</span>
            </span>
          )}
        </button>

        {!sidebarCollapsed ? (
          <div className="mb-5 flex items-center gap-2.5 rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#584787] text-xs font-semibold text-white">
              {listenerInitials}
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block truncate text-xs font-semibold text-[#231B38]">{listenerName}</strong>
              <span className="block truncate text-[11px] text-[#6B6285]">
                {listener.phone ? `+91 ${listener.phone}` : 'Supervised listener'}
              </span>
            </div>
            <span className={`size-2 rounded-full ${online ? 'bg-[#059669]' : 'bg-[#D97706]'}`} />
          </div>
        ) : (
          <div className="mb-5 flex justify-center">
            <span className="grid size-8 place-items-center rounded-full bg-[#584787] text-xs font-semibold text-white">
              {listenerInitials}
            </span>
          </div>
        )}

        <nav className="flex-1 space-y-1" aria-label="Main navigation">
          {navItems.map(([label, Icon, badge]) => {
            const active = activeNav === label
            return (
              <button
                key={label}
                type="button"
                onClick={() => setActiveNav(label)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#FCEBF0] text-[#584787] font-semibold'
                    : 'text-[#52496B] hover:bg-[#FAF6FB] hover:text-[#231B38]'
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <Icon className="size-4 shrink-0" />
                {!sidebarCollapsed && <span className="flex-1 text-left">{label}</span>}
                {!sidebarCollapsed && badge && (
                  <span className="rounded bg-[#584787] px-1.5 py-0.5 text-[10px] font-semibold text-white">{badge}</span>
                )}
              </button>
            )
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="mt-4 space-y-3 border-t border-[#E8DFEE] pt-4">
            <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-[#065F46]">
                <ShieldCheck className="size-3.5 text-[#059669]" /> Supervision active
              </p>
              <p className="mt-1 text-[11px] text-[#047857]">Escalate high-risk cases immediately.</p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-10 border-b border-[#E8DFEE] bg-white">
          <div className="mx-auto flex min-h-14 sm:min-h-15 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6 py-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#6B6285] min-w-0">
              <span className="font-semibold text-[#231B38] md:hidden truncate">psycBridge</span>
              <span className="hidden md:inline">Listener Desk</span>
              <ChevronRight className="size-3.5 shrink-0" />
              <strong className="text-[#231B38] truncate">{activeNav}</strong>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {showSearch && (
                <input
                  className="hidden sm:block h-9 w-36 rounded-lg border border-[#D8CBE6] bg-white px-2.5 text-xs text-[#231B38] outline-none focus:border-[#584787]"
                  placeholder="Search…"
                  autoFocus
                  onChange={(e) => e.target.value && announce(`Searching "${e.target.value}"`)}
                />
              )}
              <button
                type="button"
                aria-label="Search"
                onClick={() => setShowSearch((s) => !s)}
                className="grid size-10 sm:size-9 place-items-center rounded-lg border border-[#E8DFEE] bg-white text-[#52496B] hover:bg-[#FAF6FB]"
              >
                <Search className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => announce('No new notifications')}
                className="grid size-10 sm:size-9 place-items-center rounded-lg border border-[#E8DFEE] bg-white text-[#52496B] hover:bg-[#FAF6FB]"
              >
                <Bell className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-10 sm:min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D8CBE6] bg-white px-2.5 sm:px-3 text-xs font-medium text-[#52496B] hover:text-[#231B38]"
              >
                <LogOut className="size-3.5 shrink-0" /> <span className="hidden min-[360px]:inline">Sign out</span>
              </button>
            </div>
          </div>

          {/* Mobile Search Input Row */}
          {showSearch && (
            <div className="border-t border-[#E8DFEE] bg-[#FAF6FB] px-3.5 py-2 sm:hidden">
              <input
                className="h-10 w-full rounded-lg border border-[#D8CBE6] bg-white px-3 text-xs text-[#231B38] outline-none focus:border-[#584787]"
                placeholder="Search queue or clients…"
                autoFocus
                onChange={(e) => e.target.value && announce(`Searching "${e.target.value}"`)}
              />
            </div>
          )}

          {/* Mobile Scrollable Section Navigation */}
          <nav
            aria-label="Listener sections"
            className="flex items-center gap-1.5 overflow-x-auto border-t border-[#E8DFEE] bg-[#FAF6FB] px-3.5 py-2 no-scrollbar md:hidden"
          >
            {navItems.map(([label, Icon, badge]) => (
              <button
                key={label}
                type="button"
                onClick={() => setActiveNav(label)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
                  activeNav === label
                    ? 'border-[#584787] bg-[#584787] text-white font-semibold'
                    : 'border-[#D8CBE6] bg-white text-[#3B2D5C]'
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{label}</span>
                {badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      activeNav === label ? 'bg-white/20 text-white' : 'bg-[#584787] text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 sm:py-6 space-y-5 sm:space-y-6">

          {activeNav === 'Desk' && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-pro-mono text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                    <span className="size-2 rounded-full bg-[#059669]" /> Live Pilot Queue
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#231B38]">
                    Your desk, at your pace.
                  </h1>
                  <p className="mt-1 text-sm text-[#52496B]">
                    Priority-sorted talk requests during nightly Talk Hours (7–11 PM IST).
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => announce('Supervisor escalation is available 24/7 during shifts.')}
                    className="h-9 rounded-lg border border-[#D8CBE6] bg-white px-3 text-xs font-medium text-[#52496B] hover:bg-[#FAF6FB]"
                  >
                    Need help?
                  </button>
                </div>
              </div>

              {/* Availability Switcher */}
              <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E8DFEE] bg-white p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid size-10 place-items-center rounded-lg ${
                      availability === 'Available'
                        ? 'bg-[#ECFDF5] text-[#059669]'
                        : availability === 'Paused'
                          ? 'bg-[#FFFBEB] text-[#B45309]'
                          : 'bg-[#FEF2F2] text-[#DC2626]'
                    }`}
                  >
                    <Activity className="size-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6285]">Your status</p>
                    <h2 className="text-base font-semibold text-[#231B38]">{availability}</h2>
                    <p className="text-xs text-[#6B6285]">{queueLabel}</p>
                  </div>
                </div>

                <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
                  {(['Available', 'Paused', 'Full'] as const).map((st) => {
                    const active = availability === st
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAvailability(st)}
                        className={`inline-flex min-h-11 sm:min-h-9.5 items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3.5 py-2 text-xs font-medium transition-colors ${
                          active
                            ? st === 'Available'
                              ? 'border-[#584787] bg-[#584787] text-white'
                              : st === 'Paused'
                                ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                                : 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                            : 'border-[#D8CBE6] bg-white text-[#52496B] hover:bg-[#FAF6FB]'
                        }`}
                      >
                        {st === 'Available' ? (
                          <span className={`size-2 rounded-full ${active ? 'bg-white' : 'bg-[#059669]'}`} />
                        ) : st === 'Paused' ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <X className="size-3.5" />
                        )}
                        {st}
                      </button>
                    )
                  })}
                </div>
              </section>

              {err && (
                <div className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{err} (Backend API: port 3000)</span>
                </div>
              )}

              {/* Metrics Row */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-4">
                  <span className="text-xs text-[#6B6285]">Waiting now</span>
                  <strong className="font-pro-mono mt-1.5 block text-2xl font-semibold text-[#231B38]">{queueLen}</strong>
                  <span className="text-xs text-[#6B6285]">{onlineCount} listener(s) online</span>
                </div>
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-4">
                  <span className="text-xs text-[#6B6285]">Clients helped</span>
                  <strong className="font-pro-mono mt-1.5 block text-2xl font-semibold text-[#231B38]">24</strong>
                  <span className="text-xs text-[#6B6285]">this month</span>
                </div>
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-4">
                  <span className="text-xs text-[#6B6285]">Active hours</span>
                  <strong className="font-pro-mono mt-1.5 block text-2xl font-semibold text-[#231B38]">18h 40m</strong>
                  <span className="text-xs text-[#6B6285]">this month</span>
                </div>
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-4">
                  <span className="text-xs text-[#6B6285]">Current status</span>
                  <strong className="mt-1.5 block text-lg font-semibold text-[#231B38]">{availability}</strong>
                  <span className="text-xs text-[#6B6285]">{online ? 'Visible to seekers' : 'Not accepting cases'}</span>
                </div>
              </div>

              {/* Queue + Next Up / Clients */}
              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] items-start">
                <section className="rounded-xl border border-[#E8DFEE] bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#E8DFEE] px-5 py-4">
                    <div>
                      <h2 className="text-sm font-semibold text-[#231B38]">People waiting</h2>
                      <p className="text-xs text-[#6B6285]">Priority-sorted automatically (risk, wait duration).</p>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="More options"
                        onClick={() => setShowMore((o) => !o)}
                        className="grid size-8 place-items-center rounded-lg border border-[#E8DFEE] bg-white text-[#52496B] hover:bg-[#FAF6FB]"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                      {showMore && (
                        <div className="absolute right-0 top-9 z-20 w-40 rounded-lg border border-[#E8DFEE] bg-white p-1 shadow-md text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setShowMore(false)
                              announce('Sorted by priority.')
                            }}
                            className="block w-full rounded px-2.5 py-1.5 text-left text-[#3B2D5C] hover:bg-[#FAF6FB]"
                          >
                            Sort by priority
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowMore(false)
                              refreshQueue()
                              announce('Queue refreshed.')
                            }}
                            className="block w-full rounded px-2.5 py-1.5 text-left text-[#3B2D5C] hover:bg-[#FAF6FB]"
                          >
                            Refresh queue
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {activeQueue.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-[#6B6285]">
                      Nobody waiting right now. Stay Available to pick up the next case.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8DFEE]">
                      {activeQueue.map((person, index) => (
                        <article key={person.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-[#FAF6FB]">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-pro-mono text-xs text-[#8D84A6]">{String(index + 1).padStart(2, '0')}</span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-sm font-semibold text-[#231B38]">{person.nickname}</strong>
                                <RiskBadge risk={person.risk} />
                                <span className="text-[11px] text-[#6B6285]">{kindOf(person.nickname)}</span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#6B6285]">
                                Greet in {person.lang === 'hi' ? 'Hindi' : 'English'} · waiting {timeAgo(person.created_at)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => acceptCase(person.id)}
                            className="min-h-10.5 w-full sm:w-auto shrink-0 rounded-lg bg-[#584787] px-4 py-2 text-xs font-medium text-white hover:bg-[#473772]"
                          >
                            Accept
                          </button>
                        </article>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-[#E8DFEE] bg-[#FAF6FB] px-5 py-3 text-xs text-[#6B6285]">
                    <span>Auto-refreshing every 5s</span>
                    <button type="button" onClick={refreshQueue} className="font-semibold text-[#584787] hover:underline">
                      Refresh now
                    </button>
                  </div>
                </section>

                <aside className="space-y-6">
                  <section className="rounded-xl border border-[#E8DFEE] bg-white p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-pro-mono text-[11px] font-medium uppercase tracking-wider text-[#6B6285]">Next Up</p>
                        <h2 className="text-lg font-semibold text-[#231B38]">{activeQueue[0]?.nickname ?? 'No one waiting'}</h2>
                      </div>
                      <span className="rounded bg-[#FCEBF0] px-2 py-0.5 text-[11px] font-semibold text-[#584787]">Priority</span>
                    </div>

                    {activeQueue[0] ? (
                      <>
                        <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-3 text-xs text-[#52496B]">
                          <strong className="block text-[#231B38]">Before you accept</strong>
                          <span className="mt-0.5 block">
                            {kindOf(activeQueue[0].nickname)} · {activeQueue[0].lang} · waiting {timeAgo(activeQueue[0].created_at)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={acceptNext}
                          disabled={!online}
                          className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-lg bg-[#584787] text-sm font-medium text-white hover:bg-[#473772] disabled:opacity-50"
                        >
                          <HeartHandshake className="size-4" />
                          {online ? 'Accept next' : 'Go Available to accept'}
                        </button>
                      </>
                    ) : (
                      <div className="rounded-lg border border-[#E8DFEE] bg-[#FAF6FB] p-4 text-center text-xs text-[#6B6285]">
                        You are caught up. Keep status Available for walk-ins.
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-[#E8DFEE] bg-white p-5">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E8DFEE]">
                      <div>
                        <h2 className="text-sm font-semibold text-[#231B38]">My clients</h2>
                        <p className="text-xs text-[#6B6285]">Owned cases, alias-only.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveNav('My clients')}
                        className="text-xs font-semibold text-[#584787] hover:underline"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="divide-y divide-[#E8DFEE]">
                      {directory.slice(0, 4).map((client) => (
                        <button
                          key={client.alias}
                          type="button"
                          onClick={() => setSelectedClient(client)}
                          className="flex w-full items-center justify-between py-3 text-left hover:bg-[#FAF6FB] px-1 rounded"
                        >
                          <div>
                            <strong className="block text-xs font-semibold text-[#231B38]">{client.alias}</strong>
                            <span className="text-[11px] text-[#6B6285]">
                              {client.lang} · {client.time}
                            </span>
                          </div>
                          <RiskBadge risk={client.risk} />
                        </button>
                      ))}
                    </div>
                  </section>
                </aside>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[#E8DFEE] bg-white px-4 py-3 text-xs text-[#52496B]">
                <span className="flex items-start sm:items-center gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-[#059669] mt-0.5 sm:mt-0" />
                  <span>
                    <strong>Listener boundaries:</strong> Support and escalate safety risks; no medical diagnosis or prescribing.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => announce('Boundaries: listen without diagnosing and escalate safety risks.')}
                  className="inline-flex min-h-9 shrink-0 items-center font-semibold text-[#584787] hover:underline"
                >
                  Read boundaries
                </button>
              </div>
            </>
          )}

          {activeNav === 'My clients' && (
            <section className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <h1 className="text-2xl font-semibold text-[#231B38]">My clients ({directory.length})</h1>
                  <p className="text-sm text-[#52496B]">Supervised caseload history — alias-protected.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {directory.map((c) => (
                  <button
                    key={c.alias}
                    type="button"
                    onClick={() => setSelectedClient(c)}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#E8DFEE] bg-white p-5 text-left hover:border-[#8D84A6]"
                  >
                    <div>
                      <strong className="text-sm font-semibold text-[#231B38]">{c.alias}</strong>
                      <p className="mt-0.5 text-xs text-[#6B6285]">
                        {c.lang} · {c.lastSeen}
                      </p>
                      <p className="mt-2 text-xs text-[#52496B]">{c.summary}</p>
                    </div>
                    <RiskBadge risk={c.risk} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeNav === 'Analytics' && (
            <section className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold text-[#231B38]">Weekly listening pulse</h1>
                <p className="text-sm text-[#52496B]">Conversations held, hours logged, and follow-up handoffs.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-5">
                  <span className="text-xs text-[#6B6285]">Listening hours</span>
                  <strong className="font-pro-mono mt-1 block text-2xl font-semibold text-[#231B38]">18.5</strong>
                  <span className="text-xs text-[#059669]">+12% from last week</span>
                </div>
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-5">
                  <span className="text-xs text-[#6B6285]">Conversations held</span>
                  <strong className="font-pro-mono mt-1 block text-2xl font-semibold text-[#231B38]">31</strong>
                  <span className="text-xs text-[#6B6285]">9 returning seekers</span>
                </div>
                <div className="rounded-xl border border-[#E8DFEE] bg-white p-5">
                  <span className="text-xs text-[#6B6285]">Follow-ups closed</span>
                  <strong className="font-pro-mono mt-1 block text-2xl font-semibold text-[#231B38]">11</strong>
                  <span className="text-xs text-[#6B6285]">89% completed on time</span>
                </div>
              </div>
            </section>
          )}

          {activeNav === 'Schedule' && (
            <section className="rounded-xl border border-[#E8DFEE] bg-white p-6 space-y-4">
              <h1 className="text-xl font-semibold text-[#231B38]">Today&apos;s shift schedule</h1>
              <div className="divide-y divide-[#E8DFEE]">
                {[
                  { time: '09:30 AM', title: 'Listener desk shift', detail: 'Available for Talk Now queue · 2 hrs' },
                  { time: '12:30 PM', title: 'Decompression break', detail: '30 min recovery window' },
                  { time: '04:00 PM', title: 'Supervision check-in with Dr. Mehta', detail: 'Review escalated cases · 45 min' },
                ].map((item) => (
                  <div key={item.time} className="flex items-center justify-between py-3.5">
                    <div>
                      <strong className="block text-sm font-medium text-[#231B38]">{item.title}</strong>
                      <span className="text-xs text-[#6B6285]">{item.detail}</span>
                    </div>
                    <span className="font-pro-mono text-xs font-medium text-[#584787]">{item.time}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeNav === 'Briefs' && (
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  tag: 'Urgent',
                  title: 'When a case feels critical',
                  body: 'Run the safety check, stay grounded, and trigger a clinical handoff immediately.',
                },
                {
                  tag: 'Toolkit',
                  title: 'Reflective listening prompts',
                  body: 'Validate distress without rushing toward premature advice.',
                },
                {
                  tag: 'Circle Handoff',
                  title: 'Writing clean referral briefs',
                  body: 'Summarize triggers and support goals cleanly so clients never repeat their story.',
                },
              ].map((b) => (
                <article key={b.title} className="rounded-xl border border-[#E8DFEE] bg-white p-5 flex flex-col justify-between gap-4">
                  <div>
                    <span className="rounded bg-[#FCEBF0] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#584787]">
                      {b.tag}
                    </span>
                    <h2 className="mt-2.5 text-sm font-semibold text-[#231B38]">{b.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#52496B]">{b.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => announce(`Opened "${b.title}"`)}
                    className="text-left text-xs font-semibold text-[#584787] hover:underline"
                  >
                    Read brief →
                  </button>
                </article>
              ))}
            </section>
          )}

          {activeNav === 'Settings' && (
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                { title: 'Notifications', sub: 'Shift and handoff alerts enabled', state: 'On' },
                { title: 'Privacy mode', sub: 'Alias-only workspace enforced', state: 'Protected' },
                { title: 'Theme', sub: 'High-contrast clinical light UI', state: 'Light' },
              ].map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => announce(`${s.title}: ${s.state}`)}
                  className="rounded-xl border border-[#E8DFEE] bg-white p-5 text-left hover:border-[#8D84A6]"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-sm font-semibold text-[#231B38]">{s.title}</strong>
                    <span className="text-xs font-semibold text-[#059669]">{s.state}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#6B6285]">{s.sub}</p>
                </button>
              ))}
            </section>
          )}
        </main>
      </div>

      {/* Notice Toast */}
      {notice && (
        <div
          className="fixed bottom-5 right-5 z-40 rounded-lg border border-[#584787] bg-white px-4 py-2.5 text-xs font-medium text-[#231B38] shadow-lg"
          role="status"
        >
          {notice}
        </div>
      )}

      {/* Client History Modal */}
      {selectedClient && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedClient(null)
          }}
        >
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-xl border border-[#E8DFEE] bg-white p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-pro-mono text-[11px] uppercase tracking-wider text-[#6B6285]">Client History</p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#231B38]">{selectedClient.alias}</h2>
                <p className="mt-1 text-xs text-[#6B6285] flex items-center gap-2">
                  {selectedClient.lang} <RiskBadge risk={selectedClient.risk} />
                </p>
              </div>
              <button
                type="button"
                aria-label="Close client history"
                onClick={() => setSelectedClient(null)}
                className="grid size-10 place-items-center rounded-lg text-[#6B6285] hover:bg-[#F3ECF8]"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="text-sm text-[#3B2D5C]">{selectedClient.summary}</p>
            <div className="divide-y divide-[#E8DFEE] rounded-lg border border-[#E8DFEE] bg-[#FAF6FB]">
              {selectedClient.history.map((h, i) => (
                <div key={h} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                  <span className="font-pro-mono text-[#584787]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-medium text-[#231B38]">{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Listening Session Modal */}
      {session && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-xl border border-[#E8DFEE] bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E8DFEE] px-4 sm:px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#059669] min-w-0">
                <span className="size-2 shrink-0 rounded-full bg-[#059669]" />
                <span className="truncate">Live Session · {session.alias} ({session.lang})</span>
              </div>
              <span className="font-pro-mono shrink-0 text-sm font-semibold text-[#231B38]">{minsLeft.toFixed(0)}m left</span>
            </div>

            <div className="flex h-[min(50dvh,380px)] min-h-[220px] sm:h-72 flex-col gap-2.5 overflow-y-auto overscroll-contain bg-[#FAF6FB] p-3.5 sm:p-4">
              {messages.length === 0 && (
                <p className="my-auto text-center text-xs text-[#6B6285]">No messages yet — greet gently.</p>
              )}
              {minsLeft <= 2 && !ended && (
                <p className="rounded-md bg-[#FFFBEB] px-3 py-1.5 text-center text-xs text-[#B45309]">
                  Wrap nudge: &ldquo;We have 2 min left. One small step for tomorrow?&rdquo;
                </p>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[78%] rounded-xl px-3.5 py-2 text-sm ${
                    m.sender === 'listener'
                      ? 'self-end bg-[#584787] text-white'
                      : 'self-start border border-[#E8DFEE] bg-white text-[#231B38]'
                  }`}
                >
                  {m.body}
                </div>
              ))}
            </div>

            {ended ? (
              <div className="border-t border-[#E8DFEE] p-4 space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                  <Check className="size-4" /> Session ended. Optional private end-note:
                </p>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Stored locally in your browser…"
                  className="w-full rounded-lg border border-[#D8CBE6] bg-white p-2.5 text-xs outline-none focus:border-[#584787]"
                  rows={3}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={closeSession}
                    className="h-9 rounded-lg border border-[#D8CBE6] bg-white px-3.5 text-xs font-medium text-[#3B2D5C]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={closeSession}
                    className="h-9 rounded-lg bg-[#584787] px-4 text-xs font-medium text-white"
                  >
                    Save &amp; close
                  </button>
                </div>
              </div>
            ) : (
              <div className="border-t border-[#E8DFEE] p-4 space-y-3">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    send()
                  }}
                >
                  <button
                    type="button"
                    aria-label="Audio status"
                    className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#D8CBE6] bg-white text-[#52496B]"
                  >
                    <Phone className="size-4" />
                  </button>
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a supportive reply…"
                    maxLength={2000}
                    className="h-10 flex-1 rounded-lg border border-[#D8CBE6] bg-white px-3 text-sm outline-none focus:border-[#584787]"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-[#584787] px-4 text-xs font-medium text-white hover:bg-[#473772]"
                  >
                    Send
                  </button>
                </form>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6B6285]">Listener, not doctor — no diagnosis/Rx</span>
                  <button
                    type="button"
                    onClick={endSession}
                    className="font-semibold text-[#DC2626] hover:underline"
                  >
                    End session
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default ListenerDesk
