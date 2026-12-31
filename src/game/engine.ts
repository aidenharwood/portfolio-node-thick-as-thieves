import { ALIBIS, CLEAN, DEEDS, DISGUISES, FORGERIES, HEARTS, LIKELY, LOOT, MOLES, QUESTIONS, RUMOURS, SAFES, SCENES, SIZES, SUSPECTS, WHICH } from './prompts.ts'
import {
  ADULT, ANSWER_LENGTH, ART_NUMBERS, COLOURS, CRISP, INKS, JOKE_LENGTH, LENGTHS, MAX_PLAYERS, MIN_PLAYERS, NAME_LENGTH, NIBS, SKETCH, TALK,
  type Art, type Bond, type Clue, type Hand, type Joke, type Options, type PublicPlayer, type Round, type Scene, type Show, type Statement, type StoryRow,
} from './types.ts'

export const POINTS = { posterVote: 500, spotted: 1000, knewIt: 1000, known: 250, fooled: 500, agreed: 500, ownedUp: 250, match: 400, perfect: 600, laugh: 400, rumbled: 750, slippery: 500, exact: 750, close: 300, drewIt: 300, guessed: 500, dial: 100, cracked: 400 }

const LINEUP_QUESTIONS = 5
const STORY_QUESTIONS = 6
const BLUFFS = 2
const JOKES = 2
const HUNTS = 2
const DEEDS_ASKED = 4
/** How many times round the shared drawing goes */
const LAPS = 2
/** Numbers each person has to dial in for one safe */
const DIALS = 2
/** What a wrong number costs everybody */
const WRONG = 5000
/** Each person's share of the pot, one for each job */
const STAKES = [100, 200, 300] as const
const SHARE = 0, STEAL = 1
const PARTS = ['head', 'body', 'legs'] as const
/** How many people a rumour goes through, if there are enough */
const WHISPERS = 4
/** What somebody says about whether they've done it */
const YES = 0, NO = 1, PASS = 2
const SECOND = 1000
/** Seconds for each step. Those people answer in double when nobody's in a rush. */
const TIMES = {
  intro: 7, draw: 120, poster: 6, best: 25, bested: 8, truths: 75, bluffs: 90, statement: 30, revealed: 11,
  lineup: 20, lined: 8, story: 60, told: 12, gag: 75, judge: 30, judged: 10, own: 35, owned: 8, cover: 45, hunt: 60, caught: 11,
  mask: 90, part: 60, fits: 35, fitted: 9, forge: 75, sketch: 80, caption: 45, case: 30, cased: 8,
  line: 20, blame: 50, blamed: 11, doodle: 100, vault: 50, vaulted: 7, loot: 35, looted: 10,
}
const ANSWERING = new Set(['draw', 'best', 'truths', 'bluffs', 'statement', 'lineup', 'story', 'gag', 'judge', 'own', 'cover', 'hunt', 'mask', 'part', 'fits', 'sketch', 'caption', 'case', 'line', 'blame', 'doodle', 'vault', 'loot'])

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
  face: string | null
  fooled: number
  duped: number
  picked: number
  laughs: number
  stole: number
}

type Step =
  | { k: 'lobby' | 'draw' | 'best' | 'bested' | 'truths' | 'bluffs' | 'story' | 'end' | 'mask' | 'fits' | 'fitted' | 'blame' | 'blamed' | 'doodle' }
  | { k: 'intro'; round: Round }
  | { k: 'poster' | 'statement' | 'revealed' | 'lineup' | 'lined' | 'told' | 'gag' | 'judge' | 'judged' | 'own' | 'owned' | 'cover' | 'hunt' | 'caught' | 'part' | 'sketch' | 'caption' | 'case' | 'cased' | 'line' | 'vault' | 'vaulted' | 'loot' | 'looted'; at: number }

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
  /** Every drawing. A mugshot is under its artist's number, and the other rounds put a letter first. */
  arts: Record<string, Art>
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
  /** The order people take turns in, for the rounds that pass things round */
  ring: number[]
  /** What each photofit or rumour is, what the shared drawing is of, or what's on the dials */
  names: string[]
  /** What's happened to each rumour so far */
  chains: ({ who: number; art: string | null; text: string | null; voters: number[] } | null)[][]
  /** What each person has to dial in, how many they've done, and how often they've got one wrong */
  dials: Record<number, { codes: number[]; set: number; wrong: number }>
  bonds: Record<string, number>
}

export function newState(code: string): State {
  return {
    code, game: 0, nextId: 1, serial: 0, settings: { slow: false, adult: false, length: 'medium', near: true }, players: [], step: { k: 'lobby' }, endsAt: null, total: 0,
    used: { questions: [], likely: [], which: [], alibis: [], moles: [], deeds: [], hearts: [], suspects: [], rumours: [], forgeries: [], disguises: [], scenes: [], loot: [] }, plays: {}, plan: [], round: 'mugshots', ...blank(),
  }
}
function blank() {
  return {
    sitters: {}, arts: {}, charges: {}, posters: [], posterVotes: {}, truths: {}, bluffFor: {}, bluffs: {}, suspects: [],
    options: [], knew: [], votes: {}, likely: [], groups: [], which: [], answers: {}, asked: [], subjects: [], written: {}, jokes: [], owns: {}, ring: [], names: [], chains: [], dials: {}, bonds: {},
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
    s.players.push({ id, key, name, colour, score: 0, online: true, playing: s.step.k === 'lobby', face: null, fooled: 0, duped: 0, picked: 0, laughs: 0, stole: 0 })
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
    for (const p of s.players) Object.assign(p, { score: 0, playing: true, face: null, fooled: 0, duped: 0, picked: 0, laughs: 0, stole: 0 })
    s.plan = this.choose()
    this.go({ k: 'intro', round: 'mugshots' }, now)
  }

  set(what: keyof Options, to: unknown) {
    const { s } = this
    if ((s.step.k !== 'lobby' && s.step.k !== 'end') || !Object.hasOwn(s.settings, what)) return
    if (what !== 'length') s.settings[what] = to === true
    else if (typeof to === 'string' && Object.hasOwn(LENGTHS, to)) s.settings.length = to as Options['length']
  }

  /** Picks the rounds, going for whichever have been played least */
  private choose(): Round[] {
    const { settings, plays } = this.s
    const least = (from: readonly Round[], count: number) => this.shuffle([...from]).sort((a, b) => (plays[a] ?? 0) - (plays[b] ?? 0)).slice(0, count)
    const count = LENGTHS[settings.length]
    // Never more than half of them are adult, and the rest are shared out between drawing and talking
    const adult = least(ADULT, settings.adult ? count / 2 : 0)
    const sketch = least(SKETCH, Math.ceil((count - adult.length) / 2))
    const talk = this.shuffle([...least(TALK, count - adult.length - sketch.length), ...adult])
    // Turn about, starting with talking because everyone's just been drawing
    return ['mugshots', ...talk.flatMap((round, i) => (sketch[i] ? [round, sketch[i]] : [round])), 'story']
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
    const seconds = (TIMES as Record<string, number>)[step.k === 'cover' && s.round === 'forger' ? 'forge' : step.k]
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
        s.posterVotes = this.settle(s.votes)
        for (const [voter, artist] of pairs(s.posterVotes)) { this.award(artist, POINTS.posterVote); this.bond(voter, artist) }
        this.go({ k: 'bested' }, now)
        break
      case 'bested': this.after(s.round, now); break
      case 'mask':
        s.posters = this.shuffle(Object.keys(s.sitters).map(Number).filter((id) => s.arts[`d${id}`]))
        for (const id of s.posters) this.player(s.sitters[id]!)!.face = `d${id}`
        if (s.posters.length >= 3) this.go({ k: 'best' }, now)
        else this.after('disguise', now)
        break
      case 'part':
        if (step.at + 1 < PARTS.length) this.go({ k: 'part', at: step.at + 1 }, now)
        else if (this.fits().length > 1) this.go({ k: 'fits' }, now)
        else this.after('photofit', now)
        break
      case 'fits': this.fitted(now); break
      case 'fitted': this.after('photofit', now); break
      case 'sketch': case 'caption':
        if (step.at + 1 < Math.min(WHISPERS, s.ring.length)) this.go({ k: step.k === 'sketch' ? 'caption' : 'sketch', at: step.at + 1 }, now)
        else this.nextCase(-1, now)
        break
      case 'case': this.close(step.at, now); break
      case 'cased': this.nextCase(step.at, now); break
      case 'line':
        if (step.at + 1 < s.ring.length * LAPS) this.go({ k: 'line', at: step.at + 1 }, now)
        else if (this.lines().length > 1) this.go({ k: 'blame' }, now)
        else this.after('oneline', now)
        break
      case 'blame': this.blame(now); break
      case 'blamed': this.after('oneline', now); break
      case 'doodle':
        s.posters = this.shuffle(this.gang.map((p) => p.id).filter((id) => s.arts[`e${id}`]))
        if (s.posters.length >= 3) this.go({ k: 'best' }, now)
        else this.after('evidence', now)
        break
      case 'vault':
        if (this.cracked()) for (const id of s.ring) this.award(id, POINTS.cracked)
        this.go({ k: 'vaulted', at: step.at }, now)
        break
      case 'vaulted':
        if (step.at + 1 < SAFES.length) this.lock(step.at + 1, now)
        else this.after('safe', now)
        break
      case 'loot': this.divide(step.at, now); break
      case 'looted':
        if (step.at + 1 < STAKES.length) this.go({ k: 'loot', at: step.at + 1 }, now)
        else this.after('loot', now)
        break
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
    } else if (round === 'forger') {
      s.asked = this.deal('forgeries', HUNTS)
      s.subjects = ids.slice(0, HUNTS)
      this.nextOf('cover', -1, now)
    } else if (round === 'disguise') {
      const looks = this.deal('disguises', ids.length)
      s.sitters = {}
      s.charges = {}
      ids.forEach((id, i) => { s.sitters[id] = ids[(i + 1) % ids.length]!; s.charges[id] = DISGUISES[looks[i]!]! })
      this.go({ k: 'mask' }, now)
    } else if (round === 'photofit') {
      s.ring = ids
      s.names = this.deal('suspects', ids.length).map((n) => SUSPECTS[n]!)
      this.go({ k: 'part', at: 0 }, now)
    } else if (round === 'rumour') {
      s.ring = ids
      // About whoever would otherwise be last to see it, or somebody who never touches it
      s.names = this.deal('rumours', ids.length).map((n, i) => RUMOURS[n]!.replace('@', this.name(ids.at(i - 1)!)))
      s.chains = ids.map(() => [])
      this.go({ k: 'sketch', at: 0 }, now)
    } else if (round === 'oneline') {
      const [scene] = this.deal('scenes', 1)
      s.asked = [scene!]
      s.names = [this.shuffle([...SCENES[scene!]!.things])[0]!]
      s.ring = ids
      // Never whoever goes first, who'd have nothing at all to go on
      s.subjects = [ids[1 + Math.floor(this.random() * (ids.length - 1))] ?? ids[0]!]
      this.go({ k: 'line', at: 0 }, now)
    } else if (round === 'evidence') {
      s.charges = {}
      s.arts.q = this.squiggle()
      this.go({ k: 'doodle' }, now)
    } else if (round === 'safe') {
      s.ring = ids
      this.lock(0, now)
    } else if (round === 'loot') {
      s.asked = this.deal('loot', STAKES.length)
      this.go({ k: 'loot', at: 0 }, now)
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
    if (sitter) sitter.face = String(artist)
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

  /** Inspector Crisp breaks a tie for first place, which even numbers of players get into a lot */
  private settle(votes: Record<number, number>, fewest = 1, weigh: (voter: number) => number = () => 1): Record<number, number> {
    const top = topOf(votes, fewest, weigh)
    return top.length > 1 ? { ...votes, [CRISP]: this.shuffle(top)[0]! } : votes
  }

  private line(at: number, now: number) {
    for (const pick of Object.values(this.s.votes)) this.player(pick)!.picked++
    const votes = this.settle(this.s.votes, 2)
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
    for (const [voter, pick] of pairs(this.settle(s.votes, 1, (voter) => (voter === subject ? 2 : 1)))) {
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

  /** Everyone's question first, then the odd one out's */
  private pair(at: number) { return (this.s.round === 'forger' ? FORGERIES : MOLES)[this.s.asked[at]!]! }
  /** Where the drawing somebody's adding to, or carrying on from, is kept */
  private part(fit: number, part: number) { return `p${fit}.${part}` }
  private fits() { return this.s.ring.map((_, i) => i).filter((i) => PARTS.some((_, part) => this.s.arts[this.part(i, part)])) }
  /** Who drew any of a photofit */
  private hands(fit: number) {
    const { ring, arts } = this.s
    return PARTS.flatMap((_, part) => (arts[this.part(fit, part)] ? [ring[(fit + part) % ring.length]!] : []))
  }

  /** With three players everyone drew part of everything, so this scores by agreeing as well as by drawing */
  private fitted(now: number) {
    const votes = this.settle(this.s.votes)
    const [top] = topOf(votes, 1)
    if (top !== undefined) {
      for (const [voter, pick] of pairs(votes)) if (pick === top) this.award(voter, POINTS.agreed)
      for (const artist of this.hands(top)) this.award(artist, POINTS.drewIt)
      this.eachPair(this.hands(top), (a, b) => this.bond(a, b, 0.5))
    }
    this.go({ k: 'fitted' }, now)
    this.s.votes = votes
  }

  /** Which rumour somebody has at this step. They move along by one each time. */
  private chainOf(id: number, at: number) {
    const { ring } = this.s
    const i = ring.indexOf(id)
    return i < 0 ? -1 : (i - at + ring.length) % ring.length
  }
  /** The last drawing or description in a rumour, skipping anybody who dropped out */
  private last(chain: number, what: 'art' | 'text'): string | null {
    return this.s.chains[chain]!.findLast((link) => link?.[what])?.[what] ?? null
  }
  private nextCase(from: number, now: number) {
    const { chains } = this.s
    const at = chains.findIndex((chain, i) => i > from && chain.filter(Boolean).length > 1)
    if (at < 0) this.after('rumour', now)
    else this.go({ k: 'case', at }, now)
  }
  private close(at: number, now: number) {
    const { s } = this
    for (const [voter, pick] of pairs(this.settle(s.votes))) {
      const link = s.chains[at]![pick]!
      link.voters.push(voter)
      this.award(link.who, POINTS.laugh)
      this.player(link.who)!.laughs++
      this.bond(voter, link.who, 0.5)
    }
    this.go({ k: 'cased', at }, now)
  }

  /** The lines of the shared drawing so far, each kept on its own */
  private lines() {
    const { arts, ring } = this.s
    return Array.from({ length: ring.length * LAPS }, (_, at) => `o${at}`).filter((name) => arts[name])
  }
  private blame(now: number) {
    const { votes, subjects, names, asked } = this.s
    const mole = subjects[0]!
    for (const [voter, pick] of pairs(votes)) {
      if (voter === mole) { if (SCENES[asked[0]!]!.things[pick] === names[0]) this.award(mole, POINTS.guessed) }
      else if (pick === mole) { this.award(voter, POINTS.rumbled); this.bond(voter, mole) }
      else { this.award(mole, POINTS.slippery); this.player(mole)!.fooled++; this.player(voter)!.duped++ }
    }
    this.go({ k: 'blamed' }, now)
    this.s.votes = votes
  }

  /** One wandering line for everyone to make something of */
  private squiggle(): Art {
    const between = (from: number, to: number) => Math.round(from + this.random() * (to - from))
    let x = between(300, 700), y = between(300, 700), turn = this.random() * Math.PI * 2
    const p = [x, y]
    for (let i = between(5, 8); i > 0; i--) {
      turn += (this.random() - 0.5) * 3.4
      const far = between(140, 300)
      // Turns back towards the middle instead of running along the edge
      if (Math.abs(x + Math.cos(turn) * far - 500) > 330) turn = Math.PI - turn
      if (Math.abs(y + Math.sin(turn) * far - 500) > 330) turn = -turn
      const inside = (n: number) => Math.round(Math.min(850, Math.max(150, n)))
      x = inside(x + Math.cos(turn) * far)
      y = inside(y + Math.sin(turn) * far)
      p.push(x, y)
    }
    return [{ c: 0, w: 1, p }]
  }

  /** Sets up a safe. Everyone has numbers to dial in, and somebody else is looking at them. */
  private lock(at: number, now: number) {
    const { s } = this
    s.names = [...this.shuffle([...SAFES[at]!])[0]!]
    s.dials = {}
    for (const id of s.ring) s.dials[id] = { codes: this.shuffle(s.names.map((_, i) => i)).slice(0, DIALS), set: 0, wrong: 0 }
    this.go({ k: 'vault', at }, now)
  }
  /** Who can see the number somebody needs. If they've gone, the next person along can. */
  private teller(id: number): number | null {
    const { ring, dials } = this.s
    const i = ring.indexOf(id), from = i + 1 + dials[id]!.set
    const others = ring.map((_, n) => ring[(from + n) % ring.length]!).filter((other) => other !== id)
    return others.find((other) => this.player(other)?.online) ?? null
  }
  private clues(id: number): Clue[] {
    const { ring, dials, names } = this.s
    return ring.flatMap((other) => {
      const p = this.player(other), dial = dials[other]!
      return p?.online && dial.set < DIALS && this.teller(other) === id ? [{ name: p.name, colour: COLOURS[p.colour]!, say: names[dial.codes[dial.set]!]! }] : []
    })
  }
  private cracked() {
    const { ring, dials } = this.s
    const here = ring.filter((id) => this.player(id)?.online)
    return here.length > 0 && here.every((id) => dials[id]!.set >= DIALS)
  }

  /** What everybody makes from a job. One thief takes the lot, but two or more get nothing, and leave it to the honest ones. */
  private haul(at: number): { who: number; steal: boolean; got: number }[] {
    const choices = pairs(this.s.votes).map(([who, pick]) => ({ who, steal: pick === STEAL }))
    const thieves = choices.filter((c) => c.steal).length
    const pot = this.pot(at), honest = Math.max(1, choices.length - thieves)
    return choices.map((c) => ({ ...c, got: c.steal ? (thieves === 1 ? pot : 0) : thieves === 1 ? 0 : Math.round(pot / honest / 10) * 10 }))
  }
  private pot(at: number) { return STAKES[at]! * this.gang.length }
  private divide(at: number, now: number) {
    const { votes } = this.s
    const haul = this.haul(at)
    for (const { who, steal, got } of haul) { this.award(who, got); if (steal) this.player(who)!.stole++ }
    if (!haul.some((h) => h.steal)) this.eachPair(haul.map((h) => h.who), (a, b) => this.bond(a, b, 0.25))
    this.go({ k: 'looted', at }, now)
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
    // Any two of a three nearly always agree, so the bonus is for matching somebody every single time
    for (const id of group) {
      const always = rows.every(({ answers }) => {
        const mine = answers.find((a) => a.who === id)!.said
        return mine !== null && answers.some((b) => b.who !== id && b.said === mine)
      })
      if (always) this.award(id, POINTS.perfect)
    }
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
        if (!s.arts[id]) return { k: 'draw', key: `${key}.art`, title: `Draw ${this.name(sitter)}`, note: '' }
        if (s.charges[id] === undefined) return { k: 'write', key: `${key}.charge`, title: `What is ${this.name(sitter)} wanted for?`, note: 'It goes on the poster, under your drawing.', hint: 'Eating my crisps', swap: false }
        return { k: 'wait', text: 'Handed in. The ink’s drying.' }
      }
      case 'best': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        if (s.round === 'evidence') return { k: 'pick', key, title: 'Which is the best find?', note: 'You can’t vote for your own.', options: s.posters.flatMap((a, i) => (a === id ? [] : [{ value: a, label: `${exhibit(i)}: ${s.charges[a] ?? UNNAMED}` }])) }
        const options = s.posters.filter((a) => a !== id).map((a) => ({ value: a, label: this.name(s.sitters[a]!), colour: COLOURS[this.player(s.sitters[a]!)?.colour ?? 0] }))
        return { k: 'pick', key, title: s.round === 'disguise' ? 'Whose disguise is the best?' : 'Whose poster is the best?', note: 'You can’t vote for the one you drew.', options }
      }
      case 'mask': {
        const sitter = s.sitters[id]
        if (sitter === undefined) break
        if (s.arts[`d${id}`]) return { k: 'wait', text: 'Their own mother wouldn’t know them.' }
        return { k: 'draw', key, title: `Disguise ${this.name(sitter)} as ${s.charges[id]}`, note: 'Draw on top of their mugshot.', under: this.artIds([this.player(sitter)?.face ?? null]) }
      }
      case 'line': {
        const mole = id === s.subjects[0], artist = s.ring[step.at % s.ring.length]!
        const { category } = SCENES[s.asked[0]!]!
        const secret = mole ? `You’re the only one who doesn’t know what it is. All you get is: ${category}. Blend in.` : `You’re all drawing ${s.names[0]}. One of you doesn’t know that.`
        if (id !== artist || s.arts[`o${step.at}`]) return { k: 'wait', text: secret }
        return { k: 'draw', key, title: mole ? 'Your line. Look confident.' : 'Your turn. Add one line.', note: secret, under: this.artIds(this.lines()), pen: INKS.length + p.colour }
      }
      case 'blame': {
        const mole = id === s.subjects[0]
        if (s.votes[id] !== undefined) return { k: 'wait', text: mole ? 'Now look as if you’re accusing somebody.' : 'Vote’s in.' }
        if (mole) return { k: 'pick', key, title: 'What were they all drawing?', note: 'You score for working it out, and for not being caught.', options: SCENES[s.asked[0]!]!.things.map((label, value) => ({ value, label })) }
        return {
          k: 'pick', key, title: 'Who had no idea what it was?', note: `It was ${s.names[0]}. Look for a line that doesn’t help.`,
          options: this.gang.filter((q) => q.id !== id && s.ring.includes(q.id)).map((q) => ({ value: q.id, label: q.name, colour: COLOURS[q.colour] })),
        }
      }
      case 'doodle':
        if (!s.arts[`e${id}`]) return { k: 'draw', key: `${key}.art`, title: 'What’s this going to be?', note: 'Everyone has the same squiggle. Turn it into something.', under: this.artIds(['q']) }
        if (s.charges[id] === undefined) return { k: 'write', key: `${key}.name`, title: 'What have you found?', note: 'It goes on the label.', hint: 'A badger on holiday', swap: false }
        return { k: 'wait', text: 'Bagged and labelled.' }
      case 'vault': {
        const mine = s.dials[id]
        if (!mine) break
        const clues = this.clues(id)
        if (mine.set >= DIALS) return { k: 'wait', text: clues.length ? 'You’re done. Somebody still needs you.' : 'You’re done. Shout encouragement.', clues }
        return {
          k: 'pick', key: `${key}.${mine.set}`, title: `Set your dial (${mine.set + 1} of ${DIALS})`, clues,
          note: mine.wrong ? `Not that one. That’s ${mine.wrong * WRONG / SECOND} seconds you’ve cost everybody.` : 'Somebody else can see what yours should be. Listen out.',
          options: s.names.map((label, value) => ({ value, label })),
        }
      }
      case 'loot':
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'It’s done. Keep smiling.' }
        return {
          k: 'pick', key, title: 'Share it or steal it?', note: 'Promise whatever you like first. Nobody sees what you pick until everyone has.',
          options: [{ value: SHARE, label: 'Share it', colour: COLOURS[3] }, { value: STEAL, label: 'Steal it', colour: COLOURS[0] }],
        }
      case 'part': {
        const fit = this.chainOf(id, step.at)
        if (fit < 0) break
        if (s.arts[this.part(fit, step.at)]) return { k: 'wait', text: 'Handed in. Somebody else gets the next bit.' }
        const above = step.at ? this.part(fit, step.at - 1) : null
        const last = step.at === PARTS.length - 1
        return {
          k: 'draw', key, strip: true, title: `Draw the ${PARTS[step.at]} of ${s.names[fit]}`, above: above && s.arts[above] ? this.artId(above) : null,
          note: `${above && s.arts[above] ? 'Carry on from the lines at the top.' : ''}${last ? '' : ` Go right down to the bottom edge, so the ${PARTS[step.at + 1]} can join on.`}`.trim(),
        }
      }
      case 'fits': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        return { k: 'pick', key, title: 'Who looks the guiltiest?', note: 'Score by picking the same one as everyone else.', options: this.fits().map((value) => ({ value, label: s.names[value]! })) }
      }
      case 'sketch': case 'caption': {
        const chain = this.chainOf(id, step.at)
        if (chain < 0) break
        if (s.chains[chain]![step.at]) return { k: 'wait', text: 'Passed on. It’s somebody else’s problem now.' }
        if (step.k === 'sketch') return { k: 'draw', key, title: `Draw this: ${this.last(chain, 'text') ?? s.names[chain]}`, note: 'No writing. The next person has to work out what it is.' }
        const art = this.last(chain, 'art')
        if (!art) return { k: 'wait', text: 'The trail’s gone cold. Nobody drew you anything.' }
        return { k: 'write', key, title: 'What’s going on here?', note: 'The next person only gets your words.', hint: 'Say what you see', swap: false, max: JOKE_LENGTH, art: this.artId(art)! }
      }
      case 'case': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const links = this.links(step.at)
        const options = links.flatMap(({ link, value }, i) => (link.who === id ? [] : [{ value, label: link.text ?? `Drawing ${links.slice(0, i + 1).filter((l) => l.link.art).length}` }]))
        if (options.length < 2) return { k: 'wait', text: 'The others are deciding. Look innocent.' }
        return { k: 'pick', key, title: 'What was the best bit?', note: 'You can’t vote for your own.', options }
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
        const mine = this.pair(step.at)[id === s.subjects[step.at] ? 1 : 0]
        if (s.round === 'forger') return { k: 'draw', key, title: `Draw ${mine}`, note: 'One of you has something different to draw, and it might be you.' }
        return { k: 'write', key, title: mine, note: 'One of you has a different question, and it might be you.', hint: 'Keep it short', swap: false }
      }
      case 'hunt': {
        if (s.votes[id] !== undefined) return { k: 'wait', text: 'Vote’s in.' }
        const mole = id === s.subjects[step.at], forger = s.round === 'forger'
        const named = (q: Player) => ({ value: q.id, label: q.name, colour: COLOURS[q.colour] })
        if (forger) return {
          k: 'pick', key, title: `Everyone was drawing ${this.pair(step.at)[0]}`,
          note: mole ? 'You weren’t. You’re the forger! Talk your way out of it, and blame somebody.' : 'Except one of you. Whose drawing is the forgery?',
          options: this.gang.filter((q) => q.id !== id).map(named),
        }
        return {
          k: 'pick', key, title: this.pair(step.at)[0],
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
      // The shared drawing takes one line, in your own colour
      if (!art || (hand.pen !== undefined && art.length !== 1)) return false
      const chain = step.k === 'sketch' || step.k === 'part' ? this.chainOf(id, step.at) : -1
      if (step.k === 'line') s.arts[`o${step.at}`] = [{ ...art[0]!, c: hand.pen!, w: 1 }]
      else if (step.k === 'doodle') s.arts[`e${id}`] = [...s.arts.q!, ...art]
      else if (step.k === 'mask') s.arts[`d${id}`] = [...(s.arts[this.player(s.sitters[id]!)?.face ?? ''] ?? []), ...art]
      else if (step.k === 'part') s.arts[this.part(chain, step.at)] = art
      else if (step.k === 'sketch') {
        const name = `r${chain}.${step.at}`
        s.arts[name] = art
        s.chains[chain]![step.at] = { who: id, art: name, text: null, voters: [] }
      } else if (step.k === 'cover') {
        s.arts[`f${step.at}.${id}`] = art
        s.written[id] = 'A drawing'
      } else s.arts[id] = art
      return true
    }
    if (hand.k === 'write') {
      const text = tidy(value, hand.max ?? ANSWER_LENGTH)
      if (!plain(text)) return false
      if (step.k === 'draw' || step.k === 'doodle') s.charges[id] = text
      else if (step.k === 'caption') s.chains[this.chainOf(id, step.at)]![step.at] = { who: id, art: null, text, voters: [] }
      else if (step.k === 'truths') s.truths[id]!.text = text
      else if (step.k === 'gag' || step.k === 'cover') s.written[id] = text
      else s.bluffs[id]![s.bluffFor[id]!.find((who) => s.bluffs[id]![who] === undefined)!] = text
      return true
    }
    if (typeof value !== 'number' || !hand.options.some((o) => o.value === value)) return false
    if (step.k === 'story') s.answers[id]!.push(value)
    else if (step.k === 'vault') {
      const mine = s.dials[id]!
      if (mine.codes[mine.set] === value) {
        const teller = this.teller(id)
        mine.set++
        this.award(id, POINTS.dial)
        if (teller !== null) { this.award(teller, POINTS.dial); this.bond(id, teller, 0.5) }
      } else {
        mine.wrong++
        if (s.endsAt !== null) s.endsAt -= WRONG
      }
    }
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

  artId(name: string | null) { return name === null ? null : `${this.s.game}.${name}` }

  private artIds(names: (string | null)[]) { return names.flatMap((name) => (name !== null && this.s.arts[name] ? [this.artId(name)!] : [])) }

  /** Drawings that aren't a secret any more, and any this person needs for what they're doing */
  gallery(id: number | null): { id: string; art: Art }[] {
    const { s } = this
    const { step } = s
    const names = new Set(s.players.map((p) => p.face))
    const all = (start: string) => { for (const name of Object.keys(s.arts)) if (name.startsWith(start)) names.add(name) }
    if (step.k === 'fits' || step.k === 'fitted') all('p')
    if (step.k === 'line' || step.k === 'blame' || step.k === 'blamed') all('o')
    if (step.k === 'doodle') names.add('q')
    if ((step.k === 'best' || step.k === 'bested') && s.round === 'evidence') all('e')
    if (step.k === 'case' || step.k === 'cased') all(`r${step.at}.`)
    if ((step.k === 'hunt' || step.k === 'caught') && s.round === 'forger') all(`f${step.at}.`)
    const chain = id !== null && (step.k === 'part' || step.k === 'caption') ? this.chainOf(id, step.at) : -1
    if (chain >= 0) names.add(step.k === 'caption' ? this.last(chain, 'art') : this.part(chain, (step as { at: number }).at - 1))
    return [...names].flatMap((name) => (name !== null && s.arts[name] ? [{ id: this.artId(name)!, art: s.arts[name] }] : []))
  }

  private links(chain: number) { return this.s.chains[chain]!.flatMap((link, value) => (link ? [{ link, value }] : [])) }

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
    const disguise = s.round === 'disguise'
    const poster = (artist: number) => (s.round === 'evidence' ? { art: this.artId(`e${artist}`)!, sitter: null, charge: s.charges[artist] ?? UNNAMED } : {
      art: this.artId(disguise ? `d${artist}` : String(artist))!, sitter: s.sitters[artist]!, charge: disguise ? `as ${s.charges[artist]}` : `for ${s.charges[artist] ?? 'refusing to say'}`,
    })
    switch (step.k) {
      case 'poster': return { k: 'poster', ...poster(s.posters[step.at]!), sitter: s.sitters[s.posters[step.at]!]! }
      case 'best': case 'bested': {
        const shown = step.k === 'bested'
        return {
          k: 'best', round: s.round, shown,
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
        const [question, other] = this.pair(step.at)
        const { round } = s
        const answers = this.gang.map((p) => {
          if (round !== 'forger') return { who: p.id, text: s.written[p.id] ?? null }
          const name = `f${step.at}.${p.id}`
          return { who: p.id, text: null, art: s.arts[name] ? this.artId(name) : null }
        })
        if (step.k === 'hunt') return { k: 'hunt', round, question, answers }
        return { k: 'caught', round, question, other, mole: s.subjects[step.at]!, answers, votes: pairs(s.votes).map(([by, pick]) => ({ by, pick })) }
      }
      case 'cover': return { k: 'cover', round: s.round }
      case 'part': return { k: 'part', part: step.at }
      case 'fits': case 'fitted': {
        const shown = step.k === 'fitted'
        return {
          k: 'fits', shown, top: shown ? topOf(s.votes, 1) : [],
          fits: this.fits().map((fit) => ({
            name: s.names[fit]!, parts: PARTS.map((_, part) => { const name = this.part(fit, part); return s.arts[name] ? this.artId(name) : null }),
            artists: shown ? this.hands(fit) : [], voters: shown ? pairs(s.votes).filter(([, pick]) => pick === fit).map(([by]) => by) : [],
          })),
        }
      }
      case 'sketch': case 'caption': return { k: 'whisper', drawing: step.k === 'sketch', n: step.at + 1, of: Math.min(WHISPERS, s.ring.length) }
      case 'case': case 'cased': {
        const shown = step.k === 'cased'
        return {
          k: 'case', shown, prompt: s.names[step.at]!, n: step.at + 1, of: s.chains.length,
          links: this.links(step.at).map(({ link }) => ({ who: shown ? link.who : null, art: this.artId(link.art), text: link.text, voters: link.voters })),
        }
      }
      case 'line': case 'blame': case 'blamed': {
        const { category, things } = SCENES[s.asked[0]!]!
        const mole = s.subjects[0]!, votes = pairs(s.votes)
        return {
          k: 'line', category, lines: this.artIds(this.lines()), of: s.ring.length * LAPS,
          turn: step.k === 'line' ? s.ring[step.at % s.ring.length]! : null, n: step.k === 'line' ? step.at + 1 : s.ring.length * LAPS,
          shown: step.k === 'blamed' ? { mole, thing: s.names[0]!, guess: things[s.votes[mole] ?? -1] ?? null, votes: votes.filter(([by]) => by !== mole).map(([by, pick]) => ({ by, pick })) } : null,
        }
      }
      case 'doodle': return { k: 'doodle', art: this.artId('q')! }
      case 'vault': case 'vaulted': return {
        k: 'vault', n: step.at + 1, of: SAFES.length, each: DIALS, open: step.k === 'vaulted' ? this.cracked() : null,
        dials: s.ring.map((who) => ({ who, set: s.dials[who]!.set })), wrong: s.ring.reduce((n, who) => n + s.dials[who]!.wrong, 0),
      }
      case 'loot': case 'looted': {
        const shown = step.k === 'looted'
        return { k: 'loot', what: LOOT[s.asked[step.at]!]!, pot: this.pot(step.at), n: step.at + 1, of: STAKES.length, shown, choices: shown ? this.haul(step.at) : [] }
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
      case 'intro': return { k: 'intro', round: step.round, n: s.plan.indexOf(step.round) + 1, of: s.plan.length }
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
    const most = (of: 'fooled' | 'duped' | 'picked' | 'laughs' | 'stole', title: string, why: (n: number) => string) => {
      const best = [...this.gang].sort((a, b) => b[of] - a[of])[0]
      return best && best[of] > 1 ? [{ title, who: best.id, why: why(best[of]) }] : []
    }
    return [
      ...most('fooled', 'Smoothest liar', (n) => `Fooled friends ${n} times`),
      ...most('laughs', 'Class clown', (n) => `Won ${n} votes for being funny`),
      ...most('duped', 'Believes anything', (n) => `Fell for ${n} lies`),
      ...most('picked', 'The usual suspect', (n) => `Picked out ${n} times in the line-up`),
      ...most('stole', 'Light-fingered', (n) => `Stole from friends ${n} times`),
    ]
  }

  // ---- Odds and ends ----

  private award(id: number, points: number) { const p = this.player(id); if (p) p.score += points }
  private bond(a: number, b: number, n = 1) { if (a !== b && a !== CRISP && b !== CRISP) this.s.bonds[bondKey(a, b)] = (this.s.bonds[bondKey(a, b)] ?? 0) + n }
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
    const adult = onlyAdult || !clean ? count : this.s.settings.adult && kind !== 'deeds' && size > clean ? Math.floor(count / 2 + this.random()) : 0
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

const UNNAMED = 'Nobody knows what it is'
/** Exhibits go by letter */
const exhibit = (i: number) => String.fromCharCode(65 + i)

const pairs = (votes: Record<number, number>): [number, number][] => Object.entries(votes).map(([by, pick]) => [Number(by), pick])

/** Whoever got the most votes, if they got enough of them */
function topOf(votes: Record<number, number>, fewest = 2, weigh: (voter: number) => number = () => 1): number[] {
  const counts = new Map<number, number>()
  for (const [voter, pick] of pairs(votes)) counts.set(pick, (counts.get(pick) ?? 0) + weigh(voter))
  const most = Math.max(0, ...counts.values())
  return most < fewest ? [] : [...counts].filter(([, n]) => n === most).map(([id]) => id)
}
