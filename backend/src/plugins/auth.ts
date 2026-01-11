import { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'
import fp from 'fastify-plugin'
import fastifyJwt from '@fastify/jwt'
import fastifyOAuth2 from '@fastify/oauth2'
import fastifyCookie from '@fastify/cookie'
import { JWTPayload, GoogleProfile } from '../types/index.js'

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    optionalAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireAdmin: (request: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(fastifyCookie, {
    secret: process.env.COOKIE_SECRET || 'default-cookie-secret-change-me',
    hook: 'onRequest',
  })

  await fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'default-secret-change-me',
    cookie: {
      cookieName: 'token',
      signed: false,
    },
  })

  const backendUrl = process.env.BACKEND_URL || 'http://localhost:4000'

  await fastify.register(fastifyOAuth2, {
    name: 'googleOAuth2',
    scope: ['profile', 'email'],
    credentials: {
      client: {
        id: process.env.GOOGLE_CLIENT_ID || '',
        secret: process.env.GOOGLE_CLIENT_SECRET || '',
      },
      auth: fastifyOAuth2.GOOGLE_CONFIGURATION,
    },
    startRedirectPath: '/api/auth/google',
    callbackUri: `${backendUrl}/api/auth/google/callback`,
  })

  fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
    try {
      const token = request.cookies.token || request.headers.authorization?.replace('Bearer ', '')
      if (!token) {
        return reply.status(401).send({ error: 'Authentication required' })
      }
      const decoded = fastify.jwt.verify<JWTPayload>(token)
      request.user = decoded
    } catch (err) {
      return reply.status(401).send({ error: 'Invalid token' })
    }
  })

  fastify.decorate('optionalAuth', async function (request: FastifyRequest, _reply: FastifyReply) {
    try {
      const token = request.cookies.token || request.headers.authorization?.replace('Bearer ', '')
      if (token) {
        const decoded = fastify.jwt.verify<JWTPayload>(token)
        request.user = decoded
      }
    } catch {
      // Token invalid or expired, continue without auth
    }
  })

  fastify.decorate('requireAdmin', async function (request: FastifyRequest, reply: FastifyReply) {
    await fastify.authenticate(request, reply)
    if (request.user?.role !== 'ADMIN' && request.user?.role !== 'MODERATOR') {
      return reply.status(403).send({ error: 'Admin access required' })
    }
  })
}

export default fp(authPlugin, {
  name: 'auth',
  dependencies: ['prisma'],
})
