export type Role = 'USER' | 'ADMIN' | 'MODERATOR'
export type TeamMemberRole = 'OWNER' | 'CAPTAIN' | 'MEMBER'
export type TournamentFormat = 'SINGLE_ELIMINATION' | 'DOUBLE_ELIMINATION' | 'ROUND_ROBIN' | 'SWISS' | 'LEAGUE'
export type TournamentStatus = 'REGISTRATION' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
export type MatchStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED'

export interface User {
  id: string
  email: string
  username: string
  displayName: string
  avatar?: string
  role: Role
  banned?: boolean
  banReason?: string
  createdAt: string
  updatedAt?: string
  _count?: {
    matchesAsP1: number
    matchesAsP2: number
    tournamentParticipations: number
    teamMembers: number
  }
}

export interface Team {
  id: string
  name: string
  tag: string
  logo?: string
  ownerId: string
  owner?: User
  members?: TeamMember[]
  createdAt: string
  _count?: {
    members: number
    matchesAsT1: number
    matchesAsT2: number
  }
}

export interface TeamMember {
  id: string
  teamId: string
  userId: string
  role: TeamMemberRole
  joinedAt: string
  team?: Team
  user?: User
}

export interface Tournament {
  id: string
  name: string
  description?: string
  game: string
  format: TournamentFormat
  status: TournamentStatus
  maxTeams: number
  teamSize: number
  prizePool?: string
  startDate: string
  endDate?: string
  rules?: string
  featured: boolean
  createdAt: string
  participants?: TournamentParticipant[]
  matches?: Match[]
  _count?: {
    participants: number
    matches: number
  }
}

export interface TournamentParticipant {
  id: string
  tournamentId: string
  teamId?: string
  userId?: string
  seed?: number
  eliminated: boolean
  placement?: number
  registeredAt: string
  tournament?: Tournament
  team?: Team
  user?: User
}

export interface Match {
  id: string
  tournamentId?: string
  team1Id?: string
  team2Id?: string
  player1Id?: string
  player2Id?: string
  score1: number
  score2: number
  winnerId?: string
  status: MatchStatus
  round?: number
  bracketPos?: number
  bestOf: number
  scheduledAt?: string
  startedAt?: string
  endedAt?: string
  mapsPicked: string[]
  streamUrl?: string
  createdAt: string
  tournament?: Tournament
  team1?: Team
  team2?: Team
  player1?: User
  player2?: User
  chatMessages?: ChatMessage[]
}

export interface ChatMessage {
  id: string
  matchId: string
  userId: string
  content: string
  createdAt: string
  user?: User
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface UserStats {
  totalMatches: number
  wins: number
  losses: number
  winRate: number
  tournaments: number
  teams: number
}

export interface Analytics {
  users: {
    total: number
    newLast30Days: number
    newLast7Days: number
  }
  teams: {
    total: number
  }
  tournaments: {
    total: number
    active: number
    recent: Tournament[]
  }
  matches: {
    total: number
    live: number
    completedLast30Days: number
  }
  topGames: { game: string; count: number }[]
}
