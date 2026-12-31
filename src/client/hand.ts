import { ANSWER_LENGTH, LENGTHS, type Clue, type Hand, type Length, type Options, type ToHost } from '../game/types.ts'
import { drawing } from './art.ts'
import { el } from './dom.ts'
import { Pad } from './draw.ts'

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']

/** One player's own controls */
export class HandView {
  private shown = ''
  /** Hands in whatever's there when time runs out */
  private draft: (() => void) | null = null
  private deadline = 0
  private readonly root: HTMLElement
  private readonly send: (m: ToHost) => void

  constructor(root: HTMLElement, send: (m: ToHost) => void) {
    this.root = root
    this.send = send
  }

  clear() { this.shown = ''; this.draft = null; clearTimeout(this.deadline); this.root.replaceChildren() }

  update(hand: Hand, left: number | null, settings: Options) {
    clearTimeout(this.deadline)
    if (left !== null) this.deadline = window.setTimeout(() => this.draft?.(), Math.max(0, left - 700))
    const key = JSON.stringify([hand, hand.k === 'lobby' || hand.k === 'end' ? settings : 0])
    if (key === this.shown) return
    this.shown = key
    this.draft = null
    this.root.replaceChildren(...this.build(hand, settings))
    this.root.scrollTop = 0
  }

  private build(hand: Hand, settings: Options): HTMLElement[] {
    const { send } = this
    switch (hand.k) {
      case 'wait': return [...tips(hand.clues), el('p', 'waiting', hand.text)]
      case 'lobby': {
        if (!hand.lead) return [
          el('p', 'waiting', 'You’re in. Waiting for the first person who joined to start.'),
          ...(settings.adult ? [el('p', 'warning', 'Adult rounds are on, so this game is for over-18s.')] : []),
        ]
        return [el('div', 'paper', ...starter(hand.enough, settings, (what, to) => send({ t: 'set', what, to }), () => send({ t: 'start' }), 'Everyone’s here'))]
      }
      case 'draw': {
        const pad = new Pad(hand)
        const hand_in = () => { if (pad.art.length) { this.draft = null; send({ t: 'do', key: hand.key, value: pad.art }) } }
        this.draft = hand_in
        return [el('h2', '', hand.title), ...(hand.note ? [el('p', '', hand.note)] : []), pad.node, el('button', { className: 'main', type: 'button', onclick: hand_in }, 'Hand it in')]
      }
      case 'write': {
        const box = el('input', { type: 'text', maxLength: hand.max ?? ANSWER_LENGTH, placeholder: hand.hint })
        box.setAttribute('aria-label', hand.title)
        box.setAttribute('enterkeyhint', 'done')
        box.setAttribute('autocomplete', 'off')
        const hand_in = () => { if (box.value.trim()) send({ t: 'do', key: hand.key, value: box.value }) }
        this.draft = hand_in
        const form = el('form', 'paper', hand.art ? (drawing(hand.art) as unknown as HTMLElement) : null, el('h2', '', hand.title), el('p', '', hand.note), box, el('button', { className: 'main', type: 'submit' }, 'Hand it in'))
        if (hand.swap) form.append(el('button', { type: 'button', onclick: () => send({ t: 'swap', key: hand.key }) }, 'Ask me something else'))
        form.addEventListener('submit', (e) => { e.preventDefault(); hand_in() })
        setTimeout(() => box.focus({ preventScroll: true }), 50)
        return [form]
      }
      case 'pick':
        return [...tips(hand.clues), el('h2', '', hand.title), el('p', '', hand.note), el('div', hand.clues ? 'picks dial' : 'picks', ...hand.options.map((o) => {
          const button = el('button', { type: 'button', onclick: () => send({ t: 'do', key: hand.key, value: o.value }) }, o.label)
          if (o.colour) button.style.setProperty('--c', o.colour)
          else button.className = 'statement'
          return button
        }))]
      case 'end': {
        const card = el('div', 'paper keepsake')
        if (hand.face) card.append(drawing(hand.face))
        card.append(el('h2', '', hand.place === 1 ? 'You got away with it' : `You came ${ORDINALS[hand.place]} of ${hand.of}`))
        if (hand.knows) card.append(el('p', '', `${hand.knows} is the one who knows you best.`))
        if (hand.lead) card.append(...starter(true, settings, (what, to) => send({ t: 'set', what, to }), () => send({ t: 'again' }), 'Play again'))
        return [card]
      }
    }
  }
}

/** What this person has to shout out for somebody else */
const tips = (clues: Clue[] = []) => clues.map(({ name, colour, say }) => {
  const node = el('p', 'tip', `Tell ${name}: `, el('b', '', say))
  node.style.setProperty('--c', colour)
  return node
})

const LENGTH_NAMES: Record<Length, [string, string]> = { short: ['Short', '10 mins'], medium: ['Medium', '15 mins'], long: ['Long', '25 mins'] }

/** The button that starts a game, and the choices that go with it */
export function starter(enough: boolean, settings: Options, set: (what: keyof Options, to: boolean | Length) => void, start: () => void, label: string): HTMLElement[] {
  const tick = (what: Exclude<keyof Options, 'length'>, text: string, note: string) => {
    const box = el('input', { type: 'checkbox', checked: settings[what] })
    box.addEventListener('change', () => set(what, box.checked))
    return el('label', 'tick', box, el('span', '', text, note ? el('small', '', note) : null))
  }
  const lengths = el('fieldset', 'lengths', el('legend', '', 'How long a game?'), ...(Object.keys(LENGTHS) as Length[]).map((length) => {
    const [name, time] = LENGTH_NAMES[length]
    const input = el('input', { type: 'radio', checked: settings.length === length })
    input.name = 'length'
    input.addEventListener('change', () => set('length', length))
    return el('label', '', input, el('span', '', name, el('small', '', time)))
  }))
  return [
    el('button', { className: 'main', type: 'button', disabled: !enough, onclick: start }, enough ? label : 'You need at least 3 players'),
    lengths,
    tick('adult', 'Adult rounds (18+)', 'Ruder rounds, and ruder questions'),
    tick('slow', 'Twice as long to answer', ''),
    // Too late to matter once everybody's in
    ...(label === 'Play again' ? [] : [tick('near', 'Show to people nearby', 'Anyone on your internet connection can join')]),
  ]
}
