/** One line of a drawing: a colour and width by index, then x, y, x, y… from 0 to 1000 */
export interface Stroke { c: number; w: number; p: number[] }
export type Art = Stroke[]

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 8
export const NAME_LENGTH = 12
export const ANSWER_LENGTH = 48
/** Excuses need more room than facts */
export const JOKE_LENGTH = 80
export const ART_NUMBERS = 8000

export const COLOURS = ['#e5322d', '#1f6fd6', '#f2a900', '#16845b', '#8a45c9', '#ef6c1a', '#d63b8c', '#0b8f9c'] as const
/** What a drawing can be drawn with */
export const INKS = ['#1b2340', '#e5322d', '#1f6fd6', '#16845b', '#ffd21f', '#7a4320', '#c98a5b', '#f3c7a3', '#8b93a6', '#ffffff'] as const
/** Every colour a drawing can have in it. In the shared drawing, each line is its artist's own colour. */
export const PAINTS: readonly string[] = [...INKS, ...COLOURS]
export const NIBS = [10, 26, 70] as const
/** A photofit is three strips, each drawn over the bottom edge of the one above */
export const STRIP = 600
export const OVERLAP = 60
/** Stands in for a player's number when Inspector Crisp breaks a tie */
export const CRISP = -1

/** Every game opens with mugshots, which gives everyone a face, and closes with story, which pairs up strangers */
export const TALK = ['statements', 'lineup', 'alibis', 'mole', 'ownup', 'safe', 'loot'] as const
/** The ones with drawing in */
export const SKETCH = ['photofit', 'rumour', 'forger', 'disguise', 'oneline', 'evidence'] as const
export const MIDDLE = [...TALK, ...SKETCH] as const
/** Only with adult rounds on */
export const ADULT = ['never', 'hearts'] as const
export type Round = 'mugshots' | 'story' | (typeof MIDDLE)[number] | (typeof ADULT)[number]

/** How many rounds come between the mugshots and the story */
export const LENGTHS = { short: 2, medium: 4, long: 8 } as const
export type Length = keyof typeof LENGTHS

/** What the lead can switch on and off before a game */
export interface Options {
  /** Twice as long to answer */
  slow: boolean
  adult: boolean
  length: Length
  /** Listed for other people on the same internet connection */
  near: boolean
}

export interface PublicPlayer {
  id: number
  name: string
  colour: string
  score: number
  online: boolean
  /** False for somebody who turned up part way through and is waiting for the next game */
  playing: boolean
  /** Has nothing left to do in this step */
  done: boolean
  /** The drawing that is now their face */
  face: string | null
}

export interface Statement { text: string; by: number[]; truth: boolean; voters: number[] }
export interface Joke { text: string; by: number[]; voters: number[] }
export interface StoryRow { question: string; answers: { who: number; said: number | null }[]; match: boolean }
/** One step of a rumour: a drawing or a description. `who` is null until it's been voted on. */
export interface Link { who: number | null; art: string | null; text: string | null; voters: number[] }
/** Something only you can see, that somebody else needs */
export interface Clue { name: string; colour: string; say: string }
export interface Bond { a: number; b: number; n: number }

/** `art` is there if the answers were drawings */
export interface Answer { who: number; text: string | null; art?: string | null }

/** What anybody may see: the big screen */
export type Scene =
  | { k: 'lobby' }
  | { k: 'intro'; round: Round; n: number; of: number }
  | { k: 'draw' }
  | { k: 'poster'; art: string; sitter: number; charge: string }
  | { k: 'mask' }
  | { k: 'best'; round: Round; posters: { art: string; /** Null if it isn't of anybody */ sitter: number | null; charge: string; artist: number; voters: number[] }[]; shown: boolean }
  | { k: 'truths' }
  | { k: 'bluffs' }
  | { k: 'statement'; suspect: number; question: string; options: string[] }
  | { k: 'revealed'; suspect: number; question: string; options: Statement[]; knew: number[] }
  | { k: 'lineup'; question: string; n: number; of: number; votes: { by: number; pick: number }[]; top: number[]; shown: boolean }
  /** Everybody's writing something funny. `subject` is who it's about, if it's about one of them. */
  | { k: 'gag'; round: Round; question: string; subject: number | null }
  | { k: 'judge'; round: Round; question: string; options: string[] }
  | { k: 'judged'; round: Round; question: string; options: Joke[]; subject: number | null }
  /** Only ever says how many owned up, and never who */
  | { k: 'own'; round: Round; question: string; n: number; of: number }
  | { k: 'owned'; round: Round; question: string; count: number; of: number; guesses: { who: number; guess: number }[] }
  | { k: 'cover'; round: Round }
  | { k: 'hunt'; round: Round; question: string; answers: Answer[] }
  | { k: 'caught'; round: Round; question: string; other: string; mole: number; answers: Answer[]; votes: { by: number; pick: number }[] }
  | { k: 'part'; part: number }
  | { k: 'fits'; shown: boolean; top: number[]; fits: { name: string; parts: (string | null)[]; artists: number[]; voters: number[] }[] }
  | { k: 'whisper'; drawing: boolean; n: number; of: number }
  | { k: 'case'; shown: boolean; prompt: string; n: number; of: number; links: Link[] }
  /** The shared drawing, a line at a time. `turn` is null once it's finished and everyone's voting. */
  | { k: 'line'; category: string; lines: string[]; turn: number | null; n: number; of: number; shown: { mole: number; thing: string; guess: string | null; votes: { by: number; pick: number }[] } | null }
  | { k: 'doodle'; art: string }
  /** `open` is null while they're still at it */
  | { k: 'vault'; n: number; of: number; dials: { who: number; set: number }[]; each: number; wrong: number; open: boolean | null }
  | { k: 'loot'; what: string; pot: number; n: number; of: number; shown: boolean; choices: { who: number; steal: boolean; got: number }[] }
  | { k: 'story'; groups: number[][] }
  | { k: 'told'; group: number[]; rows: StoryRow[]; matches: number }
  | { k: 'end'; ranking: number[]; bonds: Bond[]; closest: Bond | null; awards: { title: string; who: number; why: string }[] }

export interface Show {
  /** Changes whenever the screen has something new on it */
  key: string
  code: string
  settings: Options
  players: PublicPlayer[]
  scene: Scene
  /** Milliseconds until the step ends, from when this was sent. Null if it waits for somebody. */
  left: number | null
  total: number
  /** Whether time is running for answers, rather than for reading */
  answering: boolean
}

/** What one person's own screen asks of them */
export type Hand =
  | { k: 'wait'; text: string; clues?: Clue[] }
  | { k: 'lobby'; lead: boolean; enough: boolean }
  /** `under` is what's already there. With a `pen`, there's one line to draw, in that colour. `above` is a strip to carry on from */
  | { k: 'draw'; key: string; title: string; note: string; under?: string[]; pen?: number; above?: string | null; strip?: boolean }
  | { k: 'write'; key: string; title: string; note: string; hint: string; swap: boolean; max?: number; art?: string }
  | { k: 'pick'; key: string; title: string; note: string; options: { value: number; label: string; colour?: string }[]; clues?: Clue[] }
  | { k: 'end'; lead: boolean; place: number; of: number; knows: string | null; face: string | null }

export type ToHost =
  | { t: 'hello'; key: string; name: string }
  | { t: 'do'; key: string; value: string | number | Art }
  | { t: 'swap'; key: string }
  | { t: 'start' } | { t: 'again' } | { t: 'hurry' } | { t: 'bye' } | { t: 'ping' }
  | { t: 'set'; what: keyof Options; to: boolean | Length }

export type ToGuest =
  | { t: 'view'; you: number; telly: boolean; show: Show; hand: Hand }
  | { t: 'art'; id: string; art: Art }
  | { t: 'no'; text: string }
  /** Asks for another hello, after a refresh made the host forget which connection is whose */
  | { t: 'who' }
  | { t: 'ping' }
