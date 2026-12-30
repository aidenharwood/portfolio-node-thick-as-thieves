import { randomBytes, randomInt } from 'node:crypto'
import { isCode, makeCode } from '../shared/lobbyCode.ts'
import type { FromServer, Nearby, Signal } from '../shared/protocol.ts'

/** Just enough of a WebSocket to talk to */
export interface Line { send(message: FromServer): void; place?: string | null }
interface Room { code: string; secret: string; host: Line | null; guests: Map<number, Line>; emptySince: number; near: { name: string; players: number } | null }

const MAX_GUESTS = 16
const MAX_NEARBY = 6
/** How long a code outlives its host's connection */
const GRACE = 10 * 60_000

/** Matches lobby codes to browsers, and passes notes between them until they can talk directly */
export class Rooms {
  private readonly rooms = new Map<string, Room>()
  private readonly seats = new Map<Line, { room: Room; id: number }>()
  private nextGuest = 1
  private readonly max: number

  constructor(max: number) { this.max = max }

  get size() { return this.rooms.size }

  /** The secret lets a host take its own code back after a refresh, or after this server restarts */
  host(line: Line, code?: string, secret?: string) {
    this.leave(line)
    let room = code ? this.rooms.get(code) : undefined
    if (room && room.secret !== secret) room = undefined
    if (!room) {
      if (this.rooms.size >= this.max) { line.send({ t: 'error', text: 'Every interview room is taken. Try again in a few minutes.' }); return }
      const reclaim = code && secret && isCode(code) && !this.rooms.has(code)
      let fresh = reclaim ? code : makeCode(random)
      while (this.rooms.has(fresh)) fresh = makeCode(random)
      room = { code: fresh, secret: reclaim ? secret : randomBytes(16).toString('hex'), host: null, guests: new Map(), emptySince: 0, near: null }
      this.rooms.set(fresh, room)
    }
    if (room.host) this.seats.delete(room.host)
    room.host = line
    this.seats.set(line, { room, id: 0 })
    line.send({ t: 'hosting', code: room.code, secret: room.secret })
  }

  /** False if there's no such lobby */
  join(line: Line, code: string): boolean {
    const room = this.rooms.get(code)
    if (!room?.host) {
      line.send({ t: 'error', text: `Nobody’s hosting with the code ${isCode(code) ? code : 'you typed'}. Check it against the big screen.` })
      return false
    }
    this.leave(line)
    if (room.guests.size >= MAX_GUESTS) { line.send({ t: 'error', text: 'That lobby is full.' }); return true }
    const id = this.nextGuest++
    room.guests.set(id, line)
    this.seats.set(line, { room, id })
    line.send({ t: 'joined' })
    return true
  }

  /** A host asking for its lobby to be listed, or not */
  near(line: Line, name: string, players: number) {
    const seat = this.seats.get(line)
    if (seat?.id === 0) seat.room.near = players < 0 ? null : { name, players }
  }

  nearby(place: string | null): Nearby[] {
    if (!place) return []
    const found: Nearby[] = []
    for (const { code, host, near } of this.rooms.values()) if (near && host?.place === place) found.push({ code, ...near })
    return found.slice(-MAX_NEARBY).reverse()
  }

  pass(line: Line, to: number, data: Signal) {
    const seat = this.seats.get(line)
    if (!seat) return
    const target = seat.id === 0 ? seat.room.guests.get(to) : seat.room.host
    target?.send({ t: 'from', from: seat.id, data })
  }

  leave(line: Line, now = Date.now()) {
    const seat = this.seats.get(line)
    if (!seat) return
    this.seats.delete(line)
    if (seat.id === 0) { seat.room.host = null; seat.room.emptySince = now }
    else {
      seat.room.guests.delete(seat.id)
      seat.room.host?.send({ t: 'gone', from: seat.id })
    }
  }

  sweep(now = Date.now()) {
    for (const [code, room] of this.rooms) {
      if (room.host || now - room.emptySince < GRACE) continue
      for (const line of room.guests.values()) this.seats.delete(line)
      this.rooms.delete(code)
    }
  }
}

const random = () => randomInt(2 ** 32) / 2 ** 32
