import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Engine, POINTS, checkArt, newState, plain, tidy, type State } from '../src/game/engine.ts'
import { ALIBIS, CLEAN, DEEDS, DISGUISES, FORGERIES, HEARTS, LIKELY, LOOT, MOLES, QUESTIONS, RUMOURS, SAFES, SCENES, SIZES, SUSPECTS, WHICH } from '../src/game/prompts.ts'
import { ADULT, ANSWER_LENGTH, COLOURS, CRISP, LENGTHS, MAX_PLAYERS, MIDDLE, PAINTS, SKETCH, TALK, type Art, type Hand, type Length, type Round } from '../src/game/types.ts'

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
    // Dials have a right answer, and everything else takes any
    const dial = engine.s.step.k === 'vault' ? engine.s.dials[id]! : null
    assert.ok(engine.answer(id, hand.key, dial ? dial.codes[dial.set]! : how(id, hand)), `${hand.k} was refused`)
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
  assert.equal(table.engine.gallery(null).length, count)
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
  for (const r of RUMOURS) assert.ok(r.includes('@'), r)
  for (const list of [SUSPECTS, RUMOURS, DISGUISES]) assert.ok(list.length >= MAX_PLAYERS, 'one each')
  for (const [real, mole] of [...MOLES, ...FORGERIES]) assert.notEqual(real, mole)
  for (const kind of Object.keys(SIZES) as (keyof typeof SIZES)[]) assert.ok(SIZES[kind] >= CLEAN[kind], kind)
  for (const list of [QUESTIONS.map((q) => q.you), LIKELY, WHICH, ALIBIS, DEEDS, HEARTS, MOLES.map((m) => m[0]), SUSPECTS, RUMOURS, FORGERIES.map((m) => m[0]), DISGUISES, LOOT, SCENES.map((s) => s.category), ...SCENES.map((s) => s.things), ...SAFES.flat()]) assert.equal(new Set(list).size, list.length)
})

for (const count of [3, 4, 5, 6, 7, 8]) test(`${count} players get through every round there is`, () => {
  const table = gather(count, count)
  table.engine.set('adult', true)
  begin(table, ...MIDDLE, ...ADULT)
  for (const k of ['judge', 'judged', 'hunt', 'caught', 'own', 'owned', 'mask', 'part', 'fits', 'fitted', 'sketch', 'caption', 'case', 'cased', 'line', 'blame', 'blamed', 'doodle', 'vault', 'vaulted', 'loot', 'looted'] as const) {
    const again = gather(count, count)
    begin(again, ...MIDDLE, ...ADULT)
    playTo(again, k)
    assert.equal(again.engine.show(0).scene.k, k === 'fitted' ? 'fits' : k === 'cased' ? 'case' : k === 'sketch' || k === 'caption' ? 'whisper' : k.startsWith('blame') ? 'line' : k === 'vaulted' ? 'vault' : k === 'looted' ? 'loot' : k)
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
  for (let game = 0; game < 4; game++) { table.engine.start(0); playTo(table, 'end'); for (const r of table.engine.s.plan) seen.add(r) }
  assert.ok(MIDDLE.every((r) => seen.has(r)))
})

test('settings only change between games', () => {
  const { engine } = gather(3)
  engine.start(0)
  engine.set('adult', true)
  engine.set('length', 'long')
  assert.equal(engine.s.settings.adult, false)
  assert.equal(engine.s.settings.length, 'medium')
})

test('nobody can tell who the mole is until the hunt’s over', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'mole')
  playTo(table, 'cover')
  const mole = engine.s.subjects[0]!
  const titles = ids.map((id) => (engine.hand(id) as Extract<Hand, { k: 'write' }>).title)
  assert.equal(new Set(titles).size, 2)
  assert.deepEqual(engine.show(0).scene, { k: 'cover', round: 'mole' }, 'the screen gives nothing away')
  playTo(table, 'hunt')
  assert.ok(!('mole' in engine.show(0).scene))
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

/** Plays to a vote, wipes the scores, and has everybody vote for the nth thing they can */
function voteAt(table: Table, k: State['step']['k'], votes: number[]) {
  const { engine, ids } = table
  playTo(table, k)
  for (const p of engine.s.players) p.score = 0
  ids.forEach((id, i) => { assert.ok(engine.answer(id, (engine.hand(id) as { key: string }).key, votes[i]), `vote ${i}`) })
  engine.tick(0)
}

test('a line-up split down the middle still names one person', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'lineup')
  voteAt(table, 'lineup', [ids[0]!, ids[0]!, ids[1]!, ids[1]!])
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'lineup' && scene.top.length === 1)
  assert.equal(scene.votes.filter((v) => v.by === CRISP).length, 1)
  assert.equal(ids.filter((id) => engine.player(id)!.score >= POINTS.agreed).length, 2, 'only half of them score')
  assert.ok(Object.keys(engine.s.bonds).every((key) => /^\d+-\d+$/.test(key)), 'the inspector is nobody’s friend')
})

test('a clear winner, or no two people agreeing, doesn’t need the inspector', () => {
  for (const picks of [[0, 0, 0, 1], [0, 1, 2, 3]]) {
    const table = gather(4)
    begin(table, 'lineup')
    voteAt(table, 'lineup', picks.map((i) => table.ids[i]!))
    const { scene } = table.engine.show(0)
    assert.ok(scene.k === 'lineup' && !scene.votes.some((v) => v.by === CRISP))
  }
})

test('best-of votes end with one winner', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table)
  // In two pairs who vote for each other, so it's one vote each
  voteAt(table, 'best', [ids[1]!, ids[0]!, ids[3]!, ids[2]!])
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'best')
  assert.deepEqual(scene.posters.map((p) => p.voters.length).sort(), [1, 1, 1, 2])
})

test('the bonus in a group of three takes matching somebody every time yourself', () => {
  const table = gather(3)
  const { engine } = table
  begin(table)
  playTo(table, 'story')
  for (const p of engine.s.players) p.score = 0
  const [a, b, c] = engine.s.groups[0] as [number, number, number]
  answerAll(table, (id) => (id === c ? b : a))
  engine.tick(0)
  assert.deepEqual([a, b, c].map((id) => engine.player(id)!.score), [6 * POINTS.match + POINTS.perfect, 6 * POINTS.match + POINTS.perfect, 0])
})

test('every game has drawing and talking in it, turn about', () => {
  const { engine } = gather(4)
  for (const adult of [false, true]) {
    engine.set('adult', adult)
    engine.start(0)
    const { plan } = engine.s
    assert.equal(plan.length, 6)
    assert.equal(plan.filter((r) => (SKETCH as readonly Round[]).includes(r)).length, adult ? 1 : 2)
    assert.equal(plan.filter((r) => (TALK as readonly Round[]).includes(r)).length, adult ? 1 : 2)
    assert.ok(!(SKETCH as readonly Round[]).includes(plan[1]!))
    engine.s.step = { k: 'end' }
  }
})

for (const count of [3, 4, 7, 8]) test(`photofits and rumours go round ${count} players fairly`, () => {
  const table = gather(count, count)
  const { engine, ids } = table
  begin(table, 'photofit', 'rumour')
  playTo(table, 'fits')
  const fits = engine.show(0).scene
  assert.ok(fits.k === 'fits' && fits.fits.length === count && fits.fits.every((f) => f.parts.every(Boolean) && !f.artists.length))
  answerAll(table)
  engine.tick(0)
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'fits' && scene.fits.every((f) => new Set(f.artists).size === 3))
  playTo(table, 'case')
  assert.equal(engine.s.chains.length, count)
  for (const chain of engine.s.chains) assert.equal(new Set(chain.map((l) => l!.who)).size, Math.min(4, count))
  assert.ok(!/"who":\d/.test(JSON.stringify(engine.show(0).scene)), 'nobody’s told who did what yet')
  assert.ok(ids.every((id) => engine.hand(id).k === 'pick'), 'everybody has a choice')
})

test('people are only sent the drawings they need', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'photofit', 'rumour')
  const secrets = (id: number | null) => engine.gallery(id).filter((d) => /[pr]\d/.test(d.id)).length
  playTo(table, 'part')
  answerAll(table)
  engine.tick(0)
  assert.equal(engine.s.step.k, 'part')
  assert.ok(ids.every((id) => secrets(id) === 1))
  assert.equal(secrets(null), 0)
  playTo(table, 'caption')
  for (const id of ids) {
    const hand = engine.hand(id)
    assert.ok(hand.k === 'write' && engine.gallery(id).some((d) => d.id === hand.art))
    assert.equal(secrets(id), 1)
  }
  assert.equal(secrets(null), 0)
  playTo(table, 'case')
  assert.equal(secrets(null), 2)
})

test('a rumour survives somebody dropping out', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'rumour')
  playTo(table, 'sketch')
  engine.away(ids[0]!, false)
  const rest = { ...table, ids: ids.slice(1) }
  answerAll(rest)
  engine.tick(0)
  assert.equal(engine.s.step.k, 'caption')
  assert.equal(ids.slice(1).filter((id) => engine.hand(id).k === 'wait').length, 1, 'one of them has nothing to describe')
  playTo(rest, 'end')
})

test('a disguise goes on top of the mugshot, and stays on', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'disguise')
  playTo(table, 'mask')
  playTo(table, 'best')
  assert.ok(ids.every((id) => engine.player(id)!.face!.startsWith('d')))
  assert.ok(ids.every((id) => engine.s.arts[`d${id}`]!.length === 2))
  playTo(table, 'end')
  assert.ok(engine.gallery(null).every((d) => /\.d\d/.test(d.id)))
})

test('the forger is a secret until the vote’s in', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'forger')
  playTo(table, 'cover')
  assert.equal(new Set(ids.map((id) => (engine.hand(id) as { title: string }).title)).size, 2)
  playTo(table, 'hunt')
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'hunt' && scene.answers.every((a) => a.art && a.text === null))
  assert.ok(!/mole|other/.test(JSON.stringify(scene)))
})

test('games are as long as the lead asks, with something to draw whatever they pick', () => {
  const { engine } = gather(4)
  const count = (from: readonly Round[]) => engine.s.plan.filter((r) => from.includes(r)).length
  for (const length of Object.keys(LENGTHS) as Length[]) for (const adult of [false, true]) {
    engine.set('length', length)
    engine.set('adult', adult)
    engine.start(0)
    assert.equal(engine.s.plan.length, LENGTHS[length] + 2)
    assert.equal(new Set(engine.s.plan).size, engine.s.plan.length)
    assert.equal(count(ADULT), adult ? Math.min(2, LENGTHS[length] / 2) : 0)
    assert.ok(count(SKETCH) >= 1)
    engine.s.step = { k: 'end' }
  }
  for (const nonsense of ['endless', 'toString', true, 3, null]) engine.set('length', nonsense)
  assert.equal(engine.s.settings.length, 'long')
})

for (const count of [3, 4, 8]) test(`${count} players share one drawing, and one is in the dark`, () => {
  const table = gather(count, count)
  const { engine, ids } = table
  begin(table, 'oneline')
  playTo(table, 'line')
  const { s } = engine
  const mole = s.subjects[0]!, thing = s.names[0]!
  const says = (id: number) => JSON.stringify(engine.hand(id))
  assert.ok(ids.every((id) => says(id).includes(thing) === (id !== mole)), 'everyone else knows what it is')
  assert.notEqual(s.ring[0], mole)
  for (let turn = 0; turn < count * 2; turn++) {
    assert.ok(s.step.k === 'line')
    const drawing = ids.filter((id) => engine.hand(id).k === 'draw')
    assert.deepEqual(drawing, [s.ring[turn % count]])
    const scene = JSON.stringify(engine.show(0).scene)
    assert.ok(!scene.includes(thing) && !/mole/.test(scene))
    const hand = engine.hand(drawing[0]!) as Extract<Hand, { k: 'draw' }>
    assert.equal(hand.under!.length, turn)
    assert.ok(hand.under!.every((name) => engine.gallery(null).some((d) => d.id === name)))
    assert.ok(!engine.answer(drawing[0]!, hand.key, [...FACE, ...FACE]), 'one line only')
    assert.ok(engine.answer(drawing[0]!, hand.key, FACE))
    assert.equal(PAINTS[s.arts[`o${turn}`]![0]!.c], COLOURS[engine.player(drawing[0]!)!.colour])
    assert.ok(engine.tick(0))
  }
  assert.equal(s.step.k, 'blame')
  for (const p of s.players) p.score = 0
  const guess = engine.hand(mole) as Extract<Hand, { k: 'pick' }>
  assert.ok(engine.answer(mole, guess.key, guess.options.find((o) => o.label === thing)!.value))
  const [spotter, ...rest] = ids.filter((id) => id !== mole)
  assert.ok(engine.answer(spotter!, guess.key, mole))
  for (const id of rest) assert.ok(engine.answer(id, guess.key, spotter!))
  engine.tick(0)
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'line' && scene.shown?.guess === thing && scene.shown.votes.length === count - 1)
  assert.equal(engine.player(spotter!)!.score, POINTS.rumbled)
  assert.equal(engine.player(mole)!.score, POINTS.guessed + POINTS.slippery * rest.length)
})

test('somebody who leaves misses their line, and the drawing carries on', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'oneline')
  playTo(table, 'line')
  engine.away(engine.s.ring[1]!, false)
  const rest = { ...table, ids: ids.filter((id) => id !== engine.s.ring[1]) }
  playTo(rest, 'blame')
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'line' && scene.lines.length === 6)
  playTo(rest, 'end')
})

test('everybody finishes the same squiggle, and nobody sees another before the vote', () => {
  for (let seed = 1; seed < 40; seed++) {
    const table = gather(3, seed)
    const { engine, ids } = table
    begin(table, 'evidence')
    playTo(table, 'doodle')
    const { arts } = engine.s
    assert.ok(checkArt(arts.q), 'the squiggle is a drawing like any other')
    assert.deepEqual(new Set(ids.map((id) => (engine.hand(id) as { under: string[] }).under[0])).size, 1)
    answerAll(table)
    assert.ok(ids.every((id) => arts[`e${id}`]!.length === 2 && arts[`e${id}`]![0] === arts.q![0]))
    assert.ok(!engine.gallery(null).some((d) => /\.e\d/.test(d.id)))
    engine.tick(0)
    const { scene } = engine.show(0)
    assert.ok(scene.k === 'best' && scene.posters.every((p) => p.sitter === null && p.artist === 0))
    assert.equal(engine.gallery(null).filter((d) => /\.e\d/.test(d.id)).length, 3)
  }
})

for (const count of [3, 4, 5, 8]) test(`${count} players can only open a safe by telling each other`, () => {
  const table = gather(count, count)
  const { engine, ids } = table
  begin(table, 'safe')
  playTo(table, 'vault')
  const { s } = engine
  for (const p of s.players) p.score = 0
  const cluesOf = (id: number) => { const hand = engine.hand(id); return 'clues' in hand ? hand.clues ?? [] : [] }
  assert.ok(ids.every((id) => cluesOf(id).length === 1), 'one each to start with')
  let turns = 0
  for (; ids.some((id) => engine.hand(id).k === 'pick'); turns++) {
    const id = ids.filter((i) => engine.hand(i).k === 'pick').at(turns % 2 ? 0 : -1)!
    const { name } = engine.player(id)!
    assert.ok(!cluesOf(id).some((c) => c.name === name), 'never your own')
    const [clue, another] = ids.flatMap(cluesOf).filter((c) => c.name === name)
    assert.ok(clue && !another)
    const hand = engine.hand(id) as Extract<Hand, { k: 'pick' }>
    assert.ok(engine.answer(id, hand.key, hand.options.find((o) => o.label === clue.say)!.value))
  }
  assert.equal(turns, count * 2)
  assert.equal(s.players.reduce((n, p) => n + p.score, 0), turns * 2 * POINTS.dial)
  engine.tick(0)
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'vault' && scene.open === true)
  assert.equal(s.players.reduce((n, p) => n + p.score, 0), turns * 2 * POINTS.dial + count * POINTS.cracked)
})

test('a wrong number costs time, and a clue passes on if its teller drops out', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'safe')
  playTo(table, 'vault')
  const { s } = engine
  const id = s.ring[0]!, teller = s.ring[1]!, before = s.endsAt!
  const hand = engine.hand(id) as Extract<Hand, { k: 'pick' }>
  assert.ok(engine.answer(id, hand.key, hand.options.find((o) => o.value !== s.dials[id]!.codes[0])!.value))
  assert.equal(s.endsAt, before - 5000)
  assert.equal(s.dials[id]!.set, 0)
  engine.away(teller, false)
  const told = ids.filter((i) => i !== teller).filter((i) => { const h = engine.hand(i); return 'clues' in h && h.clues!.some((c) => c.name === engine.player(id)!.name) })
  assert.equal(told.length, 1)
  assert.notEqual(told[0], id)
  answerAll({ ...table, ids: ids.filter((i) => i !== teller) })
  engine.tick(0)
  const { scene } = engine.show(0)
  assert.ok(scene.k === 'vault' && scene.open === true, 'nobody waits for whoever left')
})

test('one thief takes the lot, and two get nothing', () => {
  const table = gather(4)
  const { engine, ids } = table
  begin(table, 'loot')
  const play = (thieves: number, absent = 0) => {
    playTo(table, 'loot')
    for (const p of engine.s.players) p.score = 0
    assert.ok(!JSON.stringify(engine.show(0).scene).includes('steal'))
    ids.slice(0, ids.length - absent).forEach((id, i) => {
      assert.ok(engine.answer(id, (engine.hand(id) as { key: string }).key, i < thieves ? 1 : 0))
    })
    if (absent) engine.tick(engine.s.endsAt!)
    else engine.tick(0)
    assert.equal(engine.s.step.k, 'looted')
    const scores = ids.map((id) => engine.player(id)!.score)
    engine.tick(engine.s.endsAt!)
    return scores
  }
  assert.deepEqual(play(0), [100, 100, 100, 100])
  assert.deepEqual(play(1), [800, 0, 0, 0])
  assert.deepEqual(play(2, 1), [0, 0, 1200, 0], 'whoever didn’t answer gets nothing either')
})
