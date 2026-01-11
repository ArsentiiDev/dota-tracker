import { io, Socket } from 'socket.io-client'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    socket = io(WS_URL, {
      path: '/socket.io',
      withCredentials: true,
      autoConnect: false,
    })
  }
  return socket
}

export function connectSocket(): void {
  const s = getSocket()
  if (!s.connected) {
    s.connect()
  }
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect()
  }
}

export function joinMatch(matchId: string): void {
  const s = getSocket()
  s.emit('join:match', matchId)
}

export function leaveMatch(matchId: string): void {
  const s = getSocket()
  s.emit('leave:match', matchId)
}

export function sendChatMessage(matchId: string, content: string): void {
  const s = getSocket()
  s.emit('match:chat', { matchId, content })
}

export type MatchUpdateHandler = (data: any) => void

export function onMatchUpdate(event: string, handler: MatchUpdateHandler): () => void {
  const s = getSocket()
  s.on(event, handler)
  return () => s.off(event, handler)
}
