'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useAuth } from '@/components/AuthProvider'
import { admin, tournaments } from '@/lib/api'
import {
  Users,
  Trophy,
  Gamepad2,
  Target,
  TrendingUp,
  Shield,
  Ban,
  ChevronDown,
  Search,
  Plus,
  Settings,
  BarChart3,
  Calendar,
  Crown,
  AlertCircle,
  Check,
  X,
  MoreVertical,
  UserCog,
  Activity,
} from 'lucide-react'
import { cn, formatDate, formatRelativeTime } from '@/lib/utils'
import type { User, Tournament, Analytics, Role } from '@/types'

type TabType = 'dashboard' | 'users' | 'tournaments' | 'matches'

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [usersList, setUsersList] = useState<User[]>([])
  const [tournamentsList, setTournamentsList] = useState<Tournament[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')

  useEffect(() => {
    if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) return

    async function fetchData() {
      try {
        setLoading(true)
        const [analyticsData, usersData, tournamentsData] = await Promise.all([
          admin.analytics(),
          admin.users({ page: 20 }),
          tournaments.list({ page: 10 }),
        ])
        setAnalytics(analyticsData)
        setUsersList(usersData.data)
        setTournamentsList(tournamentsData.data)
      } catch (error) {
        console.error('Failed to fetch admin data:', error)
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

  if (!user || (user.role !== 'ADMIN' && user.role !== 'MODERATOR')) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-dark-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
          <p className="text-dark-400 mb-6">You don&apos;t have permission to access this page.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
          >
            Go Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(249,115,22,0.05),transparent)]" />
      </div>

      {/* Header */}
      <header className="border-b border-dark-800/50 bg-dark-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                <Shield className="w-7 h-7 text-primary-400" />
                Admin Dashboard
              </h1>
              <p className="text-dark-400 mt-1">Manage your platform</p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/admin/settings"
                className="p-3 rounded-xl bg-dark-800/80 border border-dark-700 text-dark-300 hover:text-white hover:border-dark-600 transition-all"
              >
                <Settings className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="sticky top-16 z-40 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto py-4">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'tournaments', label: 'Tournaments', icon: Trophy },
              { id: 'matches', label: 'Matches', icon: Gamepad2 },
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
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            {analytics && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  icon={Users}
                  label="Total Users"
                  value={analytics.users.total}
                  change={`+${analytics.users.newLast7Days} this week`}
                  color="blue"
                />
                <StatCard
                  icon={Trophy}
                  label="Tournaments"
                  value={analytics.tournaments.total}
                  subtext={`${analytics.tournaments.active} active`}
                  color="amber"
                />
                <StatCard
                  icon={Gamepad2}
                  label="Total Matches"
                  value={analytics.matches.total}
                  change={`${analytics.matches.live} live now`}
                  color="green"
                  highlight={analytics.matches.live > 0}
                />
                <StatCard
                  icon={Target}
                  label="Monthly Matches"
                  value={analytics.matches.completedLast30Days}
                  color="purple"
                />
              </div>
            )}

            {/* Charts Row */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Top Games */}
              {analytics && (
                <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
                  <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-primary-400" />
                    Top Games
                  </h2>
                  <div className="space-y-4">
                    {analytics.topGames.map((game, index) => (
                      <div key={game.game} className="flex items-center gap-4">
                        <div className="text-lg font-bold text-dark-500 w-6">#{index + 1}</div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-white font-medium">{game.game}</span>
                            <span className="text-dark-400 text-sm">{game.count} tournaments</span>
                          </div>
                          <div className="h-2 rounded-full bg-dark-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-primary-500 to-amber-500"
                              style={{
                                width: `${(game.count / (analytics.topGames[0]?.count || 1)) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Tournaments */}
              <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
                <div className="p-6 border-b border-dark-800/50 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-400" />
                    Recent Tournaments
                  </h2>
                  <Link
                    href="/admin/tournaments/new"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-500/20 text-primary-400 text-sm font-medium hover:bg-primary-500/30 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create
                  </Link>
                </div>
                <div className="divide-y divide-dark-800/50">
                  {analytics?.tournaments.recent.map((tournament) => (
                    <Link
                      key={tournament.id}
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
                      <span
                        className={cn(
                          'px-2 py-1 rounded text-xs font-semibold',
                          tournament.status === 'REGISTRATION'
                            ? 'bg-green-500/20 text-green-400'
                            : tournament.status === 'IN_PROGRESS'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-dark-600/20 text-dark-400'
                        )}
                      >
                        {tournament.status}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-6">
              <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <QuickAction
                  icon={Plus}
                  label="Create Tournament"
                  href="/admin/tournaments/new"
                />
                <QuickAction
                  icon={Users}
                  label="Manage Users"
                  onClick={() => setActiveTab('users')}
                />
                <QuickAction
                  icon={Gamepad2}
                  label="View Live Matches"
                  href="/matches?live=true"
                />
                <QuickAction
                  icon={Settings}
                  label="Platform Settings"
                  href="/admin/settings"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search users..."
                  className="w-full pl-12 pr-4 py-3 rounded-xl bg-dark-900/60 border border-dark-800/50 text-white placeholder-dark-500 focus:outline-none focus:border-primary-500/50 transition-colors"
                />
              </div>
              <div className="relative">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as Role | '')}
                  className="appearance-none pl-4 pr-10 py-3 rounded-xl bg-dark-900/60 border border-dark-800/50 text-white focus:outline-none focus:border-primary-500/50 cursor-pointer"
                >
                  <option value="">All Roles</option>
                  <option value="USER">User</option>
                  <option value="MODERATOR">Moderator</option>
                  <option value="ADMIN">Admin</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400 pointer-events-none" />
              </div>
            </div>

            {/* Users Table */}
            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-800/50">
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800/50">
                    {usersList
                      .filter(
                        (u) =>
                          u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.displayName.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .filter((u) => !roleFilter || u.role === roleFilter)
                      .map((userItem) => (
                        <UserRow key={userItem.id} user={userItem} currentUserId={user.id} />
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tournaments' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Manage Tournaments</h2>
              <Link
                href="/admin/tournaments/new"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Create Tournament
              </Link>
            </div>

            <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-800/50">
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Tournament
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Game
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Teams
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Start Date
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-dark-400 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800/50">
                    {tournamentsList.map((tournament) => (
                      <tr key={tournament.id} className="hover:bg-dark-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <Link
                            href={`/tournaments/${tournament.id}`}
                            className="font-medium text-white hover:text-primary-400 transition-colors"
                          >
                            {tournament.name}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-dark-400">{tournament.game}</td>
                        <td className="px-6 py-4">
                          <span
                            className={cn(
                              'px-2 py-1 rounded text-xs font-semibold',
                              tournament.status === 'REGISTRATION'
                                ? 'bg-green-500/20 text-green-400'
                                : tournament.status === 'IN_PROGRESS'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-dark-600/20 text-dark-400'
                            )}
                          >
                            {tournament.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-dark-400">
                          {tournament._count?.participants || 0}/{tournament.maxTeams}
                        </td>
                        <td className="px-6 py-4 text-dark-400">
                          {formatDate(tournament.startDate)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/admin/tournaments/${tournament.id}`}
                            className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors inline-flex"
                          >
                            <Settings className="w-4 h-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'matches' && (
          <div className="rounded-2xl bg-dark-900/60 border border-dark-800/50 p-12 text-center">
            <Gamepad2 className="w-16 h-16 text-dark-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Match Management</h2>
            <p className="text-dark-400 mb-6">
              View and manage all matches across tournaments.
            </p>
            <Link
              href="/matches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-400 transition-colors"
            >
              View All Matches
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  change,
  subtext,
  color,
  highlight,
}: {
  icon: React.ElementType
  label: string
  value: number
  change?: string
  subtext?: string
  color: 'blue' | 'green' | 'amber' | 'purple'
  highlight?: boolean
}) {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/20 text-blue-400',
    green: 'from-green-500/20 to-green-600/10 border-green-500/20 text-green-400',
    amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/20 text-amber-400',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/20 text-purple-400',
  }

  return (
    <div className={cn('p-6 rounded-2xl bg-gradient-to-br border', colors[color])}>
      <div className="flex items-center justify-between mb-3">
        <Icon className="w-6 h-6" />
        {highlight && (
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-current"></span>
          </span>
        )}
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value.toLocaleString()}</div>
      <div className="text-sm text-dark-400">{label}</div>
      {(change || subtext) && (
        <div className="text-xs text-dark-500 mt-2">{change || subtext}</div>
      )}
    </div>
  )
}

function QuickAction({
  icon: Icon,
  label,
  href,
  onClick,
}: {
  icon: React.ElementType
  label: string
  href?: string
  onClick?: () => void
}) {
  const content = (
    <div className="flex items-center gap-3 p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-primary-500/30 hover:bg-dark-800 transition-all cursor-pointer">
      <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary-400" />
      </div>
      <span className="font-medium text-white">{label}</span>
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return <button onClick={onClick} className="w-full text-left">{content}</button>
}

function UserRow({ user: userItem, currentUserId }: { user: User; currentUserId: string }) {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <tr className="hover:bg-dark-800/30 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          {userItem.avatar ? (
            <Image
              src={userItem.avatar}
              alt={userItem.displayName}
              width={40}
              height={40}
              className="w-10 h-10 rounded-full"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-dark-700 flex items-center justify-center">
              <Users className="w-5 h-5 text-dark-400" />
            </div>
          )}
          <div>
            <div className="font-medium text-white">{userItem.displayName}</div>
            <div className="text-sm text-dark-500">@{userItem.username}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <span
          className={cn(
            'px-2 py-1 rounded text-xs font-semibold',
            userItem.role === 'ADMIN'
              ? 'bg-red-500/20 text-red-400'
              : userItem.role === 'MODERATOR'
              ? 'bg-purple-500/20 text-purple-400'
              : 'bg-dark-600/20 text-dark-400'
          )}
        >
          {userItem.role}
        </span>
      </td>
      <td className="px-6 py-4">
        {userItem.banned ? (
          <span className="flex items-center gap-1 text-red-400 text-sm">
            <Ban className="w-4 h-4" />
            Banned
          </span>
        ) : (
          <span className="flex items-center gap-1 text-green-400 text-sm">
            <Check className="w-4 h-4" />
            Active
          </span>
        )}
      </td>
      <td className="px-6 py-4 text-dark-400 text-sm">
        {formatRelativeTime(userItem.createdAt)}
      </td>
      <td className="px-6 py-4 text-right">
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            disabled={userItem.id === currentUserId}
            className="p-2 rounded-lg text-dark-400 hover:text-white hover:bg-dark-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-dark-800 border border-dark-700 shadow-xl z-20 py-1">
                <button className="w-full flex items-center gap-2 px-4 py-2 text-sm text-dark-300 hover:text-white hover:bg-dark-700 transition-colors">
                  <UserCog className="w-4 h-4" />
                  Change Role
                </button>
                {userItem.banned ? (
                  <button className="w-full flex items-center gap-2 px-4 py-2 text-sm text-green-400 hover:bg-dark-700 transition-colors">
                    <Check className="w-4 h-4" />
                    Unban User
                  </button>
                ) : (
                  <button className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-dark-700 transition-colors">
                    <Ban className="w-4 h-4" />
                    Ban User
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}
