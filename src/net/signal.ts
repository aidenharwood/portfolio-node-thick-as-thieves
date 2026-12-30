import type { FromServer, Signal, ToServer } from '../shared/protocol.ts'

/** Lets a browser find out its own public address, so others can reach it. No game data goes there. */
export const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }

/** The connection to the introduction server. The address is relative because the portal serves the game in a folder. */
export class Switchboard {
  onMessage: (m: FromServer) => void = () => {}
  onClose: () => void = () => {}
  private socket: WebSocket | null = null

  get open() { return this.socket?.readyState === WebSocket.OPEN }

  async connect(): Promise<void> {
    if (this.open) return
    const url = new URL('ws', document.baseURI)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(url)
    await new Promise<void>((resolve, reject) => {
      socket.onopen = () => resolve()
      socket.onerror = () => reject(new Error('The server isn’t answering. Try again in a minute.'))
    })
    this.socket = socket
    socket.onmessage = ({ data }) => this.onMessage(JSON.parse(data as string) as FromServer)
    socket.onclose = () => { if (this.socket === socket) { this.socket = null; this.onClose() } }
  }

  send(message: ToServer) { if (this.open) this.socket!.send(JSON.stringify(message)) }
  signal(to: number, data: Signal) { this.send({ t: 'to', to, data }) }
  close() { const { socket } = this; this.socket = null; socket?.close() }
}
