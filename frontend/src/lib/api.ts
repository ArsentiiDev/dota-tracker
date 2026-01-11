import type {
  User,
  Team,
  Tournament,
  Match,
  PaginatedResponse,
  UserStats,
  Analytics,
  TournamentParticipant,
} from '@/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
export const AUTH_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'}/api/auth/google`

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}${endpoint}`

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(error.error || 'Request failed')
  }

  return res.json()
}

// Auth
export const auth = {
  me: () => fetchAPI<{ user: User }>('/api/auth/me'),
  logout: () => fetchAPI<{ success: boolean }>('/api/auth/logout', { method: 'POST' }),
}

// Users
export const users = {
  get: (id: string) => fetchAPI<User>(`/api/users/${id}`),
  update: (id: string, data: Partial<User>) =>
    fetchAPI<User>(`/api/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  matches: (id: string, page = 1) =>
    fetchAPI<PaginatedResponse<Match>>(`/api/users/${id}/matches?page=${page}`),
  tournaments: (id: string, page = 1) =>
    fetchAPI<PaginatedResponse<TournamentParticipant>>(`/api/users/${id}/tournaments?page=${page}`),
  stats: (id: string) => fetchAPI<UserStats>(`/api/users/${id}/stats`),
}

// Teams
export const teams = {
  list: (page = 1, search?: string) =>
    fetchAPI<PaginatedResponse<Team>>(`/api/teams?page=${page}${search ? `&search=${search}` : ''}`),
  get: (id: string) => fetchAPI<Team>(`/api/teams/${id}`),
  create: (data: { name: string; tag: string; logo?: string }) =>
    fetchAPI<Team>('/api/teams', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Team>) =>
    fetchAPI<Team>(`/api/teams/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  addMember: (teamId: string, userId: string, role?: string) =>
    fetchAPI(`/api/teams/${teamId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId, role }),
    }),
  removeMember: (teamId: string, userId: string) =>
    fetchAPI(`/api/teams/${teamId}/members/${userId}`, { method: 'DELETE' }),
}

// Tournaments
export const tournaments = {
  list: (params: { page?: number; status?: string; game?: string; featured?: boolean } = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.set('page', String(params.page))
    if (params.status) query.set('status', params.status)
    if (params.game) query.set('game', params.game)
    if (params.featured) query.set('featured', 'true')
    return fetchAPI<PaginatedResponse<Tournament>>(`/api/tournaments?${query}`)
  },
  get: (id: string) => fetchAPI<Tournament>(`/api/tournaments/${id}`),
  create: (data: Partial<Tournament>) =>
    fetchAPI<Tournament>('/api/tournaments', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Tournament>) =>
    fetchAPI<Tournament>(`/api/tournaments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  register: (id: string, teamId?: string) =>
    fetchAPI<TournamentParticipant>(`/api/tournaments/${id}/register`, {
      method: 'POST',
      body: JSON.stringify({ teamId }),
    }),
  bracket: (id: string) =>
    fetchAPI<{
      format: string
      participants: TournamentParticipant[]
      rounds: Record<number, Match[]>
      matches: Match[]
    }>(`/api/tournaments/${id}/bracket`),
  generateBracket: (id: string) =>
    fetchAPI<{ success: boolean; rounds: number }>(`/api/tournaments/${id}/generate-bracket`, {
      method: 'POST',
    }),
}

// Matches
export const matches = {
  list: (params: { page?: number; status?: string; tournamentId?: string; live?: boolean } = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.set('page', String(params.page))
    if (params.status) query.set('status', params.status)
    if (params.tournamentId) query.set('tournamentId', params.tournamentId)
    if (params.live) query.set('live', 'true')
    return fetchAPI<PaginatedResponse<Match>>(`/api/matches?${query}`)
  },
  get: (id: string) => fetchAPI<Match>(`/api/matches/${id}`),
  update: (id: string, data: Partial<Match>) =>
    fetchAPI<Match>(`/api/matches/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  report: (id: string, data: { score1: number; score2: number; mapsPicked?: string[] }) =>
    fetchAPI<Match>(`/api/matches/${id}/report`, { method: 'POST', body: JSON.stringify(data) }),
  start: (id: string) => fetchAPI<Match>(`/api/matches/${id}/start`, { method: 'POST' }),
}

// Admin
export const admin = {
  users: (params: { page?: number; search?: string; role?: string; banned?: boolean } = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.set('page', String(params.page))
    if (params.search) query.set('search', params.search)
    if (params.role) query.set('role', params.role)
    if (params.banned !== undefined) query.set('banned', String(params.banned))
    return fetchAPI<PaginatedResponse<User>>(`/api/admin/users?${query}`)
  },
  updateRole: (userId: string, role: string) =>
    fetchAPI(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  banUser: (userId: string, banned: boolean, reason?: string) =>
    fetchAPI(`/api/admin/users/${userId}/ban`, {
      method: 'POST',
      body: JSON.stringify({ banned, reason }),
    }),
  analytics: () => fetchAPI<Analytics>('/api/admin/analytics'),
  matches: (params: { page?: number; status?: string } = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.set('page', String(params.page))
    if (params.status) query.set('status', params.status)
    return fetchAPI<PaginatedResponse<Match>>(`/api/admin/matches?${query}`)
  },
}
