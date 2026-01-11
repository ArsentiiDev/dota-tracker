import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).optional(),
  displayName: z.string().min(1).max(50).optional(),
  avatar: z.string().url().optional(),
})

const usersRoutes: FastifyPluginAsync = async (fastify) => {
  // Get user profile
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const user = await fastify.prisma.user.findUnique({
      where: { id: request.params.id },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatar: true,
        role: true,
        createdAt: true,
        teamMembers: {
          include: {
            team: {
              select: { id: true, name: true, tag: true, logo: true },
            },
          },
        },
        _count: {
          select: {
            matchesAsP1: true,
            matchesAsP2: true,
            tournamentParticipations: true,
          },
        },
      },
    })

    if (!user) {
      return reply.status(404).send({ error: 'User not found' })
    }

    return user
  })

  // Update own profile
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateProfileSchema> }>(
    '/:id',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      if (request.user!.id !== request.params.id && request.user!.role !== 'ADMIN') {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      const data = updateProfileSchema.parse(request.body)

      // Check username uniqueness
      if (data.username) {
        const existing = await fastify.prisma.user.findUnique({
          where: { username: data.username },
        })
        if (existing && existing.id !== request.params.id) {
          return reply.status(400).send({ error: 'Username already taken' })
        }
      }

      const user = await fastify.prisma.user.update({
        where: { id: request.params.id },
        data,
        select: {
          id: true,
          username: true,
          displayName: true,
          avatar: true,
          role: true,
        },
      })

      return user
    }
  )

  // Get user's match history
  fastify.get<{ Params: { id: string }; Querystring: { page?: string; limit?: string } }>(
    '/:id/matches',
    async (request) => {
      const page = parseInt(request.query.page || '1', 10)
      const limit = Math.min(parseInt(request.query.limit || '20', 10), 50)
      const skip = (page - 1) * limit

      const [matches, total] = await Promise.all([
        fastify.prisma.match.findMany({
          where: {
            OR: [{ player1Id: request.params.id }, { player2Id: request.params.id }],
            status: 'COMPLETED',
          },
          include: {
            tournament: { select: { id: true, name: true, game: true } },
            team1: { select: { id: true, name: true, tag: true, logo: true } },
            team2: { select: { id: true, name: true, tag: true, logo: true } },
            player1: { select: { id: true, username: true, displayName: true, avatar: true } },
            player2: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { endedAt: 'desc' },
          skip,
          take: limit,
        }),
        fastify.prisma.match.count({
          where: {
            OR: [{ player1Id: request.params.id }, { player2Id: request.params.id }],
            status: 'COMPLETED',
          },
        }),
      ])

      return {
        data: matches,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    }
  )

  // Get user's tournaments
  fastify.get<{ Params: { id: string }; Querystring: { page?: string; limit?: string } }>(
    '/:id/tournaments',
    async (request) => {
      const page = parseInt(request.query.page || '1', 10)
      const limit = Math.min(parseInt(request.query.limit || '20', 10), 50)
      const skip = (page - 1) * limit

      const [participations, total] = await Promise.all([
        fastify.prisma.tournamentParticipant.findMany({
          where: { userId: request.params.id },
          include: {
            tournament: {
              select: {
                id: true,
                name: true,
                game: true,
                format: true,
                status: true,
                startDate: true,
                prizePool: true,
              },
            },
            team: { select: { id: true, name: true, tag: true, logo: true } },
          },
          orderBy: { tournament: { startDate: 'desc' } },
          skip,
          take: limit,
        }),
        fastify.prisma.tournamentParticipant.count({
          where: { userId: request.params.id },
        }),
      ])

      return {
        data: participations,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    }
  )

  // Get user stats
  fastify.get<{ Params: { id: string } }>('/:id/stats', async (request, reply) => {
    const user = await fastify.prisma.user.findUnique({
      where: { id: request.params.id },
    })

    if (!user) {
      return reply.status(404).send({ error: 'User not found' })
    }

    const [totalMatches, wins, tournaments, teams] = await Promise.all([
      fastify.prisma.match.count({
        where: {
          OR: [{ player1Id: request.params.id }, { player2Id: request.params.id }],
          status: 'COMPLETED',
        },
      }),
      fastify.prisma.match.count({
        where: {
          winnerId: request.params.id,
          status: 'COMPLETED',
        },
      }),
      fastify.prisma.tournamentParticipant.count({
        where: { userId: request.params.id },
      }),
      fastify.prisma.teamMember.count({
        where: { userId: request.params.id },
      }),
    ])

    return {
      totalMatches,
      wins,
      losses: totalMatches - wins,
      winRate: totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0,
      tournaments,
      teams,
    }
  })
}

export default usersRoutes
