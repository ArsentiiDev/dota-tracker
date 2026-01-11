import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { Role } from '@prisma/client'

const updateRoleSchema = z.object({
  role: z.nativeEnum(Role),
})

const banUserSchema = z.object({
  banned: z.boolean(),
  reason: z.string().optional(),
})

const adminRoutes: FastifyPluginAsync = async (fastify) => {
  // All routes require admin
  fastify.addHook('preHandler', fastify.requireAdmin)

  // List all users
  fastify.get<{
    Querystring: {
      page?: string
      limit?: string
      search?: string
      role?: Role
      banned?: string
    }
  }>('/users', async (request) => {
    const page = parseInt(request.query.page || '1', 10)
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 100)
    const skip = (page - 1) * limit

    const where: any = {}
    if (request.query.search) {
      where.OR = [
        { username: { contains: request.query.search, mode: 'insensitive' } },
        { email: { contains: request.query.search, mode: 'insensitive' } },
        { displayName: { contains: request.query.search, mode: 'insensitive' } },
      ]
    }
    if (request.query.role) where.role = request.query.role
    if (request.query.banned === 'true') where.banned = true
    if (request.query.banned === 'false') where.banned = false

    const [users, total] = await Promise.all([
      fastify.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          avatar: true,
          role: true,
          banned: true,
          banReason: true,
          createdAt: true,
          _count: {
            select: {
              matchesAsP1: true,
              matchesAsP2: true,
              tournamentParticipations: true,
              teamMembers: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      fastify.prisma.user.count({ where }),
    ])

    return {
      data: users,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    }
  })

  // Update user role
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateRoleSchema> }>(
    '/users/:id/role',
    async (request, reply) => {
      const user = await fastify.prisma.user.findUnique({
        where: { id: request.params.id },
      })

      if (!user) {
        return reply.status(404).send({ error: 'User not found' })
      }

      // Prevent demoting yourself
      if (request.params.id === request.user!.id) {
        return reply.status(400).send({ error: 'Cannot change your own role' })
      }

      const data = updateRoleSchema.parse(request.body)

      const updated = await fastify.prisma.user.update({
        where: { id: request.params.id },
        data: { role: data.role },
        select: {
          id: true,
          username: true,
          displayName: true,
          role: true,
        },
      })

      return updated
    }
  )

  // Ban/unban user
  fastify.post<{ Params: { id: string }; Body: z.infer<typeof banUserSchema> }>(
    '/users/:id/ban',
    async (request, reply) => {
      const user = await fastify.prisma.user.findUnique({
        where: { id: request.params.id },
      })

      if (!user) {
        return reply.status(404).send({ error: 'User not found' })
      }

      // Prevent banning yourself or other admins
      if (request.params.id === request.user!.id) {
        return reply.status(400).send({ error: 'Cannot ban yourself' })
      }

      if (user.role === 'ADMIN') {
        return reply.status(400).send({ error: 'Cannot ban an admin' })
      }

      const data = banUserSchema.parse(request.body)

      const updated = await fastify.prisma.user.update({
        where: { id: request.params.id },
        data: {
          banned: data.banned,
          banReason: data.banned ? data.reason : null,
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          banned: true,
          banReason: true,
        },
      })

      return updated
    }
  )

  // Platform analytics
  fastify.get('/analytics', async () => {
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const [
      totalUsers,
      newUsersLast30Days,
      newUsersLast7Days,
      totalTeams,
      totalTournaments,
      activeTournaments,
      totalMatches,
      liveMatches,
      completedMatchesLast30Days,
    ] = await Promise.all([
      fastify.prisma.user.count(),
      fastify.prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      fastify.prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      fastify.prisma.team.count(),
      fastify.prisma.tournament.count(),
      fastify.prisma.tournament.count({ where: { status: 'IN_PROGRESS' } }),
      fastify.prisma.match.count(),
      fastify.prisma.match.count({ where: { status: 'LIVE' } }),
      fastify.prisma.match.count({
        where: { status: 'COMPLETED', endedAt: { gte: thirtyDaysAgo } },
      }),
    ])

    // Get top games
    const topGames = await fastify.prisma.tournament.groupBy({
      by: ['game'],
      _count: { game: true },
      orderBy: { _count: { game: 'desc' } },
      take: 5,
    })

    // Recent activity
    const recentTournaments = await fastify.prisma.tournament.findMany({
      where: { status: { in: ['REGISTRATION', 'IN_PROGRESS'] } },
      select: {
        id: true,
        name: true,
        game: true,
        status: true,
        startDate: true,
        _count: { select: { participants: true } },
      },
      orderBy: { startDate: 'asc' },
      take: 5,
    })

    return {
      users: {
        total: totalUsers,
        newLast30Days: newUsersLast30Days,
        newLast7Days: newUsersLast7Days,
      },
      teams: {
        total: totalTeams,
      },
      tournaments: {
        total: totalTournaments,
        active: activeTournaments,
        recent: recentTournaments,
      },
      matches: {
        total: totalMatches,
        live: liveMatches,
        completedLast30Days: completedMatchesLast30Days,
      },
      topGames: topGames.map((g) => ({ game: g.game, count: g._count.game })),
    }
  })

  // Get all matches (with more details for admin)
  fastify.get<{
    Querystring: { page?: string; limit?: string; status?: string }
  }>('/matches', async (request) => {
    const page = parseInt(request.query.page || '1', 10)
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 100)
    const skip = (page - 1) * limit

    const where: any = {}
    if (request.query.status) where.status = request.query.status

    const [matches, total] = await Promise.all([
      fastify.prisma.match.findMany({
        where,
        include: {
          tournament: { select: { id: true, name: true, game: true } },
          team1: { select: { id: true, name: true, tag: true } },
          team2: { select: { id: true, name: true, tag: true } },
          player1: { select: { id: true, username: true, displayName: true } },
          player2: { select: { id: true, username: true, displayName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      fastify.prisma.match.count({ where }),
    ])

    return {
      data: matches,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    }
  })
}

export default adminRoutes
