import Fastify from 'fastify'
import cors from '@fastify/cors'
import prismaPlugin from './plugins/prisma.js'
import authPlugin from './plugins/auth.js'
import websocketPlugin from './plugins/websocket.js'
import authRoutes from './routes/auth.js'
import usersRoutes from './routes/users.js'
import teamsRoutes from './routes/teams.js'
import tournamentsRoutes from './routes/tournaments.js'
import matchesRoutes from './routes/matches.js'
import adminRoutes from './routes/admin.js'

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    transport:
      process.env.NODE_ENV !== 'production'
        ? {
            target: 'pino-pretty',
            options: { colorize: true },
          }
        : undefined,
  },
})

async function start() {
  try {
    // CORS
    await fastify.register(cors, {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    })

    // Plugins
    await fastify.register(prismaPlugin)
    await fastify.register(authPlugin)
    await fastify.register(websocketPlugin)

    // Routes
    await fastify.register(authRoutes, { prefix: '/api/auth' })
    await fastify.register(usersRoutes, { prefix: '/api/users' })
    await fastify.register(teamsRoutes, { prefix: '/api/teams' })
    await fastify.register(tournamentsRoutes, { prefix: '/api/tournaments' })
    await fastify.register(matchesRoutes, { prefix: '/api/matches' })
    await fastify.register(adminRoutes, { prefix: '/api/admin' })

    // Health check
    fastify.get('/health', async () => {
      return { status: 'ok', timestamp: new Date().toISOString() }
    })

    const port = parseInt(process.env.PORT || '4000', 10)
    const host = process.env.HOST || '0.0.0.0'

    await fastify.listen({ port, host })
    console.log(`Server running at http://${host}:${port}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()
