import { FastifyPluginAsync } from 'fastify'

interface GoogleTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

interface GoogleUserInfo {
  id: string
  email: string
  verified_email: boolean
  name: string
  given_name: string
  picture: string
}

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // Google OAuth callback
  fastify.get('/google/callback', async (request, reply) => {
    try {
      const { token } = await (fastify as any).googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(request)

      // Fetch user info from Google
      const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${token.access_token}`,
        },
      })

      if (!userInfoResponse.ok) {
        throw new Error('Failed to fetch user info from Google')
      }

      const googleUser: GoogleUserInfo = await userInfoResponse.json()

      // Find or create user
      let user = await fastify.prisma.user.findUnique({
        where: { googleId: googleUser.id },
      })

      if (!user) {
        // Check if email exists
        const existingUser = await fastify.prisma.user.findUnique({
          where: { email: googleUser.email },
        })

        if (existingUser) {
          // Link Google account to existing user
          user = await fastify.prisma.user.update({
            where: { id: existingUser.id },
            data: {
              googleId: googleUser.id,
              avatar: existingUser.avatar || googleUser.picture,
            },
          })
        } else {
          // Create new user
          const username = googleUser.email.split('@')[0] + '_' + Math.random().toString(36).slice(2, 6)
          user = await fastify.prisma.user.create({
            data: {
              email: googleUser.email,
              username,
              displayName: googleUser.name,
              avatar: googleUser.picture,
              googleId: googleUser.id,
            },
          })
        }
      }

      if (user.banned) {
        return reply.redirect(`${process.env.FRONTEND_URL}/auth/error?message=account_banned`)
      }

      // Generate JWT
      const jwtToken = fastify.jwt.sign({
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      })

      // Set cookie and redirect
      reply.setCookie('token', jwtToken, {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
      })

      return reply.redirect(`${process.env.FRONTEND_URL}/auth/callback?success=true`)
    } catch (error) {
      fastify.log.error(error)
      return reply.redirect(`${process.env.FRONTEND_URL}/auth/error?message=auth_failed`)
    }
  })

  // Get current user
  fastify.get('/me', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const user = await fastify.prisma.user.findUnique({
      where: { id: request.user!.id },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatar: true,
        role: true,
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
    })

    if (!user) {
      return { error: 'User not found' }
    }

    return { user }
  })

  // Logout
  fastify.post('/logout', async (_request, reply) => {
    reply.clearCookie('token', { path: '/' })
    return { success: true }
  })

  // Refresh token
  fastify.post('/refresh', {
    preHandler: [fastify.authenticate],
  }, async (request) => {
    const newToken = fastify.jwt.sign({
      id: request.user!.id,
      email: request.user!.email,
      username: request.user!.username,
      role: request.user!.role,
    })

    return { token: newToken }
  })
}

export default authRoutes
