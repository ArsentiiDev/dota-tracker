'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  Trophy,
  Zap,
  Users,
  Target,
  ChevronRight,
  Gamepad2,
  Crown,
  Flame,
  ArrowRight,
  Play,
  Shield,
  Timer,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { AUTH_URL } from '@/lib/api'

// Mock data for demonstration
const featuredTournaments = [
  {
    id: '1',
    name: 'Valorant Champions Cup',
    game: 'VALORANT',
    prizePool: '$50,000',
    status: 'REGISTRATION',
    participants: 48,
    maxTeams: 64,
    startDate: '2026-01-20',
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop',
  },
  {
    id: '2',
    name: 'CS2 Winter League',
    game: 'CS2',
    prizePool: '$25,000',
    status: 'IN_PROGRESS',
    participants: 32,
    maxTeams: 32,
    startDate: '2026-01-15',
    image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400&h=300&fit=crop',
  },
  {
    id: '3',
    name: 'League Masters',
    game: 'League of Legends',
    prizePool: '$100,000',
    status: 'REGISTRATION',
    participants: 12,
    maxTeams: 16,
    startDate: '2026-02-01',
    image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=300&fit=crop',
  },
]

const liveMatches = [
  {
    id: '1',
    team1: { name: 'Sentinels', tag: 'SEN', score: 12 },
    team2: { name: 'Cloud9', tag: 'C9', score: 10 },
    tournament: 'VCT Americas',
    game: 'VALORANT',
    map: 'Haven',
  },
  {
    id: '2',
    team1: { name: 'NAVI', tag: 'NAVI', score: 14 },
    team2: { name: 'FaZe Clan', tag: 'FAZE', score: 14 },
    tournament: 'IEM Katowice',
    game: 'CS2',
    map: 'Inferno',
  },
  {
    id: '3',
    team1: { name: 'T1', tag: 'T1', score: 2 },
    team2: { name: 'Gen.G', tag: 'GEN', score: 1 },
    tournament: 'LCK Spring',
    game: 'League of Legends',
    map: 'Game 4',
  },
]

const stats = [
  { label: 'Active Players', value: '50K+', icon: Users },
  { label: 'Tournaments', value: '1,200+', icon: Trophy },
  { label: 'Matches Played', value: '250K+', icon: Target },
  { label: 'Prize Pool', value: '$2M+', icon: Crown },
]

const steps = [
  {
    icon: Users,
    title: 'Create Your Profile',
    description: 'Sign up with Google and build your competitive gaming identity.',
  },
  {
    icon: Shield,
    title: 'Join or Create a Team',
    description: 'Find teammates or register solo for individual tournaments.',
  },
  {
    icon: Trophy,
    title: 'Enter Tournaments',
    description: 'Browse and register for tournaments across multiple games.',
  },
  {
    icon: Flame,
    title: 'Compete & Win',
    description: 'Battle your way through brackets and claim victory.',
  },
]

function LiveIndicator() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-500/20 border border-red-500/30">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
      </span>
      <span className="text-xs font-semibold text-red-400 uppercase tracking-wider">Live</span>
    </span>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    REGISTRATION: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    IN_PROGRESS: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    COMPLETED: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  }

  const labels: Record<string, string> = {
    REGISTRATION: 'Open',
    IN_PROGRESS: 'Live',
    COMPLETED: 'Ended',
  }

  return (
    <span
      className={cn(
        'px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border',
        styles[status] || styles.COMPLETED
      )}
    >
      {labels[status] || status}
    </span>
  )
}

export default function HomePage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-dark-950" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(249,115,22,0.15),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_20%,rgba(251,146,60,0.08),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_20%_80%,rgba(249,115,22,0.06),transparent)]" />
        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                             linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left content */}
            <div
              className={cn(
                'transition-all duration-1000',
                mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              )}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 mb-6">
                <Zap className="w-4 h-4 text-primary-400" />
                <span className="text-sm font-medium text-primary-400">Season 4 Now Live</span>
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.9] tracking-tight mb-6">
                <span className="text-white">Compete.</span>
                <br />
                <span className="text-white">Dominate.</span>
                <br />
                <span className="bg-gradient-to-r from-primary-400 via-primary-500 to-amber-500 bg-clip-text text-transparent">
                  Become Legend.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-dark-400 max-w-xl mb-8 leading-relaxed">
                The ultimate esports tournament platform. Join thousands of players competing in
                professional-grade tournaments across your favorite games.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/tournaments"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-primary-500 to-primary-600 text-white font-bold text-lg shadow-2xl shadow-primary-500/25 hover:shadow-primary-500/40 hover:from-primary-400 hover:to-primary-500 transition-all duration-300"
                >
                  Browse Tournaments
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/matches?live=true"
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-lg hover:bg-white/10 hover:border-white/20 transition-all duration-300"
                >
                  <Play className="w-5 h-5" />
                  Watch Live
                </Link>
              </div>
            </div>

            {/* Right content - Hero visual */}
            <div
              className={cn(
                'relative transition-all duration-1000 delay-300',
                mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
              )}
            >
              <div className="relative">
                {/* Glowing orb */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-500/20 rounded-full blur-[100px] animate-pulse" />

                {/* Stats cards floating */}
                <div className="relative grid grid-cols-2 gap-4">
                  {stats.map((stat, index) => (
                    <div
                      key={stat.label}
                      className={cn(
                        'group p-6 rounded-2xl bg-dark-900/60 backdrop-blur-xl border border-dark-700/50 hover:border-primary-500/30 transition-all duration-500',
                        index === 1 && 'translate-y-8',
                        index === 2 && 'translate-y-4'
                      )}
                      style={{
                        animationDelay: `${index * 100}ms`,
                      }}
                    >
                      <stat.icon className="w-8 h-8 text-primary-500 mb-3 group-hover:scale-110 transition-transform" />
                      <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                      <div className="text-sm text-dark-400">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Matches Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                <Gamepad2 className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">Live Matches</h2>
                <p className="text-dark-400">Watch the action unfold in real-time</p>
              </div>
            </div>
            <Link
              href="/matches?live=true"
              className="hidden sm:flex items-center gap-2 text-primary-400 hover:text-primary-300 font-medium transition-colors"
            >
              View All <ChevronRight className="w-5 h-5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {liveMatches.map((match, index) => (
              <Link
                key={match.id}
                href={`/match/${match.id}`}
                className={cn(
                  'group relative p-6 rounded-2xl bg-dark-900/60 backdrop-blur-xl border border-dark-700/50 hover:border-red-500/30 transition-all duration-500',
                  mounted && 'animate-fadeIn'
                )}
                style={{ animationDelay: `${index * 100 + 500}ms` }}
              >
                {/* Glow effect on hover */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-red-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-medium text-dark-400 uppercase tracking-wider">
                      {match.game}
                    </span>
                    <LiveIndicator />
                  </div>

                  <div className="text-sm text-dark-400 mb-4">{match.tournament}</div>

                  {/* Score display */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-center flex-1">
                      <div className="text-lg font-bold text-white mb-1">{match.team1.tag}</div>
                      <div className="text-3xl font-black text-white tabular-nums">
                        {match.team1.score}
                      </div>
                    </div>
                    <div className="px-4">
                      <div className="w-10 h-10 rounded-full bg-dark-800 flex items-center justify-center">
                        <span className="text-sm font-bold text-dark-400">VS</span>
                      </div>
                    </div>
                    <div className="text-center flex-1">
                      <div className="text-lg font-bold text-white mb-1">{match.team2.tag}</div>
                      <div className="text-3xl font-black text-white tabular-nums">
                        {match.team2.score}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 text-sm text-dark-400">
                    <Timer className="w-4 h-4" />
                    {match.map}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Tournaments Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-500/20 border border-primary-500/30 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-white">Featured Tournaments</h2>
                <p className="text-dark-400">Compete for glory and prizes</p>
              </div>
            </div>
            <Link
              href="/tournaments"
              className="hidden sm:flex items-center gap-2 text-primary-400 hover:text-primary-300 font-medium transition-colors"
            >
              View All <ChevronRight className="w-5 h-5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {featuredTournaments.map((tournament, index) => (
              <Link
                key={tournament.id}
                href={`/tournaments/${tournament.id}`}
                className="group relative rounded-2xl overflow-hidden bg-dark-900/60 backdrop-blur-xl border border-dark-700/50 hover:border-primary-500/30 transition-all duration-500"
              >
                {/* Image */}
                <div className="relative h-48 overflow-hidden">
                  <div
                    className="absolute inset-0 bg-cover bg-center transform group-hover:scale-110 transition-transform duration-700"
                    style={{ backgroundImage: `url(${tournament.image})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-950 via-dark-950/50 to-transparent" />
                  <div className="absolute top-4 right-4">
                    <StatusBadge status={tournament.status} />
                  </div>
                </div>

                {/* Content */}
                <div className="relative p-6 -mt-8">
                  <div className="text-xs font-semibold text-primary-400 uppercase tracking-wider mb-2">
                    {tournament.game}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-400 transition-colors">
                    {tournament.name}
                  </h3>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-dark-400">
                      <Crown className="w-4 h-4 text-amber-400" />
                      <span className="font-semibold text-amber-400">{tournament.prizePool}</span>
                    </div>
                    <div className="flex items-center gap-2 text-dark-400">
                      <Users className="w-4 h-4" />
                      <span>
                        {tournament.participants}/{tournament.maxTeams}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 h-1.5 rounded-full bg-dark-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-500 to-amber-500 transition-all duration-500"
                      style={{
                        width: `${(tournament.participants / tournament.maxTeams) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-lg text-dark-400 max-w-2xl mx-auto">
              Get started in minutes and join the competitive gaming community
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={step.title} className="relative group">
                {/* Connector line */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-px bg-gradient-to-r from-dark-700 to-transparent" />
                )}

                <div className="relative p-6 rounded-2xl bg-dark-900/40 border border-dark-800/50 hover:border-primary-500/30 transition-all duration-300">
                  {/* Step number */}
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-sm font-bold text-white">
                    {index + 1}
                  </div>

                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-primary-600/10 border border-primary-500/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <step.icon className="w-8 h-8 text-primary-400" />
                  </div>

                  <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                  <p className="text-dark-400 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden">
            {/* Background effects */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/20 via-dark-900 to-dark-950" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(249,115,22,0.15),transparent)]" />

            <div className="relative p-12 sm:p-16 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/20 border border-primary-500/30 mb-6">
                <Flame className="w-4 h-4 text-primary-400" />
                <span className="text-sm font-medium text-primary-400">Join 50,000+ Players</span>
              </div>

              <h2 className="text-3xl sm:text-5xl font-bold text-white mb-6">
                Ready to Prove Yourself?
              </h2>

              <p className="text-lg text-dark-300 max-w-xl mx-auto mb-8">
                Create your account today and start competing in tournaments. Your path to esports
                glory begins here.
              </p>

              <a
                href={AUTH_URL}
                className="group inline-flex items-center justify-center gap-3 px-10 py-5 rounded-xl bg-white text-dark-950 font-bold text-lg hover:bg-dark-100 transition-all duration-300 shadow-2xl shadow-white/10"
              >
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-4 sm:px-6 lg:px-8 border-t border-dark-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white">MatchTracker</span>
            </div>
            <div className="text-sm text-dark-500">
              &copy; {new Date().getFullYear()} MatchTracker. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  )
}
