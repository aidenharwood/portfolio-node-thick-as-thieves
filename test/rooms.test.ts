import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseMessage } from '../src/server/messages.ts'
import { Rooms, type Line } from '../src/server/rooms.ts'
import { cleanCode, isCode, makeCode } from '../src/shared/lobbyCode.ts'
import type { FromServer } from '../src/shared/protocol.ts'

class FakeLine implements Line {
  readonly got: FromServer[] = []
  send(m: FromServer) { this.got.push(m) }
  last<T extends FromServer['t']>(t: T) { return this.got.findLast((m) => m.t === t) as Extract<FromServer, { t: T }> }
}
function open(rooms = new Rooms(10)) {
  const host = new FakeLine()
  rooms.host(host)
  return { rooms, host, ...host.last('hosting') }
}

test('a guest and a host are put in touch, and nobody else hears', () => {
  const { rooms, host, code } = open()
  const a = new FakeLine(), b = new FakeLine()
  assert.ok(rooms.join(a, code) && rooms.join(b, code))
  rooms.pass(a, 0, { relay: 'hello' })
  const { from, data } = host.last('from')
  assert.deepEqual(data, { relay: 'hello' })
  rooms.pass(host, from, { relay: 'hi' })
  assert.deepEqual(a.last('from').data, { relay: 'hi' })
  assert.equal(b.last('from'), undefined)
  rooms.leave(a)
  assert.equal(host.last('gone').from, from)
})

test('a guest can’t write to another guest', () => {
  const { rooms, host, code } = open()
  const a = new FakeLine(), b = new FakeLine()
  rooms.join(a, code); rooms.join(b, code)
  rooms.pass(b, 0, { relay: 'x' })
  rooms.pass(a, host.last('from').from, { relay: 'psst' })
  assert.equal(b.last('from'), undefined)
  assert.deepEqual(host.last('from').data, { relay: 'psst' })
})

test('a wrong code says so', () => {
  const guest = new FakeLine()
  assert.equal(new Rooms(1).join(guest, 'ZZZZ'), false)
  assert.match(guest.last('error').text, /ZZZZ/)
})

test('only the host’s secret takes a code back', () => {
  const { rooms, host, code, secret } = open()
  rooms.leave(host)
  const thief = new FakeLine(), back = new FakeLine()
  rooms.host(thief, code, 'x'.repeat(32))
  assert.notEqual(thief.last('hosting').code, code)
  rooms.host(back, code, secret)
  assert.equal(back.last('hosting').code, code)
})

test('a host gets its code back after the server restarts', () => {
  const { code, secret } = open()
  const back = new FakeLine()
  new Rooms(5).host(back, code, secret)
  assert.deepEqual(back.last('hosting'), { t: 'hosting', code, secret })
})

test('empty lobbies are cleared out, and there’s a limit', () => {
  const { rooms, host } = open(new Rooms(1))
  const second = new FakeLine()
  rooms.host(second)
  assert.ok(second.last('error'))
  rooms.leave(host, 0)
  rooms.sweep(60_000)
  assert.equal(rooms.size, 1, 'long enough for a refresh')
  rooms.sweep(60 * 60_000)
  assert.equal(rooms.size, 0)
})

test('messages are checked', () => {
  for (const bad of ['', 'null', '[]', '{"t":"nope"}', '{"t":"join"}', '{"t":"to","data":{}}', '{"t":"to","data":{"sdp":{"type":"rollback","sdp":""}}}']) assert.equal(parseMessage(bad), null, bad)
  assert.deepEqual(parseMessage('{"t":"to","to":3,"data":{"ice":{"candidate":"c","sdpMid":"0","sdpMLineIndex":0,"extra":1}}}'), { t: 'to', to: 3, data: { ice: { candidate: 'c', sdpMid: '0', sdpMLineIndex: 0 } } })
  assert.deepEqual(parseMessage('{"t":"host","code":"BXKT","secret":"short"}'), { t: 'host' })
})

test('codes survive being pasted', () => {
  assert.ok(isCode(makeCode()))
  assert.equal(cleanCode('https://games.example/thick-as-thieves/#code=bxkt'), 'BXKT')
  assert.equal(cleanCode(' bx-kt '), 'BXKT')
})
