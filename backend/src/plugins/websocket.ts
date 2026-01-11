import { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import { Server } from 'socket.io'
import { JWTPayload } from '../types/index.js'

declare module 'fastify' {
  interface FastifyInstance {
    io: Server
  }
}

const websocketPlugin: FastifyPluginAsync = async (fastify) => {
  const io = new Server(fastify.server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
    path: '/socket.io',
  })

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.cookie?.split('token=')[1]?.split(';')[0]
      if (token) {
        const decoded = fastify.jwt.verify<JWTPayload>(token)
        socket.data.user = decoded
      }
      next()
    } catch {
      next() // Allow connection but without auth
    }
  })

  io.on('connection', (socket) => {
    const user = socket.data.user

    socket.on('join:match', (matchId: string) => {
      socket.join(`match:${matchId}`)
      if (user) {
        socket.to(`match:${matchId}`).emit('user:joined', {
          userId: user.id,
          username: user.username,
        })
      }
    })

    socket.on('leave:match', (matchId: string) => {
      socket.leave(`match:${matchId}`)
      if (user) {
        socket.to(`match:${matchId}`).emit('user:left', {
          userId: user.id,
          username: user.username,
        })
      }
    })

    socket.on('match:chat', async (data: { matchId: string; content: string }) => {
      if (!user) {
        socket.emit('error', { message: 'Authentication required' })
        return
      }

      try {
        const message = await fastify.prisma.chatMessage.create({
          data: {
            matchId: data.matchId,
            userId: user.id,
            content: data.content,
          },
          include: {
            user: {
              select: { id: true, username: true, displayName: true, avatar: true },
            },
          },
        })

        io.to(`match:${data.matchId}`).emit('match:chat-message', message)
      } catch (error) {
        socket.emit('error', { message: 'Failed to send message' })
      }
    })

    socket.on('disconnect', () => {
      // Cleanup if needed
    })
  })

  fastify.decorate('io', io)

  fastify.addHook('onClose', async () => {
    io.close()
  })
}

export default fp(websocketPlugin, {
  name: 'websocket',
  dependencies: ['prisma', 'auth'],
})
