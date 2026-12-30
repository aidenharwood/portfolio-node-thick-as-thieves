import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Engine, POINTS, checkArt, newState, plain, tidy, type State } from '../src/game/engine.ts'
import { ALIBIS, CLEAN, DEEDS, HEARTS, LIKELY, MOLES, QUESTIONS, SIZES, WHICH } from '../src/game/prompts.ts'
import { ADULT, ANSWER_LENGTH, MAX_PLAYERS, MIDDLE, type Art, type Hand, type Round } from '../src/game/types.ts'

const FACE: Art = [{ c: 0, w: 1, p: [100, 100, 900, 900] }]
/** Repeatable randomness */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }

function gather(count: number, seed = 1) {
  const engine = new Engine(newState('BXKT'), seeded(seed))
  const ids = Array.from({ length: count }, (_, i) => engine.join(`key-number-${i}`, `P${i}`) as number)
  return { engine, ids, clock: { now: 1000 } }
}
/** Starts a game with exactly these rounds in the middle */
function begin({ engine }: Pick<ReturnType<typeof gather>, 'engine'>, ...middle: Round[]) {
  engine.start(0)
  engine.s.plan = ['mugshots', ...(middle.length ? middle : ['statements', 'lineup'] as const), 'story']
}
type Table = ReturnType<typeof gather>
type Answer = (id: number, hand: Extract<Hand, { key: string }>) => string | number | Art
const usual: Answer = (id, hand) => (hand.k === 'draw' ? FACE : hand.k === 'write' ? `answer ${id} ${hand.key}` : hand.options[0]!.value)

/** Everyone answers whatever they're asked */
function answerAll({ engine, ids }: Table, how: Answer = usual) {
  for (const id of ids) for (let hand = engine.hand(id); 'key' in hand; hand = engine.hand(id)) {
    assert.ok(engine.answer(id, hand.key, how(id, hand)), `${hand.k} was refused`)
  }
}
/** Plays until the step is `k`, or to the end */
function playTo(table: Table, k: State['step']['k'], how: Answer = usual) {
  const { engine, clock } = table
  for (let i = 0; i < 500; i++) {
    if (engine.s.step.k === k) return
    answerAll(table, how)
    if (engine.s.endsAt !== null && !engine.tick(clock.now)) { clock.now = engine.s.endsAt; engine.tick(clock.now) }
  }
  assert.fail(`never got to ${k}, stuck in ${engine.s.step.k}`)
}

for (const count of [3, 4, 5, 8]) test(`${count} players get from the lobby to the end`, () => {
  const table = gather(count, count)
  begin(table)
  playTo(table, 'end')
  const { scene, players } = table.engine.show(0)
  assert.ok(scene.k === 'end' && scene.closest && scene.ranking.length === count)
  assert.ok(players.every((p) => p.face), 'everyone was drawn')
  assert.equal(table.engine.gallery().length, count)
  assert.ok(Object.values(table.engine.s.bonds).every(Number.isFinite))
})

test('a game also ends if nobody ever answers anything', () => {
  const { engine } = gather(4)
  begin({ engine }, ...MIDDLE, ...ADULT)
  for (let i = 0; i < 100 && engine.s.step.k !== 'end'; i++) engine.tick(engine.s.endsAt!)
  assert.equal(engine.s.step.k, 'end')
  assert.ok(engine.s.players.every((p) => p.score === 0))
})

test('it takes three to start', () => {
  const { engine } = gather(2)
  engine.start(0)
  assert.equal(engine.s.step.k, 'lobby')
})

test('nobody draws themselves, and everyone is drawn once', () => {
  const table = gather(6)
  begin(table)
  playTo(table, 'draw')
  const { sitters } = table.engine.s
  assert.equal(new Set(Object.values(sitters)).size, 6)
  for (const [artist, sitter] of Object.entries(sitters)) assert.notEqual(Number(artist), sitter)
})

test('spotting the truth and fooling people both score', () => {
  const table = gather(4)
  const { engine, clock } = table
  begin(table)
  playTo(table, 'statement')
  const { s } = engine
  for (const p of s.players) p.score = 0
  const suspect = s.suspects[0]!
  const [liar] = s.options.find((o) => !o.truth && o.by.length)!.by
  const truth = s.options.findIndex((o) => o.truth), lie = s.options.findIndex((o) => o.by.includes(liar!) && !o.truth)
  const other = table.ids.find((id) => id !== suspect && id !== liar)!
  assert.ok(!engine.answer(suspect, `${s.game}.${s.serial}`, truth), 'the suspect can’t vote')
  assert.ok(!engine.answer(liar!, `${s.game}.${s.serial}`, lie), 'nobody votes for their own lie')
  assert.ok(engine.answer(liar!, `${s.game}.${s.serial}`, truth))
  assert.ok(engine.answer(other, `${s.game}.${s.serial}`, lie))
  engine.tick(s.endsAt!)
  assert.equal(engine.player(liar!)!.score, POINTS.spotted + POINTS.fooled)
  assert.equal(engine.player(suspect)!.score, POINTS.known)
  assert.equal(engine.player(other)!.score, 0)
  assert.ok(clock.now > 0)
})

test('writing the real answer by accident scores, and isn’t shown twice', () => {
  const table = gather(3)
  begin(table)
  playTo(table, 'statement', (id, hand) => (hand.k === 'write' ? (hand.swap ? 'The Moon!' : 'moon') : usual(id, hand)))
  const { s } = table.engine
  assert.equal(s.knew.length, 2)
  assert.equal(s.options.length, 2, 'the truth and the planted one')
  assert.equal(table.engine.hand(s.knew[0]!).k, 'wait')
})

test('screens aren’t told who wrote what, or who drew what, before the reveal', () => {
  const table = gather(4)
  begin(table)
  playTo(table, 'best')
  const best = table.engine.show(0).scene
  assert.ok(best.k === 'best' && best.posters.every((p) => p.artist === 0 && !p.voters.length))
  playTo(table, 'statement')
  const { scene } = table.engine.show(0)
  assert.ok(scene.k === 'statement' && scene.options.every((o) => typeof o === 'string'))
})

test('partners are the people who know each other least', () => {
  const table = gather(4)
  begin(table)
  playTo(table, 'lined')
  const [a, b, c, d] = table.ids as [number, number, number, number]
  table.engine.s.bonds = { [`${a}-${b}`]: 9, [`${c}-${d}`]: 9, [`${a}-${c}`]: 5, [`${b}-${d}`]: 5 }
  table.engine.s.step = { k: 'lined', at: 4 }
  playTo(table, 'story')
  const met = table.engine.s.groups.map((g) => [...g].sort().join())
  assert.deepEqual(met.sort(), [[a, d].join(), [b, c].join()].sort())
})

test('partners who agree on everything get the bonus', () => {
  const table = gather(4)
  begin(table)
  playTo(table, 'story')
  const { engine } = table
  for (const p of engine.s.players) p.score = 0
  answerAll(table, (id) => engine.s.groups.find((g) => g.includes(id))![0]!)
  engine.tick(0)
  assert.equal(engine.player(engine.s.groups[0]![0]!)!.score, 6 * POINTS.match + POINTS.perfect)
})

test('somebody who drops out isn’t waited for, and comes back as themselves', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table)
  playTo(table, 'truths')
  engine.away(ids[3]!, false)
  answerAll({ ...table, ids: ids.slice(0, 3) })
  assert.ok(engine.tick(0), 'moves on without them')
  assert.equal(engine.join('key-number-3', 'Someone else'), ids[3])
  assert.equal(engine.player(ids[3]!)!.name, 'P3')
})

test('latecomers wait for the next game', () => {
  const table = gather(3)
  const { engine } = table
  begin(table)
  const late = engine.join('key-number-late', 'Late') as number
  assert.equal(engine.hand(late).k, 'wait')
  playTo(table, 'end')
  engine.start(0)
  assert.ok(engine.player(late)!.playing)
})

test('the lobby is limited, and names are told apart', () => {
  const { engine } = gather(MAX_PLAYERS - 1)
  engine.join('another-key', 'p0')
  assert.equal(new Set(engine.s.players.map((p) => p.name.toLowerCase())).size, MAX_PLAYERS)
  assert.equal(new Set(engine.s.players.map((p) => p.colour)).size, MAX_PLAYERS)
  assert.equal(typeof engine.join('one-too-many', 'X'), 'string')
})

test('late, repeated and invented answers are ignored', () => {
  const table = gather(3)
  const { engine, ids } = table
  begin(table)
  playTo(table, 'draw')
  const hand = engine.hand(ids[0]!)
  assert.ok('key' in hand)
  assert.ok(!engine.answer(ids[0]!, 'old', FACE))
  assert.ok(!engine.answer(ids[0]!, hand.key, 'not a drawing'))
  assert.ok(engine.answer(ids[0]!, hand.key, FACE))
  assert.ok(!engine.answer(ids[0]!, hand.key, FACE))
})

test('a question can be swapped once', () => {
  const table = gather(3)
  begin(table)
  playTo(table, 'truths')
  const ask = () => table.engine.hand(table.ids[0]!) as Extract<Hand, { k: 'write' }>
  const first = ask()
  assert.ok(table.engine.swap(table.ids[0]!, first.key))
  assert.notEqual(ask().title, first.title)
  assert.ok(!table.engine.swap(table.ids[0]!, ask().key))
})

test('a saved game carries on from where it was', () => {
  const table = gather(3)
  begin(table)
  playTo(table, 'bluffs')
  const engine = new Engine(JSON.parse(JSON.stringify(table.engine.s)) as State)
  playTo({ ...table, engine }, 'end')
})

test('drawings are checked', () => {
  assert.ok(checkArt(FACE))
  for (const bad of [null, [], {}, [{ c: 99, w: 0, p: [1, 1] }], [{ c: 0, w: 0, p: [1] }], [{ c: 0, w: 0, p: [1, 1001] }], [{ c: 0, w: 0, p: ['<b>', 1] }], [{ c: 0, w: 0, p: Array(9000).fill(1) }], [{ c: '__proto__', w: 0, p: [1, 1] }]]) {
    assert.equal(checkArt(bad), null, JSON.stringify(bad)?.slice(0, 60))
  }
})

test('text is tidied and compared sensibly', () => {
  assert.equal(tidy('  a \n\u200b b ', 10), 'a b')
  assert.equal(tidy('👍👍👍', 2), '👍👍')
  assert.equal(plain('The Café!'), plain('cafe'))
  assert.notEqual(plain('theatre'), plain('atre'))
})

test('prompts are sound', () => {
  for (const q of QUESTIONS) {
    assert.ok(q.them.includes('@') && !q.you.includes('@'), q.you)
    assert.ok([...q.planted].length <= ANSWER_LENGTH, q.planted)
  }
  for (const h of HEARTS) assert.ok(h.includes('@'), h)
  for (const [real, mole] of MOLES) assert.notEqual(real, mole)
  for (const kind of Object.keys(SIZES) as (keyof typeof SIZES)[]) assert.ok(SIZES[kind] >= CLEAN[kind], kind)
  for (const list of [QUESTIONS.map((q) => q.you), LIKELY, WHICH, ALIBIS, DEEDS, HEARTS, MOLES.map((m) => m[0])]) assert.equal(new Set(list).size, list.length)
})

for (const count of [3, 5, 8]) test(`${count} players get through every round there is`, () => {
  const table = gather(count, count)
  table.engine.set('adult', true)
  begin(table, ...MIDDLE, ...ADULT)
  for (const k of ['judge', 'judged', 'hunt', 'caught', 'own', 'owned'] as const) {
    const again = gather(count, count)
    begin(again, ...MIDDLE, ...ADULT)
    playTo(again, k)
    assert.equal(again.engine.show(0).scene.k, k)
  }
  playTo(table, 'end')
  assert.deepEqual(Object.keys(table.engine.s.plays).sort(), ['mugshots', 'story', ...MIDDLE, ...ADULT].sort())
})

test('adult prompts and rounds only come up when they’re on', () => {
  for (const adult of [false, true]) {
    const table = gather(5)
    const { engine } = table
    engine.set('adult', adult)
    let ruder = 0
    for (let game = 0; game < 12; game++) {
      engine.start(0)
      assert.equal(ADULT.every((r) => engine.s.plan.includes(r)), adult)
      assert.equal(ADULT.some((r) => engine.s.plan.includes(r)), adult)
      if (game % 2) engine.s.plan = ['mugshots', ...MIDDLE, 'story']
      for (let i = 0; i < 500 && engine.s.step.k !== 'end'; i++) {
        answerAll(table)
        const { s } = engine
        for (const kind of Object.keys(SIZES) as (keyof typeof SIZES)[]) ruder += s.used[kind].filter((n) => n >= CLEAN[kind]).length
        if (!engine.tick(0)) engine.tick(s.endsAt!)
      }
      assert.equal(engine.s.step.k, 'end')
    }
    assert.equal(ruder > 0, adult)
  }
})

test('playing again brings the rounds you haven’t had', () => {
  const table = gather(3)
  const seen = new Set<Round>()
  for (let game = 0; game < 2; game++) { table.engine.start(0); playTo(table, 'end'); for (const r of table.engine.s.plan) seen.add(r) }
  assert.ok(MIDDLE.every((r) => seen.has(r)))
})

test('settings only change between games', () => {
  const { engine } = gather(3)
  engine.start(0)
  engine.set('adult', true)
  assert.equal(engine.s.settings.adult, false)
})

test('nobody can tell who the mole is until the hunt’s over', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'mole')
  playTo(table, 'cover')
  const mole = engine.s.subjects[0]!
  const titles = ids.map((id) => (engine.hand(id) as Extract<Hand, { k: 'write' }>).title)
  assert.equal(new Set(titles).size, 2)
  assert.deepEqual(engine.show(0).scene, { k: 'cover' }, 'the screen gives nothing away')
  playTo(table, 'hunt')
  assert.ok(!JSON.stringify(engine.show(0).scene).includes('mole'))
  for (const p of engine.s.players) p.score = 0
  const [right, wrong] = ids.filter((id) => id !== mole)
  const key = `${engine.s.game}.${engine.s.serial}`
  assert.ok(!engine.answer(right!, key, right), 'nobody votes for themselves')
  assert.ok(engine.answer(right!, key, mole) && engine.answer(wrong!, key, right))
  engine.tick(engine.s.endsAt!)
  assert.equal(engine.player(right!)!.score, POINTS.rumbled)
  assert.equal(engine.player(mole)!.score, POINTS.slippery)
  assert.equal(engine.player(wrong!)!.score, 0)
})

test('owning up is never pinned on anybody', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'ownup')
  playTo(table, 'own')
  for (const p of engine.s.players) p.score = 0
  // Two yes, one no, one keeps quiet. Guesses are two, three, nobody and four.
  ids.forEach((id, i) => {
    assert.ok(engine.answer(id, (engine.hand(id) as { key: string }).key, [0, 0, 1, 2][i]))
    assert.ok(engine.answer(id, (engine.hand(id) as { key: string }).key, [2, 3, 0, 4][i]))
  })
  assert.ok(!/own"?s|count/.test(JSON.stringify(engine.show(0))), 'not even the total, before the end')
  engine.tick(0)
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'owned' && scene.count === 2 && scene.of === 3)
  assert.deepEqual(Object.keys(scene).sort(), ['count', 'guesses', 'k', 'of', 'question', 'round'])
  assert.deepEqual(ids.map((id) => engine.player(id)!.score), [POINTS.exact, POINTS.close, 0, 0])
})

test('lonely hearts leaves its subject out of the writing, and doubles their vote', () => {
  const table = gather(3)
  const { engine, ids } = table
  begin(table, 'hearts')
  playTo(table, 'gag')
  const subject = engine.s.subjects[0]!
  assert.equal(engine.hand(subject).k, 'wait')
  playTo(table, 'judge')
  for (const p of engine.s.players) p.score = 0
  const writers = ids.filter((id) => id !== subject)
  assert.ok(writers.every((id) => engine.hand(id).k === 'wait'), 'one option isn’t a choice')
  assert.ok(!JSON.stringify(engine.show(0).scene).includes('"by"'), 'and nobody’s told who wrote what')
  assert.ok(engine.answer(subject, `${engine.s.game}.${engine.s.serial}`, 0))
  engine.tick(0)
  assert.equal(engine.player(engine.s.jokes[0]!.by[0]!)!.score, POINTS.laugh * 2)
})

test('jokes can be longer than answers', () => {
  const table = gather(3)
  begin(table, 'alibis')
  playTo(table, 'gag')
  const { engine, ids } = table
  assert.ok(engine.answer(ids[0]!, (engine.hand(ids[0]!) as { key: string }).key, 'x'.repeat(200)))
  assert.equal(engine.s.written[ids[0]!]!.length, 80)
})
