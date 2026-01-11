'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { tournaments } from '@/lib/api'
import {
  Trophy,
  Users,
  Crown,
  Calendar,
  Search,
  Filter,
  ChevronDown,
  Gamepad2,
  Zap,
  ArrowRight,
} from 'lucide-react'
import { cn, formatDate, getTournamentStatusColor, formatTournamentFormat } from '@/lib/utils'
import type { Tournament, TournamentStatus } from '@/types'

const GAMES = ['All Games', 'VALORANT', 'CS2', 'League of Legends', 'Dota 2', 'Overwatch 2']
const STATUSES: { label: string; value: TournamentStatus | '' }[] = [
  { label: 'All Status', value: '' },
  { label: 'Registration Open', value: 'REGISTRATION' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
]

export default function TournamentsPage() {
  const [tournamentList, setTournamentList] = useState<Tournament[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGame, setSelectedGame] = useState('All Games')
  const [selectedStatus, setSelectedStatus] = useState<TournamentStatus | ''>('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    async function fetchTournaments() {
      try {
        setLoading(true)
        const params: any = { page }
        if (selectedGame !== 'All Games') params.game = selectedGame
        if (selectedStatus) params.status = selectedStatus

        const data = await tournaments.list(params)
        setTournamentList(data.data)
        setTotalPages(data.meta.totalPages)
      } catch (error) {
        console.error('Failed to fetch tournaments:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTournaments()
  }, [page, selectedGame, selectedStatus])

  const filteredTournaments = tournamentList.filter((t) =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(249,115,22,0.1),transparent)]" />
      </div>

      {/* Hero Section */}
      <section className="relative py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-6">
              <Trophy className="w-4 h-4 text-primary-400" />
              <span className="text-sm font-medium text-primary-400">
                {tournamentList.filter((t) => t.status === 'REGISTRATION').length} Open Tournaments
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
              Find Your Next{' '}
              <span className="bg-gradient-to-r from-primary-400 to-amber-400 bg-clip-text text-transparent">
                Competition
              </span>
            </h1>
            <p className="text-lg text-dark-400 max-w-2xl mx-auto">
              Browse and register for tournaments across all your favorite esports titles.
              Compete for glory and prizes.
            </p>
          </div>

          {/* Search and Filters */}
          <div className="max-w-4xl mx-auto space-y-4">
            {/* Search bar */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tournaments..."
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-dark-900/60 border border-dark-800/50 text-white placeholder-dark-500 focus:outline-none focus:border-primary-500/50 transition-colors"
              />
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  'absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-colors',
                  showFilters
                    ? 'bg-primary-500/20 text-primary-400'
                    : 'text-dark-400 hover:text-white hover:bg-dark-800'
                )}
              >
                <Filter className="w-5 h-5" />
              </button>
            </div>

            {/* Filter options */}
            {showFilters && (
              <div className="flex flex-wrap gap-3 p-4 rounded-2xl bg-dark-900/60 border border-dark-800/50">
                {/* Game filter */}
                <div className="relative">
                  <select
                    value={selectedGame}
                    onChange={(e) => setSelectedGame(e.target.value)}
                    className="appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white focus:outline-none focus:border-primary-500/50 cursor-pointer"
                  >
                    {GAMES.map((game) => (
                      <option key={game} value={game}>
                        {game}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                </div>

                {/* Status filter */}
                <div className="relative">
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as TournamentStatus | '')}
                    className="appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white focus:outline-none focus:border-primary-500/50 cursor-pointer"
                  >
                    {STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
                </div>

                {/* Clear filters */}
                {(selectedGame !== 'All Games' || selectedStatus) && (
                  <button
                    onClick={() => {
                      setSelectedGame('All Games')
                      setSelectedStatus('')
                    }}
                    className="px-4 py-2.5 rounded-xl text-primary-400 hover:bg-primary-500/10 transition-colors"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tournaments Grid */}
      <section className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl bg-dark-900/60 border border-dark-800/50 animate-pulse"
                />
              ))}
            </div>
          ) : filteredTournaments.length > 0 ? (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTournaments.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-12">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 rounded-lg bg-dark-800 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-dark-700 transition-colors"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-dark-400">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 rounded-lg bg-dark-800 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-dark-700 transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <Trophy className="w-16 h-16 text-dark-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No tournaments found</h2>
              <p className="text-dark-400">
                Try adjusting your search or filters to find more tournaments.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function TournamentCard({ tournament }: { tournament: Tournament }) {
  const participantCount = tournament._count?.participants || 0
  const progress = (participantCount / tournament.maxTeams) * 100

  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className="group relative rounded-2xl overflow-hidden bg-dark-900/60 border border-dark-800/50 hover:border-primary-500/30 transition-all duration-500"
    >
      {/* Featured badge */}
      {tournament.featured && (
        <div className="absolute top-4 left-4 z-10 flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/20 border border-amber-500/30">
          <Zap className="w-3 h-3 text-amber-400" />
          <span className="text-xs font-semibold text-amber-400">Featured</span>
        </div>
      )}

      {/* Header with game image */}
      <div className="relative h-40 bg-gradient-to-br from-primary-500/20 via-dark-800 to-dark-900 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(249,115,22,0.2),transparent)]" />
        <div className="absolute bottom-4 right-4 opacity-20 group-hover:opacity-30 transition-opacity">
          <Gamepad2 className="w-24 h-24 text-white" />
        </div>
        <div className="absolute top-4 right-4">
          <span
            className={cn(
              'px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border',
              getTournamentStatusColor(tournament.status)
            )}
          >
            {tournament.status === 'REGISTRATION'
              ? 'Open'
              : tournament.status === 'IN_PROGRESS'
              ? 'Live'
              : tournament.status.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 -mt-4 relative">
        <div className="text-xs font-semibold text-primary-400 uppercase tracking-wider mb-2">
          {tournament.game}
        </div>
        <h3 className="text-xl font-bold text-white mb-2 group-hover:text-primary-400 transition-colors line-clamp-2">
          {tournament.name}
        </h3>
        <p className="text-sm text-dark-400 mb-4">
          {formatTournamentFormat(tournament.format)} • {tournament.teamSize}v{tournament.teamSize}
        </p>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm mb-4">
          {tournament.prizePool && (
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" />
              <span className="font-semibold text-amber-400">{tournament.prizePool}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-dark-400">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(tournament.startDate)}</span>
          </div>
        </div>

        {/* Participants progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-dark-400">
              <Users className="w-4 h-4" />
              <span>
                {participantCount}/{tournament.maxTeams} Teams
              </span>
            </div>
            <span className="text-dark-500">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-dark-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-500 to-amber-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* CTA */}
        <div className="mt-4 pt-4 border-t border-dark-800/50 flex items-center justify-between">
          <span className="text-sm text-dark-400">
            {tournament.status === 'REGISTRATION'
              ? `${tournament.maxTeams - participantCount} spots left`
              : tournament.status === 'IN_PROGRESS'
              ? 'Tournament in progress'
              : 'View results'}
          </span>
          <span className="flex items-center gap-1 text-primary-400 text-sm font-medium group-hover:gap-2 transition-all">
            View Details
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </Link>
  )
}
