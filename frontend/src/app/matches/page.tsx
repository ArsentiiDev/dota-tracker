'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { matches } from '@/lib/api'
import {
  Gamepad2,
  Filter,
  ChevronDown,
  Clock,
  Trophy,
  Timer,
} from 'lucide-react'
import { cn, formatDateTime, getMatchStatusColor } from '@/lib/utils'
import type { Match, MatchStatus } from '@/types'

const STATUSES: { label: string; value: MatchStatus | '' }[] = [
  { label: 'All Matches', value: '' },
  { label: 'Live', value: 'LIVE' },
  { label: 'Scheduled', value: 'SCHEDULED' },
  { label: 'Completed', value: 'COMPLETED' },
]

export default function MatchesPage() {
  const searchParams = useSearchParams()
  const [matchList, setMatchList] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<MatchStatus | ''>(
    (searchParams.get('live') === 'true' ? 'LIVE' : searchParams.get('status') || '') as MatchStatus | ''
  )
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    async function fetchMatches() {
      try {
        setLoading(true)
        const params: any = { page }
        if (selectedStatus) params.status = selectedStatus

        const data = await matches.list(params)
        setMatchList(data.data)
        setTotalPages(data.meta.totalPages)
      } catch (error) {
        console.error('Failed to fetch matches:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMatches()
  }, [page, selectedStatus])

  const liveMatches = matchList.filter((m) => m.status === 'LIVE')
  const otherMatches = matchList.filter((m) => m.status !== 'LIVE')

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
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <span className="text-sm font-medium text-red-400">
                {liveMatches.length} Live Now
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
              <span className="bg-gradient-to-r from-primary-400 to-red-400 bg-clip-text text-transparent">
                Live Matches
              </span>
            </h1>
            <p className="text-lg text-dark-400 max-w-2xl mx-auto">
              Watch competitive esports matches in real-time. Follow your favorite teams and players.
            </p>
          </div>

          {/* Filter */}
          <div className="max-w-md mx-auto">
            <div className="relative">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as MatchStatus | '')}
                className="w-full appearance-none pl-12 pr-10 py-4 rounded-2xl bg-dark-900/60 border border-dark-800/50 text-white focus:outline-none focus:border-primary-500/50 cursor-pointer"
              >
                {STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* Matches */}
      <section className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-dark-900/60 border border-dark-800/50 animate-pulse"
                />
              ))}
            </div>
          ) : matchList.length > 0 ? (
            <div className="space-y-6">
              {/* Live Matches */}
              {liveMatches.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2 px-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    Live Now
                  </h2>
                  {liveMatches.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              )}

              {/* Other Matches */}
              {otherMatches.length > 0 && (
                <div className="space-y-3">
                  {liveMatches.length > 0 && (
                    <h2 className="text-lg font-bold text-white px-2 mt-8">
                      {selectedStatus === 'SCHEDULED' ? 'Upcoming' : selectedStatus === 'COMPLETED' ? 'Completed' : 'Other Matches'}
                    </h2>
                  )}
                  {otherMatches.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              )}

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
            </div>
          ) : (
            <div className="text-center py-16">
              <Gamepad2 className="w-16 h-16 text-dark-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No matches found</h2>
              <p className="text-dark-400">
                Check back later for upcoming matches.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function MatchCard({ match }: { match: Match }) {
  const isLive = match.status === 'LIVE'
  const team1 = match.team1 || match.player1
  const team2 = match.team2 || match.player2
  const name1 = match.team1?.name || match.player1?.displayName || 'TBD'
  const name2 = match.team2?.name || match.player2?.displayName || 'TBD'
  const tag1 = match.team1?.tag || match.player1?.username?.slice(0, 3).toUpperCase() || '???'
  const tag2 = match.team2?.tag || match.player2?.username?.slice(0, 3).toUpperCase() || '???'

  return (
    <Link
      href={`/match/${match.id}`}
      className={cn(
        'block rounded-2xl bg-dark-900/60 border border-dark-800/50 hover:border-primary-500/30 transition-all duration-300 overflow-hidden',
        isLive && 'border-red-500/30 hover:border-red-500/50'
      )}
    >
      {/* Live indicator bar */}
      {isLive && (
        <div className="h-1 bg-gradient-to-r from-red-500 to-red-400" />
      )}

      <div className="p-6">
        {/* Tournament info */}
        {match.tournament && (
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm text-dark-400">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>{match.tournament.name}</span>
              {match.tournament.game && (
                <>
                  <span className="text-dark-600">•</span>
                  <span>{match.tournament.game}</span>
                </>
              )}
            </div>
            <span
              className={cn(
                'px-2 py-1 rounded text-xs font-semibold border',
                getMatchStatusColor(match.status)
              )}
            >
              {isLive ? (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  LIVE
                </span>
              ) : (
                match.status
              )}
            </span>
          </div>
        )}

        {/* Teams and score */}
        <div className="flex items-center justify-between">
          {/* Team 1 */}
          <div className="flex items-center gap-4 flex-1">
            <div className="w-12 h-12 rounded-xl bg-dark-800 flex items-center justify-center text-lg font-bold text-dark-400">
              {tag1.slice(0, 2)}
            </div>
            <div>
              <div className="font-bold text-white">{name1}</div>
              <div className="text-sm text-dark-500">{tag1}</div>
            </div>
          </div>

          {/* Score */}
          <div className="px-6">
            {match.status === 'COMPLETED' || match.status === 'LIVE' ? (
              <div className="flex items-center gap-4">
                <span
                  className={cn(
                    'text-3xl font-black tabular-nums',
                    match.score1 > match.score2 ? 'text-white' : 'text-dark-500'
                  )}
                >
                  {match.score1}
                </span>
                <span className="text-dark-600 text-lg">:</span>
                <span
                  className={cn(
                    'text-3xl font-black tabular-nums',
                    match.score2 > match.score1 ? 'text-white' : 'text-dark-500'
                  )}
                >
                  {match.score2}
                </span>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-lg font-bold text-dark-400">VS</div>
                {match.scheduledAt && (
                  <div className="flex items-center gap-1 text-xs text-dark-500 mt-1">
                    <Clock className="w-3 h-3" />
                    {formatDateTime(match.scheduledAt)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Team 2 */}
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="text-right">
              <div className="font-bold text-white">{name2}</div>
              <div className="text-sm text-dark-500">{tag2}</div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-dark-800 flex items-center justify-center text-lg font-bold text-dark-400">
              {tag2.slice(0, 2)}
            </div>
          </div>
        </div>

        {/* Match info */}
        {(match.round || match.mapsPicked?.length > 0) && (
          <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-dark-800/50 text-sm text-dark-500">
            {match.round && <span>Round {match.round}</span>}
            {match.mapsPicked?.length > 0 && (
              <span>{match.mapsPicked.join(', ')}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  )
}
