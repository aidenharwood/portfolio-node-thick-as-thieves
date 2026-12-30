/** One line of a drawing: a colour and width by index, then x, y, x, y… from 0 to 1000 */
export interface Stroke { c: number; w: number; p: number[] }
export type Art = Stroke[]

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 8
export const NAME_LENGTH = 12
export const ANSWER_LENGTH = 48
export const ART_NUMBERS = 8000

export const COLOURS = ['#e5322d', '#1f6fd6', '#f2a900', '#16845b', '#8a45c9', '#ef6c1a', '#d63b8c', '#0b8f9c'] as const
/** What a drawing can be drawn with */
export const INKS = ['#1b2340', '#e5322d', '#1f6fd6', '#16845b', '#ffd21f', '#7a4320', '#c98a5b', '#f3c7a3', '#8b93a6', '#ffffff'] as const
export const NIBS = [10, 26, 70] as const

export type Round = 'mugshots' | 'statements' | 'lineup' | 'story'
export const ROUNDS: readonly Round[] = ['mugshots', 'statements', 'lineup', 'story']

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
export interface StoryRow { question: string; answers: { who: number; said: number | null }[]; match: boolean }
export interface Bond { a: number; b: number; n: number }

/** What anybody may see: the big screen */
export type Scene =
  | { k: 'lobby' }
  | { k: 'intro'; round: Round }
  | { k: 'draw' }
  | { k: 'poster'; art: string; sitter: number; charge: string }
  | { k: 'best'; posters: { art: string; sitter: number; charge: string; artist: number; voters: number[] }[]; shown: boolean }
  | { k: 'truths' }
  | { k: 'bluffs' }
  | { k: 'statement'; suspect: number; question: string; options: string[] }
  | { k: 'revealed'; suspect: number; question: string; options: Statement[]; knew: number[] }
  | { k: 'lineup'; question: string; n: number; of: number; votes: { by: number; pick: number }[]; top: number[]; shown: boolean }
  | { k: 'story'; groups: number[][] }
  | { k: 'told'; group: number[]; rows: StoryRow[]; matches: number }
  | { k: 'end'; ranking: number[]; bonds: Bond[]; closest: Bond | null; awards: { title: string; who: number; why: string }[] }

export interface Show {
  /** Changes whenever the screen has something new on it */
  key: string
  code: string
  slow: boolean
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
  | { k: 'wait'; text: string }
  | { k: 'lobby'; lead: boolean; enough: boolean }
  | { k: 'draw'; key: string; sitter: string }
  | { k: 'write'; key: string; title: string; note: string; hint: string; swap: boolean }
  | { k: 'pick'; key: string; title: string; note: string; options: { value: number; label: string; colour?: string }[] }
  | { k: 'end'; lead: boolean; place: number; of: number; knows: string | null; face: string | null }

export type ToHost =
  | { t: 'hello'; key: string; name: string }
  | { t: 'do'; key: string; value: string | number | Art }
  | { t: 'swap'; key: string }
  | { t: 'start' } | { t: 'again' } | { t: 'hurry' } | { t: 'bye' } | { t: 'ping' }
  | { t: 'slow'; on: boolean }

export type ToGuest =
  | { t: 'view'; you: number; telly: boolean; show: Show; hand: Hand }
  | { t: 'art'; id: string; art: Art }
  | { t: 'no'; text: string }
  /** Asks for another hello, after a refresh made the host forget which connection is whose */
  | { t: 'who' }
  | { t: 'ping' }
