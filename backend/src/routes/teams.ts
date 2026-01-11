import { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const createTeamSchema = z.object({
  name: z.string().min(3).max(50),
  tag: z.string().min(2).max(6).toUpperCase(),
  logo: z.string().url().optional(),
})

const updateTeamSchema = createTeamSchema.partial()

const teamsRoutes: FastifyPluginAsync = async (fastify) => {
  // List teams
  fastify.get<{ Querystring: { page?: string; limit?: string; search?: string } }>(
    '/',
    async (request) => {
      const page = parseInt(request.query.page || '1', 10)
      const limit = Math.min(parseInt(request.query.limit || '20', 10), 50)
      const skip = (page - 1) * limit

      const where = request.query.search
        ? {
            OR: [
              { name: { contains: request.query.search, mode: 'insensitive' as const } },
              { tag: { contains: request.query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}

      const [teams, total] = await Promise.all([
        fastify.prisma.team.findMany({
          where,
          include: {
            owner: { select: { id: true, username: true, displayName: true, avatar: true } },
            _count: { select: { members: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        fastify.prisma.team.count({ where }),
      ])

      return {
        data: teams,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      }
    }
  )

  // Get team by ID
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const team = await fastify.prisma.team.findUnique({
      where: { id: request.params.id },
      include: {
        owner: { select: { id: true, username: true, displayName: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatar: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
        tournamentParticipations: {
          include: {
            tournament: {
              select: { id: true, name: true, game: true, status: true, startDate: true },
            },
          },
          orderBy: { tournament: { startDate: 'desc' } },
          take: 10,
        },
        _count: {
          select: { matchesAsT1: true, matchesAsT2: true },
        },
      },
    })

    if (!team) {
      return reply.status(404).send({ error: 'Team not found' })
    }

    return team
  })

  // Create team
  fastify.post<{ Body: z.infer<typeof createTeamSchema> }>(
    '/',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const data = createTeamSchema.parse(request.body)

      // Check if name or tag already exists
      const existing = await fastify.prisma.team.findFirst({
        where: { OR: [{ name: data.name }, { tag: data.tag }] },
      })

      if (existing) {
        return reply.status(400).send({
          error: existing.name === data.name ? 'Team name already taken' : 'Team tag already taken',
        })
      }

      const team = await fastify.prisma.team.create({
        data: {
          ...data,
          ownerId: request.user!.id,
          members: {
            create: {
              userId: request.user!.id,
              role: 'OWNER',
            },
          },
        },
        include: {
          owner: { select: { id: true, username: true, displayName: true, avatar: true } },
          members: {
            include: {
              user: { select: { id: true, username: true, displayName: true, avatar: true } },
            },
          },
        },
      })

      return reply.status(201).send(team)
    }
  )

  // Update team
  fastify.patch<{ Params: { id: string }; Body: z.infer<typeof updateTeamSchema> }>(
    '/:id',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const team = await fastify.prisma.team.findUnique({
        where: { id: request.params.id },
      })

      if (!team) {
        return reply.status(404).send({ error: 'Team not found' })
      }

      if (team.ownerId !== request.user!.id && request.user!.role !== 'ADMIN') {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      const data = updateTeamSchema.parse(request.body)

      // Check uniqueness
      if (data.name || data.tag) {
        const existing = await fastify.prisma.team.findFirst({
          where: {
            OR: [
              data.name ? { name: data.name } : {},
              data.tag ? { tag: data.tag } : {},
            ],
            NOT: { id: request.params.id },
          },
        })

        if (existing) {
          return reply.status(400).send({ error: 'Name or tag already taken' })
        }
      }

      const updated = await fastify.prisma.team.update({
        where: { id: request.params.id },
        data,
      })

      return updated
    }
  )

  // Add member
  fastify.post<{ Params: { id: string }; Body: { userId: string; role?: string } }>(
    '/:id/members',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const team = await fastify.prisma.team.findUnique({
        where: { id: request.params.id },
        include: { members: true },
      })

      if (!team) {
        return reply.status(404).send({ error: 'Team not found' })
      }

      // Check if requester is owner or captain
      const requesterMember = team.members.find((m) => m.userId === request.user!.id)
      if (!requesterMember || (requesterMember.role !== 'OWNER' && requesterMember.role !== 'CAPTAIN')) {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      // Check if user is already a member
      const existing = team.members.find((m) => m.userId === request.body.userId)
      if (existing) {
        return reply.status(400).send({ error: 'User is already a member' })
      }

      const member = await fastify.prisma.teamMember.create({
        data: {
          teamId: request.params.id,
          userId: request.body.userId,
          role: request.body.role === 'CAPTAIN' ? 'CAPTAIN' : 'MEMBER',
        },
        include: {
          user: { select: { id: true, username: true, displayName: true, avatar: true } },
        },
      })

      return reply.status(201).send(member)
    }
  )

  // Remove member
  fastify.delete<{ Params: { id: string; userId: string } }>(
    '/:id/members/:userId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const team = await fastify.prisma.team.findUnique({
        where: { id: request.params.id },
        include: { members: true },
      })

      if (!team) {
        return reply.status(404).send({ error: 'Team not found' })
      }

      // Owner cannot be removed
      if (request.params.userId === team.ownerId) {
        return reply.status(400).send({ error: 'Cannot remove team owner' })
      }

      // Check if requester is owner/captain or removing self
      const requesterMember = team.members.find((m) => m.userId === request.user!.id)
      const isSelf = request.params.userId === request.user!.id
      const isAuthorized =
        requesterMember?.role === 'OWNER' || requesterMember?.role === 'CAPTAIN' || isSelf

      if (!isAuthorized) {
        return reply.status(403).send({ error: 'Not authorized' })
      }

      await fastify.prisma.teamMember.deleteMany({
        where: {
          teamId: request.params.id,
          userId: request.params.userId,
        },
      })

      return { success: true }
    }
  )
}

export default teamsRoutes
