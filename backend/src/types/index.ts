import { Role } from '@prisma/client'

export interface JWTPayload {
  id: string
  email: string
  username: string
  role: Role
}

export interface GoogleProfile {
  id: string
  displayName: string
  emails: { value: string; verified: boolean }[]
  photos: { value: string }[]
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JWTPayload
    user: JWTPayload
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: JWTPayload
  }
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}
