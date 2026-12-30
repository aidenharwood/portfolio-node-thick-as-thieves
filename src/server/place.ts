import type { IncomingHttpHeaders } from 'node:http'
import { isIPv4, isIPv6 } from 'node:net'

const PRIVATE = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/

/**
 * Something the devices on one internet connection share. At home that's usually everyone on the Wi-Fi.
 * An IPv4 address covers the whole house. With IPv6 every device has its own, but the first half is shared.
 */
export function placeOf(headers: IncomingHttpHeaders, remote = ''): string | null {
  // Cloudflare sets the first and the cluster's own proxy the second. Without either, nothing is in between.
  const given = headers['cf-connecting-ip'] ?? headers['x-forwarded-for']
  const ip = String(given ?? remote).split(',')[0]!.trim().replace(/^::ffff:(?=\d+\.)/i, '')
  if (isIPv4(ip)) return PRIVATE.test(ip) ? 'here' : ip
  if (!isIPv6(ip)) return null
  const [head = '', tail] = ip.toLowerCase().split('%')[0]!.split('::')
  const front = head ? head.split(':') : []
  const back = tail ? tail.split(':') : []
  const all = tail === undefined ? front : [...front, ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back]
  if (ip === '::1' || /^f([cd]|e[89ab])/.test(ip)) return 'here'
  return all.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':')
}
