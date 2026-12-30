import type { Signal, ToServer } from '../shared/protocol.ts'

const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max

/** Checks a message from a browser, and copies out only what belongs in it */
export function parseMessage(raw: string): ToServer | null {
  let m: Record<string, unknown>
  try { m = JSON.parse(raw) } catch { return null }
  if (!m || typeof m !== 'object') return null
  switch (m.t) {
    case 'host':
      return text(m.code, 8) && text(m.secret, 64) && m.secret.length >= 16 ? { t: 'host', code: m.code, secret: m.secret } : { t: 'host' }
    case 'join':
      return text(m.code, 8) ? { t: 'join', code: m.code } : null
    case 'near':
      return text(m.name, 48) && Number.isInteger(m.players) && (m.players as number) >= -1 && (m.players as number) <= 99
        ? { t: 'near', name: m.name.replace(/\p{C}/gu, ''), players: m.players as number } : null
    case 'to': {
      const data = parseSignal(m.data)
      return data ? { t: 'to', to: Number.isInteger(m.to) ? (m.to as number) : 0, data } : null
    }
    default: return null
  }
}

function parseSignal(value: unknown): Signal | null {
  if (!value || typeof value !== 'object') return null
  const { sdp, ice, relay } = value as { sdp?: Record<string, unknown>; ice?: Record<string, unknown>; relay?: unknown }
  if (text(relay, 80_000)) return { relay }
  if (sdp && typeof sdp === 'object' && (sdp.type === 'offer' || sdp.type === 'answer') && text(sdp.sdp, 20_000)) return { sdp: { type: sdp.type, sdp: sdp.sdp } }
  if (ice && typeof ice === 'object' && text(ice.candidate, 2000)) {
    return { ice: { candidate: ice.candidate, sdpMid: text(ice.sdpMid, 64) ? ice.sdpMid : null, sdpMLineIndex: Number.isInteger(ice.sdpMLineIndex) ? (ice.sdpMLineIndex as number) : null } }
  }
  return null
}
