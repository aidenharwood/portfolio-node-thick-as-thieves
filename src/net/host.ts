import { Engine, newState, type State } from '../game/engine.ts'
import { MAX_PLAYERS, type Options, type ToGuest, type ToHost } from '../game/types.ts'
import { Link } from './link.ts'
import { Switchboard } from './signal.ts'

const SAVE = 'thick-as-thieves.host.2'
const SILENCE = 12_000

interface Guest { link: Link<ToHost, ToGuest>; player: number | null; sent: Set<string> }
interface Saved { state: State; secret: string; telly: boolean; at: number }

/** The game this tab was hosting, if it was refreshed or closed by accident */
export function savedGame(): Saved | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVE) ?? 'null') as Saved | null
    return saved && Date.now() - saved.at < 30 * 60_000 ? saved : null
  } catch { return null }
}
export const forgetGame = () => { try { sessionStorage.removeItem(SAVE) } catch { /* private window */ } }

/** Runs the game in this browser, and connects everybody else's to it */
export class Host {
  readonly telly: boolean
  engine!: Engine
  /** Called after anything changes */
  onChange: () => void = () => {}
  onTrouble: (text: string | null) => void = () => {}
  private readonly board = new Switchboard()
  private readonly guests = new Map<number, Guest>()
  private secret = ''
  /** What the server last heard about listing this lobby */
  private listed = ''
  private timers: number[] = []
  private stopped = false

  constructor(telly: boolean) { this.telly = telly }

  async open(saved: Saved | null = null) {
    await this.board.connect()
    await new Promise<void>((resolve, reject) => {
      this.board.onMessage = (m) => {
        if (m.t === 'error') { reject(new Error(m.text)); return }
        if (m.t !== 'hosting') return
        this.secret = m.secret
        const state = saved?.state ?? newState(m.code)
        state.code = m.code
        // Everyone has to find their way back after a refresh
        for (const p of state.players) p.online = false
        this.engine = new Engine(state)
        resolve()
      }
      this.board.onClose = () => reject(new Error('The server hung up. Try again.'))
      this.board.send(saved ? { t: 'host', code: saved.state.code, secret: saved.secret } : { t: 'host' })
    })
    this.board.onMessage = (m) => {
      if (m.t === 'from') this.guest(m.from).link.receive(m.data)
      else if (m.t === 'gone') { const g = this.guests.get(m.from); if (g?.link.relayed) g.link.close() }
      else if (m.t === 'hosting') {
        this.secret = m.secret
        this.listed = ''
        this.list()
        if (this.engine.s.code !== m.code) { this.engine.s.code = m.code; this.changed() }
      }
    }
    // Games carry on without the server. It's only needed to let people in, so get it back quietly.
    this.board.onClose = () => {
      this.onTrouble('Reconnecting. Nobody new can join for a moment.')
      for (const g of [...this.guests.values()]) if (g.link.relayed) g.link.close()
      void this.reopen()
    }
    this.timers.push(
      window.setInterval(() => { if (this.engine.tick(Date.now())) this.changed() }, 200),
      window.setInterval(() => this.check(), 3000),
    )
    this.changed()
  }

  private async reopen() {
    for (let wait = 1000; !this.stopped; wait = Math.min(wait * 2, 15_000)) {
      await new Promise((resolve) => setTimeout(resolve, wait))
      if (this.stopped) return
      try {
        await this.board.connect()
        this.board.send({ t: 'host', code: this.engine.s.code, secret: this.secret })
        this.onTrouble(null)
        return
      } catch { /* try again */ }
    }
  }

  private guest(id: number): Guest {
    const known = this.guests.get(id)
    if (known) return known
    const guest: Guest = { link: new Link((data) => this.board.signal(id, data)), player: null, sent: new Set() }
    guest.link.onMessage = (m) => this.hear(guest, m)
    guest.link.onClose = () => {
      this.guests.delete(id)
      if (guest.player !== null) { this.engine.away(guest.player, false); this.changed() }
    }
    this.guests.set(id, guest)
    return guest
  }

  private hear(guest: Guest, m: ToHost) {
    if (m.t === 'ping') { if (guest.player === null) guest.link.send({ t: 'who' }); return }
    if (m.t === 'hello') {
      if (typeof m.key !== 'string' || m.key.length < 8 || m.key.length > 64) return
      const id = this.engine.join(m.key, m.name)
      if (typeof id === 'string') { guest.link.send({ t: 'no', text: id }); return }
      // The same person on a new connection: drop the old one without marking them away
      for (const other of [...this.guests.values()]) if (other !== guest && other.player === id) { other.player = null; other.link.close() }
      guest.player = id
      guest.sent.clear()
      this.changed()
      return
    }
    if (guest.player === null) return
    if (m.t === 'bye') {
      const { player } = guest
      guest.player = null
      this.engine.away(player, true)
      guest.link.close()
      this.changed()
      return
    }
    this.act(guest.player, m)
  }

  /** Something a player did, on their own screen or on this one */
  act(player: number, m: ToHost) {
    const { engine } = this
    const now = Date.now()
    if (m.t === 'do') { if (!engine.answer(player, m.key, m.value)) return }
    else if (m.t === 'swap') { if (!engine.swap(player, m.key)) return }
    else if (engine.lead !== player) return
    else if (m.t === 'set') engine.set(m.what, m.on === true)
    else if (m.t === 'start' || m.t === 'again') engine.start(now)
    else if (m.t === 'hurry') engine.hurry(now)
    else return
    engine.tick(now)
    this.changed()
  }

  /** Puts somebody at this very screen into the game */
  seat(key: string, name: string): number {
    const id = this.engine.join(key, name)
    if (typeof id === 'string') throw new Error(id)
    this.changed()
    return id
  }

  // The big screen's own buttons
  start() { this.engine.start(Date.now()); this.changed() }
  hurry() { this.engine.hurry(Date.now()); this.changed() }
  set(what: keyof Options, on: boolean) { this.engine.set(what, on); this.changed() }
  remove(player: number) {
    if (this.engine.s.step.k !== 'lobby') return
    for (const g of [...this.guests.values()]) if (g.player === player) { g.player = null; g.link.send({ t: 'no', text: 'The host took you off the list. Join again if that was a mistake.' }); setTimeout(() => g.link.close(), 300) }
    this.engine.away(player, true)
    this.changed()
  }

  /** Keeps the server's list for people nearby up to date. A lobby's on it until the game starts or it's full. */
  private list() {
    const { step, settings, players } = this.engine.s
    const open = settings.near && step.k === 'lobby' && players.length < MAX_PLAYERS
    const entry = { t: 'near', name: open ? (players[0]?.name ?? '') : '', players: open ? players.length : -1 } as const
    const key = JSON.stringify(entry)
    if (key === this.listed || !this.board.open) return
    this.listed = key
    this.board.send(entry)
  }

  private changed() {
    this.list()
    const show = this.engine.show(Date.now())
    const gallery = this.engine.gallery()
    for (const guest of this.guests.values()) {
      if (guest.player === null) continue
      for (const { id, art } of gallery) if (!guest.sent.has(id)) { guest.sent.add(id); guest.link.send({ t: 'art', id, art }) }
      guest.link.send({ t: 'view', you: guest.player, telly: this.telly, show, hand: this.engine.hand(guest.player) })
    }
    try { sessionStorage.setItem(SAVE, JSON.stringify({ state: this.engine.s, secret: this.secret, telly: this.telly, at: Date.now() } satisfies Saved)) } catch { /* private window, or full */ }
    this.onChange()
  }

  private check() {
    for (const guest of [...this.guests.values()]) {
      if (performance.now() - guest.link.heardAt > SILENCE) guest.link.close()
      else guest.link.send({ t: 'ping' })
    }
  }

  close() {
    this.stopped = true
    this.timers.forEach(clearInterval)
    for (const guest of [...this.guests.values()]) { guest.player = null; guest.link.send({ t: 'no', text: 'The host packed up. Thanks for playing.' }) }
    setTimeout(() => { for (const guest of [...this.guests.values()]) guest.link.close(); this.board.close() }, 300)
    forgetGame()
  }
}
