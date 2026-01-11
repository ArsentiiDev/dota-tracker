import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { MatchStatus } from '@prisma/client'

const updateMatchSchema = z.object({
  score1: z.number().int().min(0).optional(),
  score2: z.number().int().min(0).optional(),
  status: z.nativeEnum(MatchStatus).optional(),
  winnerId: z.string().optional(),
  mapsPicked: z.array(z.string()).optional(),
  scheduledAt: z.string().datetime().optional(),
  streamUrl: z.string().url().optional().nullable(),
})

const reportResultSchema = z.object({
  score1: z.number().int().min(0),
  score2: z.number().int().min(0),
  mapsPicked: z.array(z.string()).optional(),
})

const matchesRoutes: FastifyPluginAsync = async (fastify) => {
  // List matches
  fastify.get<{
    Querystring: {
      page?: string
      limit?: string
      status?: MatchStatus
      tournamentId?: string
      live?: string
    }
  }>('/', async (request) => {
    const page = parseInt(request.query.page || '1', 10)
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 50)
    const skip = (page - 1) * limit

    const where: any = {}
    if (request.query.status) where.status = request.query.status
    if (request.query.tournamentId) where.tournamentId = request.query.tournamentId
    if (request.query.live === 'true') where.status = 'LIVE'

    const [matches, total] = await Promise.all([
      fastify.prisma.match.findMany({
        where,
        include: {
          tournament: { select: { id: true, name: true, game: true } },
          team1: { select: { id: true, name: true, tag: true, logo: true } },
          team2: { select: { id: true, name: true, tag: true, logo: true } },
          player1: { select: { id: true, username: true, displayName: true, avatar: true } },
          player2: { select: { id: true, username: true, displayName: true, avatar: true } },
        },
        orderBy: [{ status: 'asc' }, { scheduledAt: 'asc' }],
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

  // Get match by ID
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const match = await fastify.prisma.match.findUnique({
      where: { id: request.params.id },
      include: {
        tournament: {
          select: { id: true, name: true, game: true, format: true, rules: true },
        },
        team1: {
          include: {
            members: {
              include: {
                user: { select: { id: true, username: true, displayName: true, avatar: true } },
              },
            },
          },
        },
        team2: {
          include: {
            members: {
              include: {
                user: { select: { id: true, username: true, displayName: true, avatar: true } },
              },
            },
          },
        },
        player1: { select: { id: true, username: true, displayName: true, avatar: true } },
        player2: { select: { id: true, username: true, displayName: true, avatar: true } },
        chatMessages: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { createdAt: 'asc' },
          take: 100,
        },
      },
    })

    if (!match) {
      return reply.status(404).send({ error: 'Match not found' })
    }

    return match
  })

  // Update match (admin only)
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateMatchSchema> }>(
    '/:id',
    { preHandler: [fastify.requireAdmin] },
    async (request, reply) => {
      const match = await fastify.prisma.match.findUnique({
        where: { id: request.params.id },
      })

      if (!match) {
        return reply.status(404).send({ error: 'Match not found' })
      }

      const data = updateMatchSchema.parse(request.body)

      const updated = await fastify.prisma.match.update({
        where: { id: request.params.id },
        data: {
          ...data,
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
          startedAt: data.status === 'LIVE' && !match.startedAt ? new Date() : undefined,
          endedAt: data.status === 'COMPLETED' && !match.endedAt ? new Date() : undefined,
        },
        include: {
          tournament: { select: { id: true, name: true } },
          team1: { select: { id: true, name: true, tag: true } },
          team2: { select: { id: true, name: true, tag: true } },
        },
      })

      // Broadcast update via WebSocket
      fastify.io.to(`match:${request.params.id}`).emit('match:updated', updated)

      if (data.score1 !== undefined || data.score2 !== undefined) {
        fastify.io.to(`match:${request.params.id}`).emit('match:score-updated', {
          matchId: request.params.id,
          score1: updated.score1,
          score2: updated.score2,
        })
      }

      if (data.status && data.status !== match.status) {
        fastify.io.to(`match:${request.params.id}`).emit('match:status-changed', {
          matchId: request.params.id,
          status: updated.status,
        })
      }

      return updated
    }
  )

  // Report match result (participants can report)
  fastify.post<{ Params: { id: string }; Body: z.infer<typeof reportResultSchema> }>(
    '/:id/report',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const match = await fastify.prisma.match.findUnique({
        where: { id: request.params.id },
        include: {
          team1: { include: { members: true } },
          team2: { include: { members: true } },
        },
      })

      if (!match) {
        return reply.status(404).send({ error: 'Match not found' })
      }

      // Check if user is a participant
      const isParticipant =
        match.player1Id === request.user!.id ||
        match.player2Id === request.user!.id ||
        match.team1?.members.some((m) => m.userId === request.user!.id) ||
        match.team2?.members.some((m) => m.userId === request.user!.id) ||
        request.user!.role === 'ADMIN' ||
        request.user!.role === 'MODERATOR'

      if (!isParticipant) {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      if (match.status === 'COMPLETED') {
        return reply.status(400).send({ error: 'Match already completed' })
      }

      const data = reportResultSchema.parse(request.body)

      // Determine winner
      let winnerId: string | null = null
      if (data.score1 > data.score2) {
        winnerId = match.team1Id || match.player1Id
      } else if (data.score2 > data.score1) {
        winnerId = match.team2Id || match.player2Id
      }

      const updated = await fastify.prisma.match.update({
        where: { id: request.params.id },
        data: {
          score1: data.score1,
          score2: data.score2,
          winnerId,
          mapsPicked: data.mapsPicked || [],
          status: 'COMPLETED',
          endedAt: new Date(),
        },
        include: {
          tournament: { select: { id: true, name: true } },
          team1: { select: { id: true, name: true, tag: true } },
          team2: { select: { id: true, name: true, tag: true } },
        },
      })

      // Update bracket for tournament matches
      if (match.tournamentId && winnerId) {
        await updateBracket(fastify, match.tournamentId, match.round || 1, match.bracketPos || 0, winnerId)
      }

      // Broadcast update
      fastify.io.to(`match:${request.params.id}`).emit('match:completed', updated)

      return updated
    }
  )

  // Start match (admin or participants)
  fastify.post<{ Params: { id: string } }>(
    '/:id/start',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const match = await fastify.prisma.match.findUnique({
        where: { id: request.params.id },
        include: {
          team1: { include: { members: true } },
          team2: { include: { members: true } },
        },
      })

      if (!match) {
        return reply.status(404).send({ error: 'Match not found' })
      }

      if (match.status !== 'SCHEDULED') {
        return reply.status(400).send({ error: 'Match cannot be started' })
      }

      // Check authorization
      const isAuthorized =
        request.user!.role === 'ADMIN' ||
        request.user!.role === 'MODERATOR' ||
        match.player1Id === request.user!.id ||
        match.team1?.members.some((m) => m.userId === request.user!.id && m.role !== 'MEMBER')

      if (!isAuthorized) {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      const updated = await fastify.prisma.match.update({
        where: { id: request.params.id },
        data: {
          status: 'LIVE',
          startedAt: new Date(),
        },
      })

      fastify.io.to(`match:${request.params.id}`).emit('match:status-changed', {
        matchId: request.params.id,
        status: 'LIVE',
      })

      return updated
    }
  )
}

// Helper function to advance winner in bracket
async function updateBracket(
  fastify: any,
  tournamentId: string,
  currentRound: number,
  currentPos: number,
  winnerId: string
) {
  // Find next round match
  const nextRound = currentRound + 1
  const nextPos = Math.floor(currentPos / 2)
  const isFirstInPair = currentPos % 2 === 0

  const nextMatch = await fastify.prisma.match.findFirst({
    where: {
      tournamentId,
      round: nextRound,
      bracketPos: nextPos,
    },
  })

  if (nextMatch) {
    // Determine if this is team or player-based
    const tournament = await fastify.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { participants: { take: 1 } },
    })

    const isTeamBased = tournament?.participants[0]?.teamId != null

    await fastify.prisma.match.update({
      where: { id: nextMatch.id },
      data: isFirstInPair
        ? isTeamBased
          ? { team1Id: winnerId }
          : { player1Id: winnerId }
        : isTeamBased
          ? { team2Id: winnerId }
          : { player2Id: winnerId },
    })
  } else {
    // This was the final - update tournament as completed
    const participant = await fastify.prisma.tournamentParticipant.findFirst({
      where: {
        tournamentId,
        OR: [{ teamId: winnerId }, { userId: winnerId }],
      },
    })

    if (participant) {
      await fastify.prisma.tournamentParticipant.update({
        where: { id: participant.id },
        data: { placement: 1 },
      })
    }

    await fastify.prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: 'COMPLETED' },
    })
  }
}

export default matchesRoutes
