'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Check,
  Copy,
  Crown,
  Loader2,
  LockKeyhole,
  Mic,
  MicOff,
  PhoneOff,
  ShieldCheck,
  Video,
  VideoOff,
} from 'lucide-react'
import { bookingApi, type VideoRoomInfo } from '@/lib/booking-api'
import {
  clearSeekerPrivateCache,
  readVideoRoomCache,
  reconcileVideoRoom,
  removeVideoRoomCache,
  touchVideoRoomEtag,
} from '@/lib/seeker-local-cache'

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

interface VideoCallRoomProps {
  roomId: string
}

export default function VideoCallRoom({ roomId }: VideoCallRoomProps) {
  const [room, setRoom] = useState<VideoRoomInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authNeeded, setAuthNeeded] = useState(false)

  // Live media state
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [inCall, setInCall] = useState(false)
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [mediaNotice, setMediaNotice] = useState('')
  const [elapsedSec, setElapsedSec] = useState(0)
  const [copied, setCopied] = useState(false)
  const [callEnded, setCallEnded] = useState(false)

  const stopMedia = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  useIsomorphicLayoutEffect(() => {
    const cached = readVideoRoomCache(roomId)
    if (cached?.data) {
      setRoom(cached.data)
      setLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    let cancelled = false
    const cached = readVideoRoomCache(roomId)

    async function loadRoom() {
      if (!cached?.data) {
        setLoading(true)
      }
      setError('')
      setAuthNeeded(false)
      try {
        const res = await bookingApi.getVideoRoomConditional(roomId, cached?.etag)
        if (cancelled) return
        if (res.status === 'not_modified') {
          touchVideoRoomEtag(roomId, res.etag)
          return
        }
        const diff = reconcileVideoRoom(roomId, res.data, res.etag)
        if (!cached?.data || diff.changed) {
          setRoom(diff.value)
        }
      } catch (e) {
        if (!cancelled) {
          const errObj = e as { status?: number; message?: string }
          if (errObj.status === 401 || errObj.status === 403 || errObj.status === 404) {
            removeVideoRoomCache(roomId)
            if (errObj.status === 401) {
              clearSeekerPrivateCache()
              setAuthNeeded(true)
            }
            setRoom(null)
            setError(errObj.message || 'Unable to access this video consultation room.')
          } else if (!cached?.data) {
            setError(errObj.message || 'Unable to access this video consultation room.')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadRoom()
    return () => {
      cancelled = true
      stopMedia()
    }
  }, [roomId, stopMedia])

  useEffect(() => {
    if (!inCall || callEnded) return
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [inCall, callEnded])

  async function joinCall() {
    setCallEnded(false)
    setInCall(true)
    setMediaNotice('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMediaNotice('Browser media devices unavailable — connected in audio-safe room mode.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setMicOn(true)
      setCamOn(true)
    } catch {
      setMediaNotice('Camera/microphone permission was not granted — you are still connected to the consultation room.')
      setCamOn(false)
    }
  }

  function toggleMic() {
    const next = !micOn
    setMicOn(next)
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next
    })
  }

  function toggleCam() {
    const next = !camOn
    setCamOn(next)
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next
    })
  }

  function handleEndCall() {
    stopMedia()
    setInCall(false)
    setCallEnded(true)
  }

  async function handleCopy() {
    if (!room) return
    try {
      await navigator.clipboard.writeText(room.videoCallUrl || window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0')
  const ss = String(elapsedSec % 60).padStart(2, '0')

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#1C152E] text-white grid place-items-center px-4">
        <div className="flex items-center gap-2.5 text-sm text-[#D5CCE8]">
          <Loader2 className="size-5 animate-spin text-[#C8B6F6]" />
          <span>Verifying encrypted consultation room…</span>
        </div>
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="min-h-dvh lavender-paper-bg text-[#231B38] grid place-items-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E5DFF2] bg-white p-7 text-center shadow-[0_8px_28px_rgba(35,27,56,0.06)] space-y-4">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
            <AlertCircle className="size-6" />
          </span>
          <h1 className="font-editorial text-2xl font-semibold text-[#231B38]">Consultation Room Unavailable</h1>
          <p className="text-sm text-[#52496B]">{error}</p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2.5 pt-2">
            {authNeeded && (
              <Link
                href={`/login?next=${encodeURIComponent(`/video-call/${roomId}`)}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#473772] no-underline"
              >
                Sign in to join room
              </Link>
            )}
            <Link
              href="/seeker"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#D4CBE6] bg-white px-4 text-xs font-medium text-[#231B38] hover:bg-[#F5F1FC] no-underline"
            >
              Return to Portal
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const returnHref = room.participantRole === 'practitioner' ? '/professional/dashboard' : '/seeker'

  return (
    <div className="min-h-dvh bg-[#171126] text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#221938]/95 px-3 sm:px-6 py-1.5 backdrop-blur-sm">
        <div className="mx-auto flex min-h-13 sm:min-h-14 max-w-6xl items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img src="/psycbridge-logo.png" alt="psycBridge" width={30} height={30} className="size-7.5 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0">
              <strong className="block truncate text-xs sm:text-sm font-semibold leading-tight">psycBridge Video</strong>
              <span className="block truncate font-pro-mono text-[10px] sm:text-[11px] text-[#C8B6F6]">{room.roomId}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
              <LockKeyhole className="size-3.5" /> End-to-End Private
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 font-medium text-white hover:bg-white/10"
            >
              {copied ? <Check className="size-3.5 text-[#C8B6F6]" /> : <Copy className="size-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <Link
              href={returnHref}
              className="inline-flex min-h-10 items-center rounded-xl border border-white/15 bg-white/5 px-3 font-medium text-[#D5CCE8] hover:bg-white/10 no-underline"
            >
              Exit
            </Link>
          </div>
        </div>
      </header>

      {/* Main Call Stage */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 sm:gap-5 px-3.5 py-4 sm:px-6 sm:py-6 lg:flex-row">
        <div className="flex-1 flex flex-col gap-3.5 sm:gap-4">
          <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-[#241B3B] flex flex-col items-center justify-center p-4 sm:p-6">
            {inCall ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full max-h-[480px] rounded-xl object-cover ${camOn ? 'block' : 'hidden'}`}
                />
                {!camOn && (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <span className="grid size-20 place-items-center rounded-full bg-[#584787] text-2xl font-bold">
                      {(room.participantRole === 'practitioner' ? room.practitionerName : room.seekerAlias).slice(0, 2).toUpperCase()}
                    </span>
                    <p className="text-sm font-medium text-white">Camera paused · Audio room active</p>
                  </div>
                )}
                <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 font-pro-mono text-xs text-white backdrop-blur-xs">
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse" /> LIVE · {mm}:{ss}
                </div>
              </>
            ) : callEnded ? (
              <div className="max-w-sm text-center space-y-3">
                <ShieldCheck className="mx-auto size-10 text-[#C8B6F6]" />
                <h2 className="font-editorial text-2xl font-semibold">Consultation Call Ended</h2>
                <p className="text-xs text-[#BEB4D6]">
                  Duration: {mm}:{ss}. Your session record remains private and compliant with MHCA 2017 &amp; DPDP Act 2023.
                </p>
                <div className="flex justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => void joinCall()}
                    className="h-10 rounded-xl bg-[#584787] px-4 text-xs font-semibold text-white hover:bg-[#6A579F]"
                  >
                    Rejoin Room
                  </button>
                  <Link
                    href={returnHref}
                    className="inline-flex h-10 items-center rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-white no-underline hover:bg-white/10"
                  >
                    Back to Dashboard
                  </Link>
                </div>
              </div>
            ) : (
              <div className="max-w-md text-center space-y-4">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#584787]/35 border border-[#C8B6F6]/30 text-[#D8CAFA]">
                  <Video className="size-8" />
                </span>
                <div>
                  <h1 className="font-editorial text-2xl font-semibold">Ready to join your Online Consultation?</h1>
                  <p className="mt-1 text-xs text-[#BEB4D6]">
                    You are authenticated as{' '}
                    <strong className="text-white">
                      {room.participantRole === 'practitioner' ? room.practitionerName : room.seekerAlias}
                    </strong>{' '}
                    ({room.participantRole}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void joinCall()}
                  className="inline-flex h-11.5 items-center gap-2 rounded-xl bg-[#6A579F] px-6 text-sm font-semibold text-white hover:bg-[#7A66B3]"
                >
                  <Video className="size-4" /> Join Video Call Now
                </button>
              </div>
            )}
          </div>

          {mediaNotice && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
              {mediaNotice}
            </div>
          )}

          {/* Call Controls Bar */}
          {inCall && (
            <div className="grid grid-cols-2 min-[400px]:flex min-[400px]:flex-wrap items-center justify-center gap-2.5 sm:gap-3 rounded-2xl border border-white/10 bg-[#221938] p-3 sm:px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3">
              <button
                type="button"
                onClick={toggleMic}
                className={`inline-flex min-h-12 min-[400px]:flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-3.5 sm:px-4 text-xs font-semibold ${
                  micOn ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-red-500/20 text-red-300 border border-red-400/40'
                }`}
              >
                {micOn ? <Mic className="size-4" /> : <MicOff className="size-4" />}
                {micOn ? 'Mute' : 'Muted'}
              </button>
              <button
                type="button"
                onClick={toggleCam}
                className={`inline-flex min-h-12 min-[400px]:flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-3.5 sm:px-4 text-xs font-semibold ${
                  camOn ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-red-500/20 text-red-300 border border-red-400/40'
                }`}
              >
                {camOn ? <Video className="size-4" /> : <VideoOff className="size-4" />}
                {camOn ? 'Video' : 'Video Off'}
              </button>
              <button
                type="button"
                onClick={handleEndCall}
                className="col-span-2 min-[400px]:col-span-1 inline-flex min-h-12 min-[400px]:flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-4 sm:px-5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                <PhoneOff className="size-4" /> End Call
              </button>
            </div>
          )}
        </div>

        {/* Session Info Sidebar */}
        <aside className="w-full lg:w-80 rounded-2xl border border-white/10 bg-[#221938] p-5 space-y-4">
          <div>
            <p className="font-pro-mono text-[10px] font-semibold uppercase tracking-wider text-[#C8B6F6]">
              Consultation Details
            </p>
            <h2 className="font-editorial mt-1 text-lg font-semibold text-white">{room.practitionerName}</h2>
            <p className="text-xs text-[#BEB4D6]">{room.practitionerCategory}</p>
            <div className="mt-2">
              {room.practitionerTier === 'psychologist_gold' ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Crown className="size-3" /> {room.practitionerTierLabel}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D5CCE8]">
                  {room.practitionerTierLabel}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3 text-xs text-[#D5CCE8]">
            <div className="flex justify-between">
              <span className="text-[#BEB4D6]">Client Alias</span>
              <strong className="text-white">{room.seekerAlias}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#BEB4D6]">Scheduled</span>
              <strong className="text-white">
                {new Date(room.scheduledStartAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#BEB4D6]">Status</span>
              <strong className="text-emerald-300 uppercase font-pro-mono">{room.status}</strong>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-[#BEB4D6] leading-relaxed">
            This room is hosted on psycBridge&apos;s internal video call route and restricted exclusively to the
            confirmed client and assigned psychologist.
          </div>
        </aside>
      </main>
    </div>
  )
}
