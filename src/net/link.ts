import type { Signal } from '../shared/protocol.ts'
import { ICE } from './signal.ts'

/**
 * One browser's connection to another. It goes direct over WebRTC, and falls back to passing messages
 * through the introduction server on the few networks that won't allow that.
 */
export class Link<In, Out> {
  onOpen: () => void = () => {}
  onMessage: (m: In) => void = () => {}
  onClose: () => void = () => {}
  /** When the other side was last heard from */
  heardAt = performance.now()
  relayed = false
  private pc: RTCPeerConnection | null
  private channel: RTCDataChannel | null = null
  private early: RTCIceCandidateInit[] = []
  private steps: Promise<void> = Promise.resolve()
  private closed = false
  private readonly signal: (data: Signal) => void

  constructor(signal: (data: Signal) => void) {
    this.signal = signal
    // Some browsers have WebRTC switched off, and they can still play through the server
    this.pc = typeof RTCPeerConnection === 'undefined' ? null : new RTCPeerConnection(ICE)
    if (!this.pc) return
    this.pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.signal({ ice: { candidate: candidate.candidate, sdpMid: candidate.sdpMid, sdpMLineIndex: candidate.sdpMLineIndex } })
    }
    this.pc.ondatachannel = ({ channel }) => this.use(channel)
  }

  /** The guest's side: makes the offer, and gives up on a direct line after a few seconds */
  async call(patience = 7000) {
    const { pc } = this
    if (!pc) { this.relay(); return }
    this.use(pc.createDataChannel('game'))
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.channel?.readyState === 'connecting') this.relay() }
    setTimeout(() => { if (!this.closed && !this.relayed && this.channel?.readyState !== 'open') this.relay() }, patience)
    try {
      await pc.setLocalDescription()
      this.signal({ sdp: { type: 'offer', sdp: pc.localDescription!.sdp } })
    } catch (error) {
      console.error('Couldn’t offer a direct connection', error)
      this.relay()
    }
  }

  /** Something from the other side, by way of the server */
  receive(data: Signal) {
    if (this.closed) return
    if ('relay' in data) {
      // The guest decides to relay. Hearing from them this way is how the host finds out.
      if (!this.relayed) this.relay()
      this.hear(data.relay)
      return
    }
    // One at a time, in the order they came
    this.steps = this.steps.then(() => this.negotiate(data)).catch((error) => console.warn('Negotiation step failed', error))
  }

  private async negotiate(data: Exclude<Signal, { relay: string }>) {
    const { pc } = this
    if (!pc) return
    if ('ice' in data) {
      if (pc.remoteDescription) await pc.addIceCandidate(data.ice)
      else this.early.push(data.ice)
      return
    }
    await pc.setRemoteDescription(data.sdp)
    for (const ice of this.early.splice(0)) await pc.addIceCandidate(ice)
    if (data.sdp.type === 'offer') {
      await pc.setLocalDescription()
      this.signal({ sdp: { type: 'answer', sdp: pc.localDescription!.sdp } })
    }
  }

  private use(channel: RTCDataChannel) {
    this.channel = channel
    channel.onopen = () => { if (!this.relayed && !this.closed) { this.heardAt = performance.now(); this.onOpen() } }
    channel.onmessage = ({ data }) => { if (!this.relayed) this.hear(data as string) }
    channel.onclose = () => { if (!this.relayed) this.close() }
  }

  private relay() {
    if (this.relayed || this.closed) return
    this.relayed = true
    this.pc?.close()
    this.pc = null
    this.channel = null
    this.heardAt = performance.now()
    this.onOpen()
  }

  private hear(raw: string) {
    this.heardAt = performance.now()
    let message: In
    try { message = JSON.parse(raw) as In } catch { return }
    if (message && typeof message === 'object') this.onMessage(message)
  }

  send(message: Out) {
    if (this.closed) return
    const raw = JSON.stringify(message)
    if (this.relayed) this.signal({ relay: raw })
    else if (this.channel?.readyState === 'open') this.channel.send(raw)
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.pc?.close()
    this.onClose()
  }
}
