'use client'

import { useEffect, useState, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { useMatchSocket } from '@/hooks/useSocket'
import { matches, AUTH_URL } from '@/lib/api'
import {
  Trophy,
  Users,
  Clock,
  Send,
  Map,
  Play,
  Square,
  ChevronLeft,
  ExternalLink,
  Tv,
  MessageSquare,
  Info,
  Shield,
  Crown,
  Swords,
  Timer,
  Zap,
} from 'lucide-react'
import { cn, formatDateTime, formatRelativeTime } from '@/lib/utils'
import type { Match, ChatMessage, Team, User } from '@/types'

export default function MatchRoomPage() {
  const params = useParams()
  const matchId = params.id as string
  const { user } = useAuth()
  const { subscribe, sendChat } = useMatchSocket(matchId)

  const [match, setMatch] = useState<Match | null>(null)
  const [loading, setLoading] = useState(true)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [activeTab, setActiveTab] = useState<'chat' | 'info'>('chat')
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function fetchMatch() {
      try {
        const data = await matches.get(matchId)
        setMatch(data)
        setChatMessages(data.chatMessages || [])
      } catch (error) {
        console.error('Failed to fetch match:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMatch()
  }, [matchId])

  useEffect(() => {
    if (!matchId) return

    const unsubScore = subscribe('match:score-updated', (data) => {
      setMatch((prev) =>
        prev ? { ...prev, score1: data.score1, score2: data.score2 } : null
      )
    })

    const unsubStatus = subscribe('match:status-changed', (data) => {
      setMatch((prev) => (prev ? { ...prev, status: data.status } : null))
    })

    const unsubChat = subscribe('match:chat-message', (message: ChatMessage) => {
      setChatMessages((prev) => [...prev, message])
    })

    return () => {
      unsubScore()
      unsubStatus()
      unsubChat()
    }
  }, [matchId, subscribe])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim() || !user) return
    sendChat(chatInput.trim())
    setChatInput('')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!match) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Swords className="w-16 h-16 text-dark-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Match Not Found</h1>
          <p className="text-dark-400 mb-6">This match doesn&apos;t exist or has been removed.</p>
          <Link
            href="/matches"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Back to Matches
          </Link>
        </div>
      </div>
    )
  }

  const isLive = match.status === 'LIVE'
  const team1 = match.team1 || { name: match.player1?.displayName, tag: match.player1?.username }
  const team2 = match.team2 || { name: match.player2?.displayName, tag: match.player2?.username }

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        {isLive && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(239,68,68,0.1),transparent)]" />
        )}
      </div>

      {/* Header */}
      <header className="sticky top-16 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/matches"
              className="flex items-center gap-2 text-dark-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Back to Matches</span>
            </Link>

            {match.tournament && (
              <Link
                href={`/tournaments/${match.tournament.id}`}
                className="flex items-center gap-2 text-sm text-dark-400 hover:text-primary-400 transition-colors"
              >
                <Trophy className="w-4 h-4" />
                {match.tournament.name}
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}

            {isLive && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 border border-red-500/30">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
                <span className="text-sm font-semibold text-red-400 uppercase tracking-wider">
                  Live
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Scoreboard */}
            <div className="relative rounded-2xl overflow-hidden">
              {/* Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-dark-800/80 via-dark-900/90 to-dark-950" />
              {isLive && (
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(239,68,68,0.1),transparent)]" />
              )}

              <div className="relative p-8">
                {/* Match info */}
                <div className="flex items-center justify-center gap-4 mb-8 text-sm text-dark-400">
                  {match.tournament && (
                    <span className="flex items-center gap-1">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      {match.tournament.game}
                    </span>
                  )}
                  {match.round && (
                    <span className="px-2 py-1 rounded bg-dark-800 text-dark-300">
                      Round {match.round}
                    </span>
                  )}
                  {match.bestOf > 1 && (
                    <span className="px-2 py-1 rounded bg-dark-800 text-dark-300">
                      Best of {match.bestOf}
                    </span>
                  )}
                </div>

                {/* Teams and score */}
                <div className="flex items-center justify-between">
                  {/* Team 1 */}
                  <div className="flex-1 text-center">
                    <TeamDisplay
                      team={match.team1}
                      player={match.player1}
                      isWinner={match.winnerId === (match.team1Id || match.player1Id)}
                      side="left"
                    />
                  </div>

                  {/* Score */}
                  <div className="px-8">
                    <div className="flex items-center gap-4">
                      <div
                        className={cn(
                          'text-6xl sm:text-7xl font-black tabular-nums transition-all duration-300',
                          match.score1 > match.score2 ? 'text-white' : 'text-dark-500'
                        )}
                      >
                        {match.score1}
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <Zap className="w-6 h-6 text-primary-500" />
                        <span className="text-dark-600 font-bold">VS</span>
                      </div>
                      <div
                        className={cn(
                          'text-6xl sm:text-7xl font-black tabular-nums transition-all duration-300',
                          match.score2 > match.score1 ? 'text-white' : 'text-dark-500'
                        )}
                      >
                        {match.score2}
                      </div>
                    </div>
                  </div>

                  {/* Team 2 */}
                  <div className="flex-1 text-center">
                    <TeamDisplay
                      team={match.team2}
                      player={match.player2}
                      isWinner={match.winnerId === (match.team2Id || match.player2Id)}
                      side="right"
                    />
                  </div>
                </div>

                {/* Status bar */}
                <div className="mt-8 flex items-center justify-center gap-6 text-sm">
                  {match.scheduledAt && match.status === 'SCHEDULED' && (
                    <div className="flex items-center gap-2 text-dark-400">
                      <Clock className="w-4 h-4" />
                      Scheduled for {formatDateTime(match.scheduledAt)}
                    </div>
                  )}
                  {match.startedAt && (
                    <div className="flex items-center gap-2 text-dark-400">
                      <Timer className="w-4 h-4" />
                      Started {formatRelativeTime(match.startedAt)}
                    </div>
                  )}
                  {match.mapsPicked?.length > 0 && (
                    <div className="flex items-center gap-2 text-dark-400">
                      <Map className="w-4 h-4" />
                      {match.mapsPicked.join(', ')}
                    </div>
                  )}
                </div>

                {/* Stream link */}
                {match.streamUrl && (
                  <div className="mt-6 flex justify-center">
                    <a
                      href={match.streamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-400 hover:bg-purple-500/30 transition-colors"
                    >
                      <Tv className="w-5 h-5" />
                      Watch Stream
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Team rosters (if team match) */}
            {(match.team1?.members || match.team2?.members) && (
              <div className="grid sm:grid-cols-2 gap-6">
                <TeamRoster team={match.team1} />
                <TeamRoster team={match.team2} />
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Tabs */}
            <div className="flex gap-2 p-1 rounded-xl bg-dark-900/60 border border-dark-800/50">
              <button
                onClick={() => setActiveTab('chat')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all',
                  activeTab === 'chat'
                    ? 'bg-primary-500/20 text-primary-400'
                    : 'text-dark-400 hover:text-white'
                )}
              >
                <MessageSquare className="w-4 h-4" />
                Chat
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all',
                  activeTab === 'info'
                    ? 'bg-primary-500/20 text-primary-400'
                    : 'text-dark-400 hover:text-white'
                )}
              >
                <Info className="w-4 h-4" />
                Info
              </button>
            </div>

            {/* Chat */}
            {activeTab === 'chat' && (
              <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden flex flex-col h-[500px]">
                <div className="p-4 border-b border-dark-800/50">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary-400" />
                    Match Chat
                  </h3>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length > 0 ? (
                    chatMessages.map((message) => (
                      <ChatMessageItem key={message.id} message={message} />
                    ))
                  ) : (
                    <div className="text-center text-dark-500 py-8">
                      No messages yet. Be the first to chat!
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {user ? (
                  <form
                    onSubmit={handleSendChat}
                    className="p-4 border-t border-dark-800/50"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white placeholder-dark-500 focus:outline-none focus:border-primary-500/50 transition-colors"
                        maxLength={500}
                      />
                      <button
                        type="submit"
                        disabled={!chatInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-primary-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-400 transition-colors"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="p-4 border-t border-dark-800/50 text-center text-dark-400 text-sm">
                    <a href={AUTH_URL} className="text-primary-400 hover:underline">
                      Sign in
                    </a>{' '}
                    to chat
                  </div>
                )}
              </div>
            )}

            {/* Info */}
            {activeTab === 'info' && (
              <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                <div className="p-4 border-b border-dark-800/50">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary-400" />
                    Match Information
                  </h3>
                </div>
                <div className="p-4 space-y-4">
                  <InfoRow
                    label="Status"
                    value={
                      <span
                        className={cn(
                          'px-2 py-1 rounded text-xs font-semibold',
                          match.status === 'LIVE'
                            ? 'bg-red-500/20 text-red-400'
                            : match.status === 'COMPLETED'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-yellow-500/20 text-yellow-400'
                        )}
                      >
                        {match.status}
                      </span>
                    }
                  />
                  {match.tournament && (
                    <InfoRow label="Tournament" value={match.tournament.name} />
                  )}
                  {match.round && <InfoRow label="Round" value={match.round} />}
                  <InfoRow label="Format" value={`Best of ${match.bestOf}`} />
                  {match.mapsPicked?.length > 0 && (
                    <InfoRow label="Maps" value={match.mapsPicked.join(', ')} />
                  )}
                  {match.scheduledAt && (
                    <InfoRow
                      label="Scheduled"
                      value={formatDateTime(match.scheduledAt)}
                    />
                  )}
                  {match.startedAt && (
                    <InfoRow
                      label="Started"
                      value={formatDateTime(match.startedAt)}
                    />
                  )}
                  {match.endedAt && (
                    <InfoRow label="Ended" value={formatDateTime(match.endedAt)} />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function TeamDisplay({
  team,
  player,
  isWinner,
  side,
}: {
  team?: Team | null
  player?: User | null
  isWinner: boolean
  side: 'left' | 'right'
}) {
  const name = team?.name || player?.displayName || 'TBD'
  const tag = team?.tag || player?.username || '???'
  const logo = team?.logo || player?.avatar

  return (
    <div className={cn('space-y-3', side === 'right' && 'flex flex-col items-end')}>
      {logo ? (
        <div className="w-20 h-20 rounded-2xl bg-dark-800 overflow-hidden mx-auto border-2 border-dark-700">
          <Image src={logo} alt={name} width={80} height={80} className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-dark-700 to-dark-800 flex items-center justify-center mx-auto border-2 border-dark-700">
          <span className="text-2xl font-bold text-dark-400">{tag.slice(0, 2)}</span>
        </div>
      )}
      <div>
        <div className="text-lg font-bold text-white flex items-center justify-center gap-2">
          {name}
          {isWinner && <Crown className="w-5 h-5 text-amber-400" />}
        </div>
        <div className="text-sm text-dark-400">{tag}</div>
      </div>
    </div>
  )
}

function TeamRoster({ team }: { team?: Team | null }) {
  if (!team?.members) return null

  return (
    <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
      <div className="p-4 border-b border-dark-800/50 flex items-center gap-3">
        {team.logo ? (
          <Image
            src={team.logo}
            alt={team.name}
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg"
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center">
            <Shield className="w-4 h-4 text-dark-400" />
          </div>
        )}
        <div>
          <div className="font-semibold text-white">{team.name}</div>
          <div className="text-xs text-dark-400">{team.tag}</div>
        </div>
      </div>
      <div className="divide-y divide-dark-800/50">
        {team.members.map((member) => (
          <div key={member.id} className="flex items-center gap-3 p-3">
            {member.user?.avatar ? (
              <Image
                src={member.user.avatar}
                alt={member.user.displayName}
                width={28}
                height={28}
                className="w-7 h-7 rounded-full"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-dark-700" />
            )}
            <span className="text-sm text-white">{member.user?.displayName}</span>
            {member.role === 'CAPTAIN' && (
              <Crown className="w-3 h-3 text-amber-400 ml-auto" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function ChatMessageItem({ message }: { message: ChatMessage }) {
  return (
    <div className="flex items-start gap-3">
      {message.user?.avatar ? (
        <Image
          src={message.user.avatar}
          alt={message.user.displayName}
          width={32}
          height={32}
          className="w-8 h-8 rounded-full flex-shrink-0"
        />
      ) : (
        <div className="w-8 h-8 rounded-full bg-dark-700 flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="font-medium text-white text-sm">
            {message.user?.displayName || 'Unknown'}
          </span>
          <span className="text-xs text-dark-600">
            {formatRelativeTime(message.createdAt)}
          </span>
        </div>
        <p className="text-sm text-dark-300 break-words">{message.content}</p>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-dark-400">{label}</span>
      <span className="text-sm text-white font-medium">{value}</span>
    </div>
  )
}
