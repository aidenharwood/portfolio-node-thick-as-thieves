import { ALIBIS, CLEAN, DEEDS, HEARTS, LIKELY, MOLES, QUESTIONS, SIZES, WHICH } from './prompts.ts'
import {
  ADULT, ANSWER_LENGTH, ART_NUMBERS, COLOURS, INKS, JOKE_LENGTH, MAX_PLAYERS, MIDDLE, MIN_PLAYERS, NAME_LENGTH, NIBS,
  type Art, type Bond, type Hand, type Joke, type Options, type PublicPlayer, type Round, type Scene, type Show, type Statement, type StoryRow,
} from './types.ts'

export const POINTS = { posterVote: 500, spotted: 1000, knewIt: 1000, known: 250, fooled: 500, agreed: 500, ownedUp: 250, match: 400, perfect: 600, laugh: 400, rumbled: 750, slippery: 500, exact: 750, close: 300 }

const LINEUP_QUESTIONS = 5
const STORY_QUESTIONS = 6
const BLUFFS = 2
const JOKES = 2
const HUNTS = 2
const DEEDS_ASKED = 4
/** Rounds between the mugshots and the story */
const MIDDLES = 3
/** With adult rounds on, both of those and this many others */
const MIDDLES_BESIDES_ADULT = 2
/** What somebody says about whether they've done it */
const YES = 0, NO = 1, PASS = 2
const SECOND = 1000
/** Seconds for each step. Those people answer in double when nobody's in a rush. */
const TIMES = {
  intro: 7, draw: 120, poster: 6, best: 25, bested: 8, truths: 75, bluffs: 90, statement: 30, revealed: 11,
  lineup: 20, lined: 8, story: 60, told: 12, gag: 75, judge: 30, judged: 10, own: 35, owned: 8, cover: 45, hunt: 60, caught: 11,
}
const ANSWERING = new Set(['draw', 'best', 'truths', 'bluffs', 'statement', 'lineup', 'story', 'gag', 'judge', 'own', 'cover', 'hunt'])

interface Player {
  id: number
  /** A secret the player's browser keeps, so they can come back as themselves */
  key: string
  name: string
  colour: number
  score: number
  online: boolean
  playing: boolean
  /** Whose drawing of them has been unveiled */
  face: number | null
  fooled: number
  duped: number
  picked: number
  laughs: number
}

type Step =
  | { k: 'lobby' | 'draw' | 'best' | 'bested' | 'truths' | 'bluffs' | 'story' | 'end' }
  | { k: 'intro'; round: Round }
  | { k: 'poster' | 'statement' | 'revealed' | 'lineup' | 'lined' | 'told' | 'gag' | 'judge' | 'judged' | 'own' | 'owned' | 'cover' | 'hunt' | 'caught'; at: number }

/** Everything about a game, as plain JSON, so the host can save it and survive a refresh */
export interface State {
  code: string
  game: number
  nextId: number
  serial: number
  settings: Options
  players: Player[]
  step: Step
  endsAt: number | null
  total: number
  used: Record<keyof typeof SIZES, number[]>
  /** How often each round has been played, so the next game has different ones */
  plays: Partial<Record<Round, number>>
  /** This game's rounds, in order */
  plan: Round[]
  round: Round
  /** Artist to sitter */
  sitters: Record<number, number>
  arts: Record<number, Art>
  charges: Record<number, string>
  posters: number[]
  posterVotes: Record<number, number>
  truths: Record<number, { q: number; text: string | null; swapped: boolean }>
  /** Author to the people they're making something up about */
  bluffFor: Record<number, number[]>
  bluffs: Record<number, Record<number, string>>
  suspects: number[]
  options: Statement[]
  knew: number[]
  votes: Record<number, number>
  likely: number[]
  groups: number[][]
  which: number[]
  answers: Record<number, number[]>
  /** The round's prompts, for the rounds that ask everyone the same thing */
  asked: number[]
  /** Who each one is about, or who the mole is */
  subjects: number[]
  written: Record<number, string>
  jokes: Joke[]
  owns: Record<number, number>
  bonds: Record<string, number>
}

export function newState(code: string): State {
  return {
    code, game: 0, nextId: 1, serial: 0, settings: { slow: false, adult: false, near: true }, players: [], step: { k: 'lobby' }, endsAt: null, total: 0,
    used: { questions: [], likely: [], which: [], alibis: [], moles: [], deeds: [], hearts: [] }, plays: {}, plan: [], round: 'mugshots', ...blank(),
  }
}
function blank() {
  return {
    sitters: {}, arts: {}, charges: {}, posters: [], posterVotes: {}, truths: {}, bluffFor: {}, bluffs: {}, suspects: [],
    options: [], knew: [], votes: {}, likely: [], groups: [], which: [], answers: {}, asked: [], subjects: [], written: {}, jokes: [], owns: {}, bonds: {},
  } satisfies Partial<State>
}

/** The same words, whatever the capitals, accents and punctuation, and whether or not there's a “the” */
export const plain = (text: string) =>
  text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(the|a|an|my|some) /, '')

/** Tidies one line of typing, and drops anything invisible */
export const tidy = (text: unknown, length: number) =>
  typeof text === 'string' ? [...text.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, length).join('').trim() : ''

export function checkArt(value: unknown): Art | null {
  if (!Array.isArray(value) || !value.length) return null
  let numbers = 0
  const art: Art = []
  for (const stroke of value) {
    if (!stroke || !Array.isArray(stroke.p)) return null
    if (!Number.isInteger(stroke.c) || !Number.isInteger(stroke.w) || !INKS[stroke.c] || !NIBS[stroke.w]) return null
    const p = stroke.p as unknown[]
    numbers += p.length
    if (p.length < 2 || p.length % 2 || numbers > ART_NUMBERS) return null
    if (!p.every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 1000)) return null
    art.push({ c: stroke.c, w: stroke.w, p: p as number[] })
  }
  return art
}

const bondKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)

/** The rules. Knows nothing about networks or screens: it's told the time, and what people do. */
export class Engine {
  readonly s: State
  private readonly random: () => number

  constructor(state: State, random: () => number = Math.random) {
    this.s = state
    this.random = random
  }

  // ---- People ----

  /** Returns their id, or why they can't come in */
  join(key: string, rawName: string): number | string {
    const s = this.s
    const back = s.players.find((p) => p.key === key)
    if (back) { back.online = true; return back.id }
    if (s.players.length >= MAX_PLAYERS) return `That gang is full. It only takes ${MAX_PLAYERS}.`
    const base = tidy(rawName, NAME_LENGTH) || 'Nobody'
    let name = base
    for (let n = 2; s.players.some((p) => plain(p.name) === plain(name)); n++) name = `${[...base].slice(0, NAME_LENGTH - 2).join('')} ${n}`
    const taken = new Set(s.players.map((p) => p.colour))
    const colour = COLOURS.findIndex((_, i) => !taken.has(i))
    const id = s.nextId++
    s.players.push({ id, key, name, colour, score: 0, online: true, playing: s.step.k === 'lobby', face: null, fooled: 0, duped: 0, picked: 0, laughs: 0 })
    return id
  }

  /** Lost touch. Their place is kept, except in the lobby if they meant it. */
  away(id: number, forGood: boolean) {
    const p = this.player(id)
    if (!p) return
    p.online = false
    if (forGood && (this.s.step.k === 'lobby' || !p.playing)) this.s.players = this.s.players.filter((q) => q !== p)
  }

  player(id: number) { return this.s.players.find((p) => p.id === id) }
  private get gang() { return this.s.players.filter((p) => p.playing) }
  private name(id: number) { return this.player(id)?.name ?? 'Somebody' }

  /** The first person still here, who gets the buttons */
  get lead(): number | null { return this.s.players.find((p) => p.online)?.id ?? null }
  get enough() { return this.s.players.filter((p) => p.online).length >= MIN_PLAYERS }

  // ---- Buttons ----

  start(now: number) {
    const s = this.s
    if ((s.step.k !== 'lobby' && s.step.k !== 'end') || !this.enough) return
    s.players = s.players.filter((p) => p.online)
    Object.assign(s, blank())
    s.game++
    for (const p of s.players) Object.assign(p, { score: 0, playing: true, face: null, fooled: 0, duped: 0, picked: 0, laughs: 0 })
    s.plan = this.choose()
    this.go({ k: 'intro', round: 'mugshots' }, now)
  }

  set(what: keyof Options, on: boolean) {
    const { s } = this
    if ((s.step.k === 'lobby' || s.step.k === 'end') && Object.hasOwn(s.settings, what)) s.settings[what] = on
  }

  /** Picks the rounds, going for whichever have been played least */
  private choose(): Round[] {
    const { settings, plays } = this.s
    const least = this.shuffle([...MIDDLE]).sort((a, b) => (plays[a] ?? 0) - (plays[b] ?? 0))
    const middle: Round[] = settings.adult ? [...least.slice(0, MIDDLES_BESIDES_ADULT), ...ADULT] : least.slice(0, MIDDLES)
    return ['mugshots', ...this.shuffle(middle), 'story']
  }

  /** Ends the step in a moment, which leaves browsers time to hand in what people had written so far */
  hurry(now: number) {
    if (this.s.endsAt !== null) this.s.endsAt = Math.min(this.s.endsAt, now + 1500)
  }

  // ---- Time ----

  /** Moves on if time's up or nobody has anything left to do. True if something changed. */
  tick(now: number): boolean {
    const s = this.s
    if (s.endsAt === null) return false
    const waiting = ANSWERING.has(s.step.k) && this.gang.some((p) => p.online && this.busy(p.id))
    const everyoneLeft = !this.gang.some((p) => p.online)
    if (everyoneLeft) { s.endsAt = Math.max(s.endsAt, now + 3 * SECOND); return false }
    if (now < s.endsAt && (waiting || !ANSWERING.has(s.step.k))) return false
    this.next(now)
    return true
  }

  private go(step: Step, now: number) {
    const s = this.s
    s.step = step
    s.serial++
    s.votes = {}
    const seconds = (TIMES as Record<string, number>)[step.k]
    s.total = seconds ? seconds * SECOND * (s.settings.slow ? (ANSWERING.has(step.k) ? 2 : 1.5) : 1) : 0
    s.endsAt = seconds ? now + s.total : null
  }

  private next(now: number) {
    const { s } = this
    const { step } = s
    switch (step.k) {
      case 'intro': this.begin(step.round, now); break
      case 'draw':
        s.posters = this.shuffle(Object.keys(s.arts).map(Number))
        if (s.posters.length) this.unveil(0, now)
        else this.after('mugshots', now)
        break
      case 'poster':
        if (step.at + 1 < s.posters.length) this.unveil(step.at + 1, now)
        // Nobody can vote for their own, so it takes three to have a choice
        else if (s.posters.length >= 3) this.go({ k: 'best' }, now)
        else this.after('mugshots', now)
        break
      case 'best':
        s.posterVotes = s.votes
        for (const [voter, artist] of pairs(s.posterVotes)) { this.award(artist, POINTS.posterVote); this.bond(voter, artist) }
        this.go({ k: 'bested' }, now)
        break
      case 'bested': this.after('mugshots', now); break
      case 'truths': {
        s.suspects = this.shuffle(this.gang.filter((p) => s.truths[p.id]?.text).map((p) => p.id))
        if (!s.suspects.length) { this.after('statements', now); break }
        // Everyone makes something up about the next couple of people round the circle
        const ring = this.shuffle(this.gang.map((p) => p.id))
        ring.forEach((id, i) => {
          s.bluffFor[id] = Array.from({ length: BLUFFS }, (_, n) => ring[(i + n + 1) % ring.length]!).filter((who) => s.suspects.includes(who))
          s.bluffs[id] = {}
        })
        this.go({ k: 'bluffs' }, now)
        break
      }
      case 'bluffs': this.question(0, now); break
      case 'statement': this.reveal(step.at, now); break
      case 'revealed':
        if (step.at + 1 < s.suspects.length) this.question(step.at + 1, now)
        else this.after('statements', now)
        break
      case 'lineup': this.line(step.at, now); break
      case 'lined':
        if (step.at + 1 < s.likely.length) this.go({ k: 'lineup', at: step.at + 1 }, now)
        else this.after('lineup', now)
        break
      case 'story': this.tell(0, now); break
      case 'told':
        if (step.at + 1 < s.groups.length) this.tell(step.at + 1, now)
        else this.after('story', now)
        break
      case 'gag':
        s.jokes = []
        for (const [id, text] of Object.entries(s.written)) {
          const same = s.jokes.find((j) => plain(j.text) === plain(text))
          if (same) same.by.push(Number(id))
          else s.jokes.push({ text, by: [Number(id)], voters: [] })
        }
        s.jokes = this.shuffle(s.jokes)
        if (s.jokes.length > 1) this.go({ k: 'judge', at: step.at }, now)
        else if (s.jokes.length) this.go({ k: 'judged', at: step.at }, now)
        else this.nextOf('gag', step.at, now)
        break
      case 'judge': this.laugh(step.at, now); break
      case 'judged': this.nextOf('gag', step.at, now); break
      case 'own': this.count(step.at, now); break
      case 'owned': this.nextOf('own', step.at, now); break
      case 'cover':
        // No mole, no hunt: they never answered, or nobody else did
        if (s.written[s.subjects[step.at]!] && Object.keys(s.written).length > 1) this.go({ k: 'hunt', at: step.at }, now)
        else this.nextOf('cover', step.at, now)
        break
      case 'hunt': this.catch(step.at, now); break
      case 'caught': this.nextOf('cover', step.at, now); break
    }
  }

  /** The round's next prompt, or the next round */
  private nextOf(k: 'gag' | 'own' | 'cover', at: number, now: number) {
    const { s } = this
    if (at + 1 >= s.asked.length) { this.after(s.round, now); return }
    s.written = {}
    s.owns = {}
    this.go({ k, at: at + 1 }, now)
  }

  private after(round: Round, now: number) {
    const { plan } = this.s
    const next = plan[plan.indexOf(round) + 1]
    this.go(next ? { k: 'intro', round: next } : { k: 'end' }, now)
  }

  private begin(round: Round, now: number) {
    const s = this.s
    const ids = this.shuffle(this.gang.filter((p) => p.online).map((p) => p.id))
    s.round = round
    s.plays[round] = (s.plays[round] ?? 0) + 1
    if (round === 'mugshots') {
      ids.forEach((id, i) => { s.sitters[id] = ids[(i + 1) % ids.length]! })
      this.go({ k: 'draw' }, now)
    } else if (round === 'statements') {
      const questions = this.deal('questions', ids.length)
      ids.forEach((id, i) => { s.truths[id] = { q: questions[i]!, text: null, swapped: false } })
      this.go({ k: 'truths' }, now)
    } else if (round === 'lineup') {
      s.likely = this.deal('likely', LINEUP_QUESTIONS)
      this.go({ k: 'lineup', at: 0 }, now)
    } else if (round === 'alibis') {
      s.asked = this.deal('alibis', JOKES)
      s.subjects = []
      this.nextOf('gag', -1, now)
    } else if (round === 'hearts') {
      s.asked = this.deal('hearts', JOKES)
      s.subjects = ids.slice(0, JOKES)
      this.nextOf('gag', -1, now)
    } else if (round === 'mole') {
      s.asked = this.deal('moles', HUNTS)
      s.subjects = ids.slice(0, HUNTS)
      this.nextOf('cover', -1, now)
    } else if (round === 'ownup' || round === 'never') {
      s.asked = this.deal('deeds', DEEDS_ASKED, round === 'never')
      this.nextOf('own', -1, now)
    } else {
      s.groups = this.pairUp(ids)
      if (!s.groups.length) { this.after('story', now); return }
      s.which = this.deal('which', STORY_QUESTIONS)
      for (const id of ids) s.answers[id] = []
      this.go({ k: 'story' }, now)
    }
  }

  // ---- The rounds ----

  private unveil(at: number, now: number) {
    const artist = this.s.posters[at]!
    const sitter = this.player(this.s.sitters[artist]!)
    if (sitter) sitter.face = artist
    this.go({ k: 'poster', at }, now)
  }

  private question(at: number, now: number) {
    const s = this.s
    const suspect = s.suspects[at]!
    const { q, text } = s.truths[suspect]!
    const options: Statement[] = [{ text: text!, by: [suspect], truth: true, voters: [] }]
    s.knew = []
    for (const p of this.gang) {
      const bluff = s.bluffs[p.id]?.[suspect]
      if (!bluff) continue
      const same = options.find((o) => plain(o.text) === plain(bluff))
      if (!same) options.push({ text: bluff, by: [p.id], truth: false, voters: [] })
      else if (same.truth) s.knew.push(p.id)
      else same.by.push(p.id)
    }
    const { planted } = QUESTIONS[q]!
    if (!options.some((o) => plain(o.text) === plain(planted))) options.push({ text: planted, by: [], truth: false, voters: [] })
    s.options = this.shuffle(options)
    this.go({ k: 'statement', at }, now)
  }

  private reveal(at: number, now: number) {
    const s = this.s
    const suspect = s.suspects[at]!
    for (const [voter, pick] of pairs(s.votes)) {
      const option = s.options[pick]!
      option.voters.push(voter)
      if (option.truth) {
        this.award(voter, POINTS.spotted)
        this.award(suspect, POINTS.known)
        this.bond(voter, suspect)
      } else {
        this.player(voter)!.duped++
        for (const author of option.by) { this.award(author, POINTS.fooled); this.player(author)!.fooled++ }
      }
    }
    for (const id of s.knew) { this.award(id, POINTS.knewIt); this.award(suspect, POINTS.known); this.bond(id, suspect, 2) }
    this.go({ k: 'revealed', at }, now)
  }

  private line(at: number, now: number) {
    const { votes } = this.s
    for (const pick of Object.values(votes)) this.player(pick)!.picked++
    const top = topOf(votes)
    for (const [voter, pick] of pairs(votes)) {
      if (!top.includes(pick)) continue
      this.award(voter, POINTS.agreed)
      if (voter === pick) this.award(voter, POINTS.ownedUp)
    }
    // Two people who said the same thing think alike
    this.eachPair(pairs(votes).map(([id]) => id), (a, b) => { if (votes[a] === votes[b]) this.bond(a, b, 0.25) })
    this.go({ k: 'lined', at }, now)
    this.s.votes = votes
  }

  /** The prompt for the funny rounds, and who it's about */
  private gag(at: number): { question: string; subject: number | null } {
    const { s } = this
    if (s.round !== 'hearts') return { question: ALIBIS[s.asked[at]!]!, subject: null }
    const subject = s.subjects[at]!
    return { question: HEARTS[s.asked[at]!]!.replace('@', this.name(subject)), subject }
  }

  private laugh(at: number, now: number) {
    const { s } = this
    const { subject } = this.gag(at)
    for (const [voter, pick] of pairs(s.votes)) {
      const joke = s.jokes[pick]!
      joke.voters.push(voter)
      for (const author of joke.by) {
        this.award(author, POINTS.laugh * (voter === subject ? 2 : 1))
        this.player(author)!.laughs++
        this.bond(voter, author, 0.5)
      }
    }
    this.go({ k: 'judged', at }, now)
  }

  private deed() { return this.s.round === 'never' ? (text: string) => `Never have I ever ${text}` : (text: string) => `Who here has ${text}?` }
  private get owners() { return Object.values(this.s.owns).filter((said) => said === YES).length }
  private get sworn() { return Object.values(this.s.owns).filter((said) => said !== PASS).length }

  private count(at: number, now: number) {
    const guesses = this.s.votes
    for (const [who, guess] of pairs(guesses)) {
      const out = Math.abs(guess - this.owners)
      if (out < 2) this.award(who, out ? POINTS.close : POINTS.exact)
    }
    this.go({ k: 'owned', at }, now)
    this.s.votes = guesses
  }

  private catch(at: number, now: number) {
    const { votes, subjects } = this.s
    const mole = subjects[at]!
    for (const [voter, pick] of pairs(votes)) {
      if (voter === mole) continue
      if (pick === mole) { this.award(voter, POINTS.rumbled); this.bond(voter, mole) }
      else { this.award(mole, POINTS.slippery); this.player(mole)!.fooled++; this.player(voter)!.duped++ }
    }
    this.go({ k: 'caught', at }, now)
    this.s.votes = votes
  }

  /** Puts together the people with the least to show for it so far. An odd one out makes a three. */
  private pairUp(ids: number[]): number[][] {
    const all: { a: number; b: number; n: number }[] = []
    this.eachPair(ids, (a, b) => all.push({ a, b, n: this.s.bonds[bondKey(a, b)] ?? 0 }))
    all.sort((x, y) => x.n - y.n)
    const groups: number[][] = []
    const taken = new Set<number>()
    for (const { a, b } of all) if (!taken.has(a) && !taken.has(b)) { groups.push([a, b]); taken.add(a).add(b) }
    const spare = ids.find((id) => !taken.has(id))
    if (spare !== undefined) groups.at(-1)?.push(spare)
    return groups
  }

  private rows(group: number[]): StoryRow[] {
    return this.s.which.map((w, i) => {
      const answers = group.map((who) => ({ who, said: this.s.answers[who]?.[i] ?? null }))
      const agreed = answers.filter((a) => a.said !== null && answers.some((b) => b !== a && b.said === a.said))
      return { question: `Which of you ${WHICH[w]}?`, answers, match: agreed.length > 0 }
    })
  }

  private tell(at: number, now: number) {
    const group = this.s.groups[at]!
    const rows = this.rows(group)
    for (const { answers } of rows) for (const a of answers) {
      if (a.said !== null && answers.some((b) => b !== a && b.said === a.said)) this.award(a.who, POINTS.match)
    }
    if (rows.every((r) => r.match)) for (const id of group) this.award(id, POINTS.perfect)
    this.eachPair(group, (a, b) => {
      const same = this.s.which.filter((_, i) => this.s.answers[a]?.[i] !== undefined && this.s.answers[a][i] === this.s.answers[b]?.[i]).length
      if (same) this.bond(a, b, same * 0.5)
    })
    this.go({ k: 'told', at }, now)
  }

  // ---- What people are asked, and what they answer ----

  hand(id: number): Hand {
    const { s } = this
    const { step } = s
    const p = this.player(id)
    if (!p) return { k: 'wait', text: 'You’ve been let go. No hard feelings.' }
    if (step.k === 'lobby') return { k: 'lobby', lead: id === this.lead, enough: this.enough }
    if (step.k === 'end' && p.playing) {
      const ranking = this.ranking()
      const best = this.bondList().filter((b) => b.a === id || b.b === id)[0]
      return {
        k: 'end', lead: id === this.lead, place: 1 + ranking.filter((r) => r.score > p.score).length, of: ranking.length,
        knows: best ? this.name(best.a === id ? best.b : best.a) : null, face: this.artId(p.face),
      }
    }
    if (!p.playing) {
      if (step.k === 'end') return { k: 'lobby', lead: id === this.lead, enough: this.enough }
      return { k: 'wait', text: 'They’ve already started. You’re in for the next game.' }
    }
    const key = `${s.game}.${s.serial}`
    const everyone = (skip?: number) => this.gang.filter((q) => q.id !== skip).map((q) => ({ value: q.id, label: q.id === id ? `${q.name} (you)` : q.name, colour: COLOURS[q.colour] }))
    switch (step.k) {
      case 'draw': {
        const sitter = s.sitters[id]
        if (sitter === undefined) break
        if (!s.arts[id]) return { k: 'draw', key: `${key}.art`, sitter: this.name(sitter) }
        if (s.charges[id] === undefined) return { k: 'write', key: `${key}.charge`, title: `What is ${this.name(sitter)} wanted for?`, note: 'It goes on the poster, under your drawing.', hint: 'Eating my crisps', swap: false }
        return { k: 'wait', text: 'Handed in. The ink’s drying.' }
      }
      case 'best': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const options = s.posters.filter((a) => a !== id).map((a) => ({ value: a, label: this.name(s.sitters[a]!), colour: COLOURS[this.player(s.sitters[a]!)?.colour ?? 0] }))
        return { k: 'pick', key, title: 'Whose poster is the best?', note: 'You can’t vote for the one you drew.', options }
      }
      case 'truths': {
        const mine = s.truths[id]
        if (!mine) break
        if (mine.text) return { k: 'wait', text: 'On the record. Don’t tell anyone what you put.' }
        return { k: 'write', key: `${key}.${mine.q}`, title: QUESTIONS[mine.q]!.you, note: 'Tell the truth. Your friends have to spot it.', hint: 'Keep it short', swap: !mine.swapped }
      }
      case 'bluffs': {
        const list = s.bluffFor[id] ?? []
        const i = list.findIndex((who) => s.bluffs[id]?.[who] === undefined)
        if (i < 0) return { k: 'wait', text: 'Good. Act natural.' }
        const suspect = list[i]!
        return {
          k: 'write', key: `${key}.${suspect}`, title: QUESTIONS[s.truths[suspect]!.q]!.them.replace('@', this.name(suspect)),
          note: `${list.length > 1 ? `${i + 1} of ${list.length}. ` : ''}Make up something they’d believe, or score by getting it exactly right.`, hint: 'A convincing lie', swap: false,
        }
      }
      case 'statement': {
        const suspect = s.suspects[step.at]!
        if (id === suspect) return { k: 'wait', text: 'They’re talking about you. Keep a straight face.' }
        if (s.knew.includes(id)) return { k: 'wait', text: 'You wrote the real answer. You know them too well to vote.' }
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const options = s.options.flatMap((o, value) => (!o.truth && o.by.includes(id) ? [] : [{ value, label: o.text }]))
        return { k: 'pick', key, title: QUESTIONS[s.truths[suspect]!.q]!.them.replace('@', this.name(suspect)), note: 'Which one is true?', options }
      }
      case 'lineup':
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        return { k: 'pick', key, title: `Who’s most likely to ${LIKELY[s.likely[step.at]!]}?`, note: 'Score by picking the same person as everyone else.', options: everyone() }
      case 'story': {
        const group = s.groups.find((g) => g.includes(id))
        const said = s.answers[id]
        if (!group || !said) break
        const partners = group.filter((who) => who !== id).map((who) => this.name(who)).join(' and ')
        if (said.length >= s.which.length) return { k: 'wait', text: `That’s your story. Let’s hope it’s ${partners}’s too.` }
        const options = group.map((who) => ({ value: who, label: who === id ? `${this.name(who)} (you)` : this.name(who), colour: COLOURS[this.player(who)?.colour ?? 0] }))
        return { k: 'pick', key: `${key}.${said.length}`, title: `Which of you ${WHICH[s.which[said.length]!]}?`, note: `${said.length + 1} of ${s.which.length}. Say what ${partners} will say.`, options }
      }
      case 'gag': {
        const { question, subject } = this.gag(step.at)
        if (id === subject) return { k: 'wait', text: 'This one’s about you. Brace yourself.' }
        if (s.written[id]) return { k: 'wait', text: 'Handed in. Try not to laugh at your own.' }
        return { k: 'write', key, title: question, note: subject === null ? 'The best excuse wins votes.' : `${this.name(subject)}’s vote counts double.`, hint: 'Make it good', swap: false, max: JOKE_LENGTH }
      }
      case 'judge': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const options = s.jokes.flatMap((j, value) => (j.by.includes(id) ? [] : [{ value, label: j.text }]))
        // With only one to choose, it isn't a choice
        if (options.length < 2) return { k: 'wait', text: 'The others are deciding. Look innocent.' }
        return { k: 'pick', key, title: this.gag(step.at).question, note: 'Which one’s the best?', options }
      }
      case 'own': {
        const deed = DEEDS[s.asked[step.at]!]!
        if (s.owns[id] === undefined) {
          const options = s.round === 'never'
            ? [{ value: YES, label: 'I have' }, { value: NO, label: 'I haven’t' }] : [{ value: YES, label: 'Yes, me' }, { value: NO, label: 'Not me' }]
          return { k: 'pick', key: `${key}.own`, title: this.deed()(deed), note: 'Be honest. Only the total is shown, and never who.', options: [...options, { value: PASS, label: 'I’d rather not say' }] }
        }
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Your secret’s safe. Probably.' }
        const options = Array.from({ length: this.gang.length + 1 }, (_, value) => ({ value, label: value ? String(value) : 'Nobody' }))
        return { k: 'pick', key: `${key}.guess`, title: 'How many of you owned up?', note: 'Count yourself, if you did.', options }
      }
      case 'cover': {
        if (s.written[id]) return { k: 'wait', text: 'Got that. Say nothing.' }
        return { k: 'write', key, title: MOLES[s.asked[step.at]!]![id === s.subjects[step.at] ? 1 : 0], note: 'One of you has a different question, and it might be you.', hint: 'Keep it short', swap: false }
      }
      case 'hunt': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const mole = id === s.subjects[step.at]
        return {
          k: 'pick', key, title: MOLES[s.asked[step.at]!]![0],
          note: mole ? 'That wasn’t your question. You’re the mole! Talk your way out of it, and blame somebody.' : 'That was the question. Whose answer doesn’t fit?',
          options: this.gang.filter((q) => q.id !== id).map((q) => ({ value: q.id, label: `${q.name}: ${s.written[q.id] ?? 'No answer'}`, colour: COLOURS[q.colour] })),
        }
      }
    }
    return { k: 'wait', text: this.idle(step) }
  }

  private idle(step: Step): string {
    if (step.k === 'intro') return 'Here we go.'
    if (ANSWERING.has(step.k)) return 'Sit tight. The others are busy.'
    return 'All eyes on the screen.'
  }

  private busy(id: number) { return this.hand(id).k !== 'wait' }

  /** Takes an answer to whatever `key` asked. Late and made-up answers are ignored. True if it counted. */
  answer(id: number, key: string, value: unknown): boolean {
    const { s } = this
    const { step } = s
    const hand = this.hand(id)
    if (!('key' in hand) || hand.key !== key) return false
    if (hand.k === 'draw') {
      const art = checkArt(value)
      if (!art) return false
      s.arts[id] = art
      return true
    }
    if (hand.k === 'write') {
      const text = tidy(value, hand.max ?? ANSWER_LENGTH)
      if (!plain(text)) return false
      if (step.k === 'draw') s.charges[id] = text
      else if (step.k === 'truths') s.truths[id]!.text = text
      else if (step.k === 'gag' || step.k === 'cover') s.written[id] = text
      else s.bluffs[id]![s.bluffFor[id]!.find((who) => s.bluffs[id]![who] === undefined)!] = text
      return true
    }
    if (typeof value !== 'number' || !hand.options.some((o) => o.value === value)) return false
    if (step.k === 'story') s.answers[id]!.push(value)
    else if (step.k === 'own' && s.owns[id] === undefined) s.owns[id] = value
    else s.votes[id] = value
    return true
  }

  /** Asks somebody a different question about themselves, once */
  swap(id: number, key: string): boolean {
    const hand = this.hand(id)
    if (hand.k !== 'write' || !hand.swap || hand.key !== key) return false
    this.s.truths[id] = { q: this.deal('questions', 1)[0]!, text: null, swapped: true }
    return true
  }

  // ---- What everybody sees ----

  artId(artist: number | null) { return artist === null ? null : `${this.s.game}.${artist}` }

  /** Drawings that aren't a secret any more */
  gallery(): { id: string; art: Art }[] {
    return this.s.players.flatMap(({ face }) => (face !== null && this.s.arts[face] ? [{ id: this.artId(face)!, art: this.s.arts[face] }] : []))
  }

  show(now: number): Show {
    const { s } = this
    const answering = ANSWERING.has(s.step.k)
    const players: PublicPlayer[] = s.players.map((p) => ({
      id: p.id, name: p.name, colour: COLOURS[p.colour]!, score: p.score, online: p.online, playing: p.playing,
      done: answering && p.playing && !this.busy(p.id), face: this.artId(p.face),
    }))
    return {
      key: `${s.game}.${s.serial}`, code: s.code, settings: { ...s.settings }, players, scene: this.scene(), answering,
      left: s.endsAt === null ? null : Math.max(0, s.endsAt - now), total: s.total,
    }
  }

  private scene(): Scene {
    const { s } = this
    const { step } = s
    const ask = (suspect: number) => QUESTIONS[s.truths[suspect]!.q]!.them.replace('@', this.name(suspect))
    const poster = (artist: number) => ({ art: this.artId(artist)!, sitter: s.sitters[artist]!, charge: s.charges[artist] ?? 'Refusing to say' })
    switch (step.k) {
      case 'poster': return { k: 'poster', ...poster(s.posters[step.at]!) }
      case 'best': case 'bested': {
        const shown = step.k === 'bested'
        return {
          k: 'best', shown,
          posters: s.posters.map((artist) => ({ ...poster(artist), artist: shown ? artist : 0, voters: shown ? pairs(s.posterVotes).filter(([, a]) => a === artist).map(([v]) => v) : [] })),
        }
      }
      case 'statement': return { k: 'statement', suspect: s.suspects[step.at]!, question: ask(s.suspects[step.at]!), options: s.options.map((o) => o.text) }
      case 'revealed': return { k: 'revealed', suspect: s.suspects[step.at]!, question: ask(s.suspects[step.at]!), options: s.options, knew: s.knew }
      case 'lineup': case 'lined': {
        const shown = step.k === 'lined'
        return {
          k: 'lineup', question: `Who’s most likely to ${LIKELY[s.likely[step.at]!]}?`, n: step.at + 1, of: s.likely.length, shown,
          votes: shown ? pairs(s.votes).map(([by, pick]) => ({ by, pick })) : [], top: shown ? topOf(s.votes) : [],
        }
      }
      case 'gag': return { k: 'gag', round: s.round, ...this.gag(step.at) }
      case 'judge': return { k: 'judge', round: s.round, question: this.gag(step.at).question, options: s.jokes.map((j) => j.text) }
      case 'judged': return { k: 'judged', round: s.round, ...this.gag(step.at), options: s.jokes }
      case 'own': case 'owned': {
        const asked = { round: s.round, question: this.deed()(DEEDS[s.asked[step.at]!]!) }
        if (step.k === 'own') return { k: 'own', ...asked, n: step.at + 1, of: s.asked.length }
        return { k: 'owned', ...asked, count: this.owners, of: this.sworn, guesses: pairs(s.votes).map(([who, guess]) => ({ who, guess })) }
      }
      case 'hunt': case 'caught': {
        const [question, other] = MOLES[s.asked[step.at]!]!
        const answers = this.gang.map((p) => ({ who: p.id, text: s.written[p.id] ?? null }))
        if (step.k === 'hunt') return { k: 'hunt', question, answers }
        return { k: 'caught', question, other, mole: s.subjects[step.at]!, answers, votes: pairs(s.votes).map(([by, pick]) => ({ by, pick })) }
      }
      case 'story': return { k: 'story', groups: s.groups }
      case 'told': {
        const group = s.groups[step.at]!
        const rows = this.rows(group)
        return { k: 'told', group, rows, matches: rows.filter((r) => r.match).length }
      }
      case 'end': {
        const bonds = this.bondList()
        return { k: 'end', ranking: this.ranking().map((p) => p.id), bonds, closest: bonds[0] ?? null, awards: this.awards() }
      }
      case 'intro': return { k: 'intro', round: step.round }
      default: return { k: step.k }
    }
  }

  private ranking() { return [...this.gang].sort((a, b) => b.score - a.score || a.id - b.id) }

  private bondList(): Bond[] {
    return Object.entries(this.s.bonds)
      .map(([key, n]) => { const [a, b] = key.split('-').map(Number); return { a: a!, b: b!, n } })
      .filter(({ a, b }) => this.player(a) && this.player(b))
      .sort((x, y) => y.n - x.n)
  }

  private awards() {
    const most = (of: 'fooled' | 'duped' | 'picked' | 'laughs', title: string, why: (n: number) => string) => {
      const best = [...this.gang].sort((a, b) => b[of] - a[of])[0]
      return best && best[of] > 1 ? [{ title, who: best.id, why: why(best[of]) }] : []
    }
    return [
      ...most('fooled', 'Smoothest liar', (n) => `Fooled friends ${n} times`),
      ...most('laughs', 'Class clown', (n) => `Won ${n} votes for being funny`),
      ...most('duped', 'Believes anything', (n) => `Fell for ${n} lies`),
      ...most('picked', 'The usual suspect', (n) => `Picked out ${n} times in the line-up`),
    ]
  }

  // ---- Odds and ends ----

  private award(id: number, points: number) { const p = this.player(id); if (p) p.score += points }
  private bond(a: number, b: number, n = 1) { if (a !== b) this.s.bonds[bondKey(a, b)] = (this.s.bonds[bondKey(a, b)] ?? 0) + n }
  private eachPair(ids: number[], then: (a: number, b: number) => void) {
    ids.forEach((a, i) => { for (const b of ids.slice(i + 1)) then(a, b) })
  }

  private shuffle<T>(list: T[]): T[] {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [out[i], out[j]] = [out[j]!, out[i]!]
    }
    return out
  }

  /** Picks prompts that haven't come up yet, starting over when they run out. With adult rounds on, about half are adult ones. */
  private deal(kind: keyof typeof SIZES, count: number, onlyAdult = false): number[] {
    const clean = CLEAN[kind], size = SIZES[kind]
    const adult = onlyAdult || !clean ? count : this.s.settings.adult && kind !== 'deeds' ? Math.floor(count / 2 + this.random()) : 0
    return this.shuffle([...this.draw(kind, 0, clean, count - adult), ...this.draw(kind, clean, size, adult)])
  }

  private draw(kind: keyof typeof SIZES, from: number, to: number, count: number): number[] {
    const all = Array.from({ length: to - from }, (_, i) => from + i)
    const { used } = this.s
    let fresh = all.filter((i) => !used[kind].includes(i))
    if (fresh.length < count) {
      const inPlay = kind === 'questions' ? Object.values(this.s.truths).map((t) => t.q) : []
      used[kind] = used[kind].filter((i) => i < from || i >= to || inPlay.includes(i))
      fresh = all.filter((i) => !inPlay.includes(i))
    }
    const picked = this.shuffle(fresh).slice(0, count)
    used[kind].push(...picked)
    return picked
  }
}

const pairs = (votes: Record<number, number>): [number, number][] => Object.entries(votes).map(([by, pick]) => [Number(by), pick])

/** Whoever got the most votes, if at least two people agreed on them */
function topOf(votes: Record<number, number>): number[] {
  const counts = new Map<number, number>()
  for (const pick of Object.values(votes)) counts.set(pick, (counts.get(pick) ?? 0) + 1)
  const most = Math.max(0, ...counts.values())
  return most < 2 ? [] : [...counts].filter(([, n]) => n === most).map(([id]) => id)
}
