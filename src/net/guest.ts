import type { Art, ToGuest, ToHost } from '../game/types.ts'
import { Link } from './link.ts'
import { Switchboard } from './signal.ts'

const SILENCE = 10_000
type View = Extract<ToGuest, { t: 'view' }>

/** A player's end. Keeps trying to get back in, because phones drop everything whenever they're locked. */
export class GuestLine {
  onView: (view: View) => void = () => {}
  onArt: (id: string, art: Art) => void = () => {}
  /** Whether we're in touch with the host right now */
  onState: (connected: boolean) => void = () => {}
  /** It's over, and why */
  onEnd: (text: string) => void = () => {}
  private board = new Switchboard()
  private link: Link<ToGuest, ToHost> | null = null
  private been = false
  private tries = 0
  private done = false
  private retry = 0
  private readonly beat: number
  private readonly code: string
  private readonly key: string
  private readonly name: string

  constructor(code: string, key: string, name: string) {
    this.code = code
    this.key = key
    this.name = name
    this.beat = window.setInterval(() => this.check(), 3000)
    document.addEventListener('visibilitychange', this.awake)
  }

  start() { void this.dial() }

  private readonly awake = () => { if (document.visibilityState === 'visible') this.check() }

  private check() {
    if (!this.link) return
    if (performance.now() - this.link.heardAt > SILENCE) this.link.close()
    else this.link.send({ t: 'ping' })
  }

  private async dial() {
    if (this.done) return
    this.board.onClose = () => {}
    this.board.close()
    const board = (this.board = new Switchboard())
    try {
      await board.connect()
    } catch (error) {
      if (this.been) this.again()
      else this.end((error as Error).message)
      return
    }
    if (this.done || board !== this.board) { board.close(); return }
    const link: Link<ToGuest, ToHost> = new Link((data) => board.signal(0, data))
    link.onOpen = () => this.hello(link)
    link.onMessage = (m) => this.hear(m)
    link.onClose = () => { if (this.link === link) { this.link = null; this.again() } }
    board.onMessage = (m) => {
      if (m.t === 'joined') { this.link = link; link.heardAt = performance.now(); void link.call() }
      else if (m.t === 'from') link.receive(m.data)
      else if (m.t === 'error') {
        link.close()
        // The host may only be refreshing, so somebody already playing gives them a while
        if (this.been && this.tries < 12) this.again()
        else this.end(m.text)
      }
    }
    // A direct line doesn't need the server any more
    board.onClose = () => { if (this.link !== link) this.again(); else if (link.relayed) link.close() }
    board.send({ t: 'join', code: this.code })
  }

  private again() {
    if (this.done || this.retry) return
    if (++this.tries > 12) { this.end('Lost touch with the host. Join again if they’re still going.'); return }
    this.onState(false)
    this.retry = window.setTimeout(() => { this.retry = 0; void this.dial() }, Math.min(500 * this.tries, 4000))
  }

  private hear(m: ToGuest) {
    if (m.t === 'view') {
      if (!this.been || this.tries) { this.been = true; this.tries = 0; this.onState(true) }
      this.onView(m)
    } else if (m.t === 'art') this.onArt(m.id, m.art)
    else if (m.t === 'no') this.end(m.text)
    else if (m.t === 'who' && this.link) this.hello(this.link)
  }

  private hello(link: Link<ToGuest, ToHost>) { link.send({ t: 'hello', key: this.key, name: this.name }) }

  send(message: ToHost) { this.link?.send(message) }

  private end(text: string) {
    if (this.done) return
    this.stop()
    this.onEnd(text)
  }

  leave() { this.send({ t: 'bye' }); setTimeout(() => this.stop(), 150) }

  private stop() {
    this.done = true
    clearInterval(this.beat)
    clearTimeout(this.retry)
    document.removeEventListener('visibilitychange', this.awake)
    this.link?.close()
    this.board.close()
  }
}
