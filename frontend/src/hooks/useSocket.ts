'use client'

import { useEffect, useRef, useCallback } from 'react'
import {
  getSocket,
  connectSocket,
  joinMatch,
  leaveMatch,
  sendChatMessage,
  onMatchUpdate,
} from '@/lib/socket'

export function useSocket() {
  useEffect(() => {
    connectSocket()
    return () => {
      // Don't disconnect on unmount - let it persist
    }
  }, [])

  return { socket: getSocket() }
}

export function useMatchSocket(matchId: string | null) {
  const handlersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map())

  useEffect(() => {
    if (!matchId) return

    connectSocket()
    joinMatch(matchId)

    return () => {
      leaveMatch(matchId)
    }
  }, [matchId])

  const subscribe = useCallback((event: string, handler: (data: any) => void) => {
    if (!handlersRef.current.has(event)) {
      handlersRef.current.set(event, new Set())
    }
    handlersRef.current.get(event)!.add(handler)

    const cleanup = onMatchUpdate(event, handler)

    return () => {
      handlersRef.current.get(event)?.delete(handler)
      cleanup()
    }
  }, [])

  const sendChat = useCallback(
    (content: string) => {
      if (matchId) {
        sendChatMessage(matchId, content)
      }
    },
    [matchId]
  )

  return { subscribe, sendChat }
}
