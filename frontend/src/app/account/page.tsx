'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useAuth } from '@/components/AuthProvider'
import { users, AUTH_URL } from '@/lib/api'
import {
  Trophy,
  Target,
  Users,
  Calendar,
  ChevronRight,
  Settings,
  Shield,
  Crown,
  Swords,
  TrendingUp,
  TrendingDown,
  Clock,
  Edit2,
  Plus,
  Medal,
  Gamepad2,
  BarChart3,
} from 'lucide-react'
import { cn, formatDate, formatRelativeTime, getTournamentStatusColor, getMatchStatusColor } from '@/lib/utils'
import type { Match, TournamentParticipant, Team, UserStats } from '@/types'

export default function AccountPage() {
  const { user, loading: authLoading } = useAuth()
  const [stats, setStats] = useState<UserStats | null>(null)
  const [recentMatches, setRecentMatches] = useState<Match[]>([])
  const [tournaments, setTournaments] = useState<TournamentParticipant[]>([])
  const [userTeams, setUserTeams] = useState<Team[]>([])
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'tournaments' | 'teams'>('overview')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    async function fetchData() {
      try {
        const [statsData, matchesData, tournamentsData] = await Promise.all([
          users.stats(user.id),
          users.matches(user.id, 1),
          users.tournaments(user.id, 1),
        ])
        setStats(statsData)
        setRecentMatches(matchesData.data)
        setTournaments(tournamentsData.data)
      } catch (error) {
        console.error('Failed to fetch user data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [user])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-dark-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Authentication Required</h1>
          <p className="text-dark-400 mb-6">Please sign in to view your account</p>
          <a
            href={AUTH_URL}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
          >
            Sign In
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(249,115,22,0.1),transparent)]" />
      </div>

      {/* Profile Header */}
      <section className="relative pt-8 pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden">
            {/* Banner background */}
            <div className="h-48 bg-gradient-to-br from-primary-500/20 via-dark-800 to-dark-900" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(249,115,22,0.2),transparent)]" />

            {/* Profile content */}
            <div className="relative px-6 sm:px-10 pb-8 -mt-20">
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6">
                {/* Avatar */}
                <div className="relative">
                  <div className="w-32 h-32 rounded-2xl bg-dark-800 border-4 border-dark-950 overflow-hidden shadow-2xl">
                    {user.avatar ? (
                      <Image
                        src={user.avatar}
                        alt={user.displayName}
                        width={128}
                        height={128}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-600">
                        <span className="text-4xl font-bold text-white">
                          {user.displayName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  {user.role !== 'USER' && (
                    <div className="absolute -bottom-2 -right-2 px-2 py-1 rounded-lg bg-primary-500 text-xs font-bold text-white uppercase">
                      {user.role}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h1 className="text-3xl font-bold text-white mb-1">{user.displayName}</h1>
                  <p className="text-dark-400 mb-3">@{user.username}</p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-dark-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      Joined {formatDate(user.createdAt)}
                    </div>
                    {stats && (
                      <>
                        <div className="flex items-center gap-1">
                          <Target className="w-4 h-4" />
                          {stats.totalMatches} matches
                        </div>
                        <div className="flex items-center gap-1">
                          <Trophy className="w-4 h-4" />
                          {stats.tournaments} tournaments
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button className="p-3 rounded-xl bg-dark-800/80 border border-dark-700 text-dark-300 hover:text-white hover:border-dark-600 transition-all">
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button className="p-3 rounded-xl bg-dark-800/80 border border-dark-700 text-dark-300 hover:text-white hover:border-dark-600 transition-all">
                    <Settings className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      {stats && (
        <section className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={Target}
                label="Total Matches"
                value={stats.totalMatches}
                color="blue"
              />
              <StatCard
                icon={Trophy}
                label="Wins"
                value={stats.wins}
                subtext={`${stats.winRate}% win rate`}
                color="green"
              />
              <StatCard
                icon={Swords}
                label="Losses"
                value={stats.losses}
                color="red"
              />
              <StatCard
                icon={Medal}
                label="Tournaments"
                value={stats.tournaments}
                color="amber"
              />
            </div>
          </div>
        </section>
      )}

      {/* Navigation Tabs */}
      <section className="sticky top-16 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto py-4">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'matches', label: 'Matches', icon: Gamepad2 },
              { id: 'tournaments', label: 'Tournaments', icon: Trophy },
              { id: 'teams', label: 'Teams', icon: Users },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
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
      <section className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Recent Matches */}
              <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-dark-800/50">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-primary-400" />
                    Recent Matches
                  </h2>
                  <button
                    onClick={() => setActiveTab('matches')}
                    className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                  >
                    View All <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-dark-800/50">
                  {loading ? (
                    <div className="p-8 text-center">
                      <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    </div>
                  ) : recentMatches.length > 0 ? (
                    recentMatches.slice(0, 5).map((match) => (
                      <MatchRow key={match.id} match={match} userId={user.id} />
                    ))
                  ) : (
                    <div className="p-8 text-center text-dark-400">
                      No matches yet. Join a tournament to start competing!
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Tournaments */}
              <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                <div className="flex items-center justify-between p-6 border-b border-dark-800/50">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    Tournament History
                  </h2>
                  <button
                    onClick={() => setActiveTab('tournaments')}
                    className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                  >
                    View All <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-dark-800/50">
                  {loading ? (
                    <div className="p-8 text-center">
                      <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    </div>
                  ) : tournaments.length > 0 ? (
                    tournaments.slice(0, 5).map((participation) => (
                      <TournamentRow key={participation.id} participation={participation} />
                    ))
                  ) : (
                    <div className="p-8 text-center text-dark-400">
                      No tournaments yet. Browse tournaments to get started!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'matches' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="p-6 border-b border-dark-800/50">
                <h2 className="text-lg font-bold text-white">Match History</h2>
              </div>
              <div className="divide-y divide-dark-800/50">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  </div>
                ) : recentMatches.length > 0 ? (
                  recentMatches.map((match) => (
                    <MatchRow key={match.id} match={match} userId={user.id} expanded />
                  ))
                ) : (
                  <div className="p-12 text-center">
                    <Gamepad2 className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                    <p className="text-dark-400">No matches played yet</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'tournaments' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="p-6 border-b border-dark-800/50">
                <h2 className="text-lg font-bold text-white">Tournament History</h2>
              </div>
              <div className="divide-y divide-dark-800/50">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  </div>
                ) : tournaments.length > 0 ? (
                  tournaments.map((participation) => (
                    <TournamentRow key={participation.id} participation={participation} expanded />
                  ))
                ) : (
                  <div className="p-12 text-center">
                    <Trophy className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                    <p className="text-dark-400 mb-4">No tournaments joined yet</p>
                    <Link
                      href="/tournaments"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
                    >
                      Browse Tournaments
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'teams' && (
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b border-dark-800/50">
                <h2 className="text-lg font-bold text-white">My Teams</h2>
                <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors">
                  <Plus className="w-4 h-4" />
                  Create Team
                </button>
              </div>
              <div className="p-12 text-center">
                <Users className="w-12 h-12 text-dark-600 mx-auto mb-4" />
                <p className="text-dark-400 mb-4">You haven&apos;t joined any teams yet</p>
                <Link
                  href="/teams"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-dark-800 text-white font-medium hover:bg-dark-700 transition-colors"
                >
                  Browse Teams
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  color,
}: {
  icon: React.ElementType
  label: string
  value: number
  subtext?: string
  color: 'blue' | 'green' | 'red' | 'amber'
}) {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/20 text-blue-400',
    green: 'from-green-500/20 to-green-600/10 border-green-500/20 text-green-400',
    red: 'from-red-500/20 to-red-600/10 border-red-500/20 text-red-400',
    amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/20 text-amber-400',
  }

  return (
    <div className={cn('p-6 rounded-2xl bg-gradient-to-br border', colors[color])}>
      <Icon className="w-6 h-6 mb-3" />
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-dark-400">{label}</div>
      {subtext && <div className="text-xs text-dark-500 mt-1">{subtext}</div>}
    </div>
  )
}

function MatchRow({
  match,
  userId,
  expanded,
}: {
  match: Match
  userId: string
  expanded?: boolean
}) {
  const isWinner = match.winnerId === userId
  const opponent = match.player1Id === userId ? match.player2 : match.player1
  const userScore = match.player1Id === userId ? match.score1 : match.score2
  const opponentScore = match.player1Id === userId ? match.score2 : match.score1

  return (
    <Link
      href={`/match/${match.id}`}
      className="flex items-center gap-4 p-4 hover:bg-dark-800/30 transition-colors"
    >
      <div
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center',
          isWinner
            ? 'bg-green-500/20 text-green-400'
            : 'bg-red-500/20 text-red-400'
        )}
      >
        {isWinner ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-white">
            vs {opponent?.displayName || 'Unknown'}
          </span>
          <span
            className={cn(
              'text-xs font-semibold px-2 py-0.5 rounded',
              isWinner ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
            )}
          >
            {isWinner ? 'WIN' : 'LOSS'}
          </span>
        </div>
        {match.tournament && (
          <div className="text-sm text-dark-400 truncate">{match.tournament.name}</div>
        )}
      </div>
      <div className="text-right">
        <div className="text-lg font-bold text-white tabular-nums">
          {userScore} - {opponentScore}
        </div>
        {match.endedAt && (
          <div className="text-xs text-dark-500">{formatRelativeTime(match.endedAt)}</div>
        )}
      </div>
    </Link>
  )
}

function TournamentRow({
  participation,
  expanded,
}: {
  participation: TournamentParticipant
  expanded?: boolean
}) {
  const tournament = participation.tournament

  if (!tournament) return null

  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className="flex items-center gap-4 p-4 hover:bg-dark-800/30 transition-colors"
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/20 flex items-center justify-center">
        <Trophy className="w-5 h-5 text-amber-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-white truncate">{tournament.name}</div>
        <div className="text-sm text-dark-400">{tournament.game}</div>
      </div>
      <div className="text-right">
        <span className={cn('text-xs px-2 py-1 rounded-full border', getTournamentStatusColor(tournament.status))}>
          {tournament.status.replace('_', ' ')}
        </span>
        {participation.placement && (
          <div className="text-sm text-amber-400 mt-1 flex items-center justify-end gap-1">
            <Crown className="w-3 h-3" />
            #{participation.placement}
          </div>
        )}
      </div>
    </Link>
  )
}
