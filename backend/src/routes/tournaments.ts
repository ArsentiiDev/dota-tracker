import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { TournamentFormat, TournamentStatus } from '@prisma/client'

const createTournamentSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().optional(),
  game: z.string().min(1),
  format: z.nativeEnum(TournamentFormat),
  maxTeams: z.number().int().min(2).max(256),
  teamSize: z.number().int().min(1).max(10).default(5),
  prizePool: z.string().optional(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  rules: z.string().optional(),
  featured: z.boolean().default(false),
})

const updateTournamentSchema = createTournamentSchema.partial().extend({
  status: z.nativeEnum(TournamentStatus).optional(),
})

const tournamentsRoutes: FastifyPluginAsync = async (fastify) => {
  // List tournaments
  fastify.get<{
    Querystring: {
      page?: string
      limit?: string
      status?: TournamentStatus
      game?: string
      featured?: string
    }
  }>('/', async (request) => {
    const page = parseInt(request.query.page || '1', 10)
    const limit = Math.min(parseInt(request.query.limit || '20', 10), 50)
    const skip = (page - 1) * limit

    const where: any = {}
    if (request.query.status) where.status = request.query.status
    if (request.query.game) where.game = { contains: request.query.game, mode: 'insensitive' }
    if (request.query.featured === 'true') where.featured = true

    const [tournaments, total] = await Promise.all([
      fastify.prisma.tournament.findMany({
        where,
        include: {
          _count: { select: { participants: true, matches: true } },
        },
        orderBy: [{ featured: 'desc' }, { startDate: 'asc' }],
        skip,
        take: limit,
      }),
      fastify.prisma.tournament.count({ where }),
    ])

    return {
      data: tournaments,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    }
  })

  // Get tournament by ID
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const tournament = await fastify.prisma.tournament.findUnique({
      where: { id: request.params.id },
      include: {
        participants: {
          include: {
            team: {
              select: {
                id: true,
                name: true,
                tag: true,
                logo: true,
                _count: { select: { members: true } },
              },
            },
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: [{ seed: 'asc' }, { registeredAt: 'asc' }],
        },
        matches: {
          include: {
            team1: { select: { id: true, name: true, tag: true, logo: true } },
            team2: { select: { id: true, name: true, tag: true, logo: true } },
            player1: { select: { id: true, username: true, displayName: true, avatar: true } },
            player2: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: [{ round: 'asc' }, { bracketPos: 'asc' }],
        },
        _count: { select: { participants: true, matches: true } },
      },
    })

    if (!tournament) {
      return reply.status(404).send({ error: 'Tournament not found' })
    }

    return tournament
  })

  // Create tournament (admin only)
  fastify.post<{ Body: z.infer<typeof createTournamentSchema> }>(
    '/',
    { preHandler: [fastify.requireAdmin] },
    async (request, reply) => {
      const data = createTournamentSchema.parse(request.body)

      const tournament = await fastify.prisma.tournament.create({
        data: {
          ...data,
          startDate: new Date(data.startDate),
          endDate: data.endDate ? new Date(data.endDate) : null,
        },
      })

      return reply.status(201).send(tournament)
    }
  )

  // Update tournament (admin only)
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateTournamentSchema> }>(
    '/:id',
    { preHandler: [fastify.requireAdmin] },
    async (request, reply) => {
      const existing = await fastify.prisma.tournament.findUnique({
        where: { id: request.params.id },
      })

      if (!existing) {
        return reply.status(404).send({ error: 'Tournament not found' })
      }

      const data = updateTournamentSchema.parse(request.body)

      const tournament = await fastify.prisma.tournament.update({
        where: { id: request.params.id },
        data: {
          ...data,
          startDate: data.startDate ? new Date(data.startDate) : undefined,
          endDate: data.endDate ? new Date(data.endDate) : undefined,
        },
      })

      return tournament
    }
  )

  // Register for tournament
  fastify.post<{ Params: { id: string }; Body: { teamId?: string } }>(
    '/:id/register',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const tournament = await fastify.prisma.tournament.findUnique({
        where: { id: request.params.id },
        include: { _count: { select: { participants: true } } },
      })

      if (!tournament) {
        return reply.status(404).send({ error: 'Tournament not found' })
      }

      if (tournament.status !== 'REGISTRATION') {
        return reply.status(400).send({ error: 'Tournament registration is closed' })
      }

      if (tournament._count.participants >= tournament.maxTeams) {
        return reply.status(400).send({ error: 'Tournament is full' })
      }

      // Team-based registration
      if (request.body.teamId) {
        // Check if user is team owner/captain
        const teamMember = await fastify.prisma.teamMember.findFirst({
          where: {
            teamId: request.body.teamId,
            userId: request.user!.id,
            role: { in: ['OWNER', 'CAPTAIN'] },
          },
        })

        if (!teamMember) {
          return reply.status(403).send({ error: 'Only team owners or captains can register' })
        }

        // Check if team is already registered
        const existing = await fastify.prisma.tournamentParticipant.findUnique({
          where: {
            tournamentId_teamId: {
              tournamentId: request.params.id,
              teamId: request.body.teamId,
            },
          },
        })

        if (existing) {
          return reply.status(400).send({ error: 'Team is already registered' })
        }

        const participant = await fastify.prisma.tournamentParticipant.create({
          data: {
            tournamentId: request.params.id,
            teamId: request.body.teamId,
          },
          include: {
            team: { select: { id: true, name: true, tag: true, logo: true } },
          },
        })

        return reply.status(201).send(participant)
      }

      // Individual registration
      const existing = await fastify.prisma.tournamentParticipant.findUnique({
        where: {
          tournamentId_userId: {
            tournamentId: request.params.id,
            userId: request.user!.id,
          },
        },
      })

      if (existing) {
        return reply.status(400).send({ error: 'Already registered' })
      }

      const participant = await fastify.prisma.tournamentParticipant.create({
        data: {
          tournamentId: request.params.id,
          userId: request.user!.id,
        },
        include: {
          user: { select: { id: true, username: true, displayName: true, avatar: true } },
        },
      })

      return reply.status(201).send(participant)
    }
  )

  // Get bracket data
  fastify.get<{ Params: { id: string } }>('/:id/bracket', async (request, reply) => {
    const tournament = await fastify.prisma.tournament.findUnique({
      where: { id: request.params.id },
      include: {
        matches: {
          include: {
            team1: { select: { id: true, name: true, tag: true, logo: true } },
            team2: { select: { id: true, name: true, tag: true, logo: true } },
            player1: { select: { id: true, username: true, displayName: true } },
            player2: { select: { id: true, username: true, displayName: true } },
          },
          orderBy: [{ round: 'asc' }, { bracketPos: 'asc' }],
        },
        participants: {
          include: {
            team: { select: { id: true, name: true, tag: true, logo: true } },
            user: { select: { id: true, username: true, displayName: true } },
          },
          orderBy: { seed: 'asc' },
        },
      },
    })

    if (!tournament) {
      return reply.status(404).send({ error: 'Tournament not found' })
    }

    // Structure matches by round for bracket visualization
    const rounds: { [key: number]: typeof tournament.matches } = {}
    tournament.matches.forEach((match) => {
      const round = match.round || 1
      if (!rounds[round]) rounds[round] = []
      rounds[round].push(match)
    })

    return {
      format: tournament.format,
      participants: tournament.participants,
      rounds,
      matches: tournament.matches,
    }
  })

  // Generate bracket (admin only)
  fastify.post<{ Params: { id: string } }>(
    '/:id/generate-bracket',
    { preHandler: [fastify.requireAdmin] },
    async (request, reply) => {
      const tournament = await fastify.prisma.tournament.findUnique({
        where: { id: request.params.id },
        include: { participants: true, matches: true },
      })

      if (!tournament) {
        return reply.status(404).send({ error: 'Tournament not found' })
      }

      if (tournament.matches.length > 0) {
        return reply.status(400).send({ error: 'Bracket already generated' })
      }

      const participants = tournament.participants
      if (participants.length < 2) {
        return reply.status(400).send({ error: 'Need at least 2 participants' })
      }

      // Simple single elimination bracket generation
      const shuffled = [...participants].sort(() => Math.random() - 0.5)
      const numRounds = Math.ceil(Math.log2(shuffled.length))
      const totalSlots = Math.pow(2, numRounds)

      // Seed participants
      await Promise.all(
        shuffled.map((p, i) =>
          fastify.prisma.tournamentParticipant.update({
            where: { id: p.id },
            data: { seed: i + 1 },
          })
        )
      )

      // Create first round matches
      const firstRoundMatches = []
      for (let i = 0; i < totalSlots / 2; i++) {
        const p1 = shuffled[i * 2]
        const p2 = shuffled[i * 2 + 1]

        firstRoundMatches.push({
          tournamentId: tournament.id,
          round: 1,
          bracketPos: i,
          team1Id: p1?.teamId || null,
          team2Id: p2?.teamId || null,
          player1Id: p1?.userId || null,
          player2Id: p2?.userId || null,
          status: p1 && p2 ? 'SCHEDULED' as const : 'COMPLETED' as const,
          winnerId: !p2 ? (p1?.teamId || p1?.userId) : (!p1 ? (p2?.teamId || p2?.userId) : null),
        })
      }

      await fastify.prisma.match.createMany({
        data: firstRoundMatches,
      })

      // Create placeholder matches for subsequent rounds
      for (let round = 2; round <= numRounds; round++) {
        const matchesInRound = Math.pow(2, numRounds - round)
        const placeholders = []

        for (let i = 0; i < matchesInRound; i++) {
          placeholders.push({
            tournamentId: tournament.id,
            round,
            bracketPos: i,
            status: 'SCHEDULED' as const,
          })
        }

        await fastify.prisma.match.createMany({ data: placeholders })
      }

      // Update tournament status
      await fastify.prisma.tournament.update({
        where: { id: tournament.id },
        data: { status: 'IN_PROGRESS' },
      })

      return { success: true, rounds: numRounds }
    }
  )
}

export default tournamentsRoutes
