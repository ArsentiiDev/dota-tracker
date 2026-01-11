'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { tournaments, AUTH_URL } from '@/lib/api'
import {
  Trophy,
  Users,
  Crown,
  Calendar,
  ChevronLeft,
  Clock,
  MapPin,
  FileText,
  Gamepad2,
  Shield,
  Medal,
  Swords,
  Check,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { cn, formatDate, formatDateTime, getTournamentStatusColor, formatTournamentFormat, getMatchStatusColor } from '@/lib/utils'
import type { Tournament, Match, TournamentParticipant } from '@/types'

type TabType = 'overview' | 'participants' | 'bracket' | 'matches' | 'rules'

export default function TournamentDetailPage() {
  const params = useParams()
  const tournamentId = params.id as string
  const { user } = useAuth()

  const [tournament, setTournament] = useState<Tournament | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [registering, setRegistering] = useState(false)
  const [isRegistered, setIsRegistered] = useState(false)

  useEffect(() => {
    async function fetchTournament() {
      try {
        const data = await tournaments.get(tournamentId)
        setTournament(data)

        // Check if user is registered
        if (user && data.participants) {
          const registered = data.participants.some(
            (p) => p.userId === user.id || (p.team?.members?.some((m) => m.userId === user.id))
          )
          setIsRegistered(registered)
        }
      } catch (error) {
        console.error('Failed to fetch tournament:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTournament()
  }, [tournamentId, user])

  const handleRegister = async () => {
    if (!user) {
      window.location.href = AUTH_URL
      return
    }

    try {
      setRegistering(true)
      await tournaments.register(tournamentId)
      // Refresh tournament data
      const data = await tournaments.get(tournamentId)
      setTournament(data)
      setIsRegistered(true)
    } catch (error) {
      console.error('Failed to register:', error)
    } finally {
      setRegistering(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!tournament) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Trophy className="w-16 h-16 text-dark-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Tournament Not Found</h1>
          <p className="text-dark-400 mb-6">This tournament doesn&apos;t exist or has been removed.</p>
          <Link
            href="/tournaments"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Back to Tournaments
          </Link>
        </div>
      </div>
    )
  }

  const participantCount = tournament.participants?.length || 0
  const progress = (participantCount / tournament.maxTeams) * 100
  const upcomingMatches = tournament.matches?.filter((m) => m.status === 'SCHEDULED') || []
  const liveMatches = tournament.matches?.filter((m) => m.status === 'LIVE') || []
  const completedMatches = tournament.matches?.filter((m) => m.status === 'COMPLETED') || []

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(249,115,22,0.1),transparent)]" />
      </div>

      {/* Hero Section */}
      <section className="relative">
        {/* Banner */}
        <div className="h-64 bg-gradient-to-br from-primary-500/20 via-dark-800 to-dark-900 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.2),transparent)]" />
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-dark-950 to-transparent" />

          {/* Back button */}
          <div className="absolute top-4 left-4">
            <Link
              href="/tournaments"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-dark-900/80 backdrop-blur border border-dark-700 text-dark-300 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Back to Tournaments</span>
            </Link>
          </div>

          {/* Status badge */}
          <div className="absolute top-4 right-4">
            <span
              className={cn(
                'px-3 py-1.5 rounded-full text-sm font-semibold uppercase tracking-wider border',
                getTournamentStatusColor(tournament.status)
              )}
            >
              {tournament.status === 'REGISTRATION'
                ? 'Registration Open'
                : tournament.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Tournament info */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Icon */}
            <div className="w-32 h-32 rounded-2xl bg-dark-800 border-4 border-dark-950 flex items-center justify-center shadow-2xl">
              <Gamepad2 className="w-16 h-16 text-primary-400" />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 pt-4">
              <div className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-2">
                {tournament.game}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">{tournament.name}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-dark-400">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  {formatTournamentFormat(tournament.format)}
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  {tournament.teamSize}v{tournament.teamSize}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {formatDate(tournament.startDate)}
                </div>
                {tournament.prizePool && (
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span className="text-amber-400 font-semibold">{tournament.prizePool}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Register button */}
            <div className="w-full md:w-auto pt-4">
              {tournament.status === 'REGISTRATION' && (
                isRegistered ? (
                  <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-green-500/20 border border-green-500/30 text-green-400 font-medium">
                    <Check className="w-5 h-5" />
                    Registered
                  </div>
                ) : (
                  <button
                    onClick={handleRegister}
                    disabled={registering || participantCount >= tournament.maxTeams}
                    className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-bold hover:from-primary-400 hover:to-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-primary-500/20"
                  >
                    {registering ? 'Registering...' : 'Register Now'}
                  </button>
                )
              )}
              {tournament.status === 'IN_PROGRESS' && (
                <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 font-medium">
                  <Swords className="w-5 h-5" />
                  In Progress
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <section className="sticky top-16 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto py-4">
            {[
              { id: 'overview', label: 'Overview', icon: Trophy },
              { id: 'participants', label: `Participants (${participantCount})`, icon: Users },
              { id: 'bracket', label: 'Bracket', icon: Swords },
              { id: 'matches', label: 'Matches', icon: Gamepad2 },
              { id: 'rules', label: 'Rules', icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={cn(
                  'flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium whitespace-nowrap transition-all',
                  activeTab === tab.id
                    ? 'bg-primary-500/20 text-primary-400 border border-primary-500/30'
                    : 'text-dark-400 hover:text-white hover:bg-dark-800/50'
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </section>

      {/* Content */}
      <section className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Main content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Description */}
                {tournament.description && (
                  <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
                    <h2 className="text-lg font-bold text-white mb-4">About</h2>
                    <p className="text-dark-300 whitespace-pre-wrap">{tournament.description}</p>
                  </div>
                )}

                {/* Live matches */}
                {liveMatches.length > 0 && (
                  <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                    <div className="p-6 border-b border-dark-800/50 flex items-center gap-3">
                      <div className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                      </div>
                      <h2 className="text-lg font-bold text-white">Live Matches</h2>
                    </div>
                    <div className="divide-y divide-dark-800/50">
                      {liveMatches.map((match) => (
                        <MatchRow key={match.id} match={match} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Upcoming matches */}
                {upcomingMatches.length > 0 && (
                  <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                    <div className="p-6 border-b border-dark-800/50">
                      <h2 className="text-lg font-bold text-white flex items-center gap-2">
                        <Clock className="w-5 h-5 text-yellow-400" />
                        Upcoming Matches
                      </h2>
                    </div>
                    <div className="divide-y divide-dark-800/50">
                      {upcomingMatches.slice(0, 5).map((match) => (
                        <MatchRow key={match.id} match={match} />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Registration progress */}
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
                  <h3 className="font-semibold text-white mb-4">Registration</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-dark-400">Teams Registered</span>
                      <span className="text-white font-medium">
                        {participantCount}/{tournament.maxTeams}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-dark-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary-500 to-amber-500 transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="text-xs text-dark-500">
                      {tournament.maxTeams - participantCount} spots remaining
                    </div>
                  </div>
                </div>

                {/* Tournament details */}
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
                  <h3 className="font-semibold text-white mb-4">Details</h3>
                  <div className="space-y-4">
                    <DetailRow
                      icon={Gamepad2}
                      label="Game"
                      value={tournament.game}
                    />
                    <DetailRow
                      icon={Trophy}
                      label="Format"
                      value={formatTournamentFormat(tournament.format)}
                    />
                    <DetailRow
                      icon={Users}
                      label="Team Size"
                      value={`${tournament.teamSize} players`}
                    />
                    <DetailRow
                      icon={Calendar}
                      label="Start Date"
                      value={formatDateTime(tournament.startDate)}
                    />
                    {tournament.endDate && (
                      <DetailRow
                        icon={Clock}
                        label="End Date"
                        value={formatDateTime(tournament.endDate)}
                      />
                    )}
                    {tournament.prizePool && (
                      <DetailRow
                        icon={Crown}
                        label="Prize Pool"
                        value={tournament.prizePool}
                        highlight
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'participants' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="p-6 border-b border-dark-800/50">
                <h2 className="text-lg font-bold text-white">
                  Registered Teams ({participantCount}/{tournament.maxTeams})
                </h2>
              </div>
              {tournament.participants && tournament.participants.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                  {tournament.participants.map((participant, index) => (
                    <ParticipantCard
                      key={participant.id}
                      participant={participant}
                      seed={index + 1}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center">
                  <Users className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                  <p className="text-dark-400">No teams registered yet. Be the first!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'bracket' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-8">
              <div className="text-center">
                <Swords className="w-16 h-16 text-dark-600 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-white mb-2">Bracket Coming Soon</h2>
                <p className="text-dark-400">
                  {tournament.status === 'REGISTRATION'
                    ? 'The bracket will be generated once registration closes.'
                    : 'Interactive bracket view is coming soon.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="space-y-6">
              {liveMatches.length > 0 && (
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                  <div className="p-6 border-b border-dark-800/50 flex items-center gap-3">
                    <div className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </div>
                    <h2 className="text-lg font-bold text-white">Live ({liveMatches.length})</h2>
                  </div>
                  <div className="divide-y divide-dark-800/50">
                    {liveMatches.map((match) => (
                      <MatchRow key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              )}

              {upcomingMatches.length > 0 && (
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                  <div className="p-6 border-b border-dark-800/50">
                    <h2 className="text-lg font-bold text-white">
                      Upcoming ({upcomingMatches.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-dark-800/50">
                    {upcomingMatches.map((match) => (
                      <MatchRow key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              )}

              {completedMatches.length > 0 && (
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                  <div className="p-6 border-b border-dark-800/50">
                    <h2 className="text-lg font-bold text-white">
                      Completed ({completedMatches.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-dark-800/50">
                    {completedMatches.map((match) => (
                      <MatchRow key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              )}

              {tournament.matches?.length === 0 && (
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-12 text-center">
                  <Gamepad2 className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                  <p className="text-dark-400">No matches scheduled yet.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'rules' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
              {tournament.rules ? (
                <div className="prose prose-invert max-w-none">
                  <p className="text-dark-300 whitespace-pre-wrap">{tournament.rules}</p>
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                  <p className="text-dark-400">No rules have been specified for this tournament.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function DetailRow({
  icon: Icon,
  label,
  value,
  highlight,
}: {
  icon: React.ElementType
  label: string
  value: string
  highlight?: boolean
}) {
  return (
    <div className="flex items-center gap-3">
      <Icon className={cn('w-5 h-5', highlight ? 'text-amber-400' : 'text-dark-500')} />
      <div className="flex-1">
        <div className="text-xs text-dark-500">{label}</div>
        <div className={cn('text-sm font-medium', highlight ? 'text-amber-400' : 'text-white')}>
          {value}
        </div>
      </div>
    </div>
  )
}

function ParticipantCard({
  participant,
  seed,
}: {
  participant: TournamentParticipant
  seed: number
}) {
  const team = participant.team
  const user = participant.user

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-dark-800/50 border border-dark-700/50">
      <div className="text-lg font-bold text-dark-500 w-6">#{seed}</div>
      {team?.logo || user?.avatar ? (
        <Image
          src={team?.logo || user?.avatar || ''}
          alt={team?.name || user?.displayName || ''}
          width={40}
          height={40}
          className="w-10 h-10 rounded-lg object-cover"
        />
      ) : (
        <div className="w-10 h-10 rounded-lg bg-dark-700 flex items-center justify-center">
          <Shield className="w-5 h-5 text-dark-500" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-white truncate">
          {team?.name || user?.displayName || 'Unknown'}
        </div>
        <div className="text-xs text-dark-500">{team?.tag || `@${user?.username}` || ''}</div>
      </div>
      {participant.placement === 1 && <Crown className="w-5 h-5 text-amber-400" />}
    </div>
  )
}

function MatchRow({ match }: { match: Match }) {
  const team1 = match.team1 || match.player1
  const team2 = match.team2 || match.player2
  const name1 = match.team1?.name || match.player1?.displayName || 'TBD'
  const name2 = match.team2?.name || match.player2?.displayName || 'TBD'
  const tag1 = match.team1?.tag || match.player1?.username || '???'
  const tag2 = match.team2?.tag || match.player2?.username || '???'

  return (
    <Link
      href={`/match/${match.id}`}
      className="flex items-center gap-4 p-4 hover:bg-dark-800/30 transition-colors"
    >
      <div className="flex-1 flex items-center justify-between">
        {/* Team 1 */}
        <div className="flex items-center gap-3 flex-1">
          <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center text-xs font-bold text-dark-400">
            {tag1.slice(0, 2)}
          </div>
          <span className="font-medium text-white truncate">{name1}</span>
        </div>

        {/* Score */}
        <div className="px-4">
          {match.status === 'COMPLETED' || match.status === 'LIVE' ? (
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'text-xl font-bold tabular-nums',
                  match.score1 > match.score2 ? 'text-white' : 'text-dark-500'
                )}
              >
                {match.score1}
              </span>
              <span className="text-dark-600">-</span>
              <span
                className={cn(
                  'text-xl font-bold tabular-nums',
                  match.score2 > match.score1 ? 'text-white' : 'text-dark-500'
                )}
              >
                {match.score2}
              </span>
            </div>
          ) : (
            <span className="text-sm text-dark-500">
              {match.scheduledAt ? formatDateTime(match.scheduledAt) : 'TBD'}
            </span>
          )}
        </div>

        {/* Team 2 */}
        <div className="flex items-center gap-3 flex-1 justify-end">
          <span className="font-medium text-white truncate text-right">{name2}</span>
          <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center text-xs font-bold text-dark-400">
            {tag2.slice(0, 2)}
          </div>
        </div>
      </div>

      {/* Status badge */}
      <span
        className={cn(
          'px-2 py-1 rounded text-xs font-semibold border shrink-0',
          getMatchStatusColor(match.status)
        )}
      >
        {match.status === 'LIVE' && (
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
            LIVE
          </span>
        )}
        {match.status !== 'LIVE' && match.status}
      </span>
    </Link>
  )
}
