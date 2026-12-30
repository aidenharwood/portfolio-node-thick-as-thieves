import { ANSWER_LENGTH, type Hand, type ToHost } from '../game/types.ts'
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

  update(hand: Hand, left: number | null, slow: boolean) {
    clearTimeout(this.deadline)
    if (left !== null) this.deadline = window.setTimeout(() => this.draft?.(), Math.max(0, left - 700))
    const key = JSON.stringify([hand, hand.k === 'lobby' || hand.k === 'end' ? slow : 0])
    if (key === this.shown) return
    this.shown = key
    this.draft = null
    this.root.replaceChildren(...this.build(hand, slow))
    this.root.scrollTop = 0
  }

  private build(hand: Hand, slow: boolean): HTMLElement[] {
    const { send } = this
    switch (hand.k) {
      case 'wait': return [el('p', 'waiting', hand.text)]
      case 'lobby': {
        if (!hand.lead) return [el('p', 'waiting', 'You’re in. Waiting for the first person who joined to start.')]
        return [el('div', 'paper', ...starter(hand.enough, slow, (on) => send({ t: 'slow', on }), () => send({ t: 'start' }), 'Everyone’s here'))]
      }
      case 'draw': {
        const pad = new Pad()
        const hand_in = () => { if (pad.art.length) { this.draft = null; send({ t: 'do', key: hand.key, value: pad.art }) } }
        this.draft = hand_in
        return [el('h2', '', `Draw ${hand.sitter}`), pad.node, el('button', { className: 'main', type: 'button', onclick: hand_in }, 'Hand it in')]
      }
      case 'write': {
        const box = el('input', { type: 'text', maxLength: ANSWER_LENGTH, placeholder: hand.hint })
        box.setAttribute('aria-label', hand.title)
        box.setAttribute('enterkeyhint', 'done')
        box.setAttribute('autocomplete', 'off')
        const hand_in = () => { if (box.value.trim()) send({ t: 'do', key: hand.key, value: box.value }) }
        this.draft = hand_in
        const form = el('form', 'paper', el('h2', '', hand.title), el('p', '', hand.note), box, el('button', { className: 'main', type: 'submit' }, 'Hand it in'))
        if (hand.swap) form.append(el('button', { type: 'button', onclick: () => send({ t: 'swap', key: hand.key }) }, 'Ask me something else'))
        form.addEventListener('submit', (e) => { e.preventDefault(); hand_in() })
        setTimeout(() => box.focus({ preventScroll: true }), 50)
        return [form]
      }
      case 'pick':
        return [el('h2', '', hand.title), el('p', '', hand.note), el('div', 'picks', ...hand.options.map((o) => {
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
        if (hand.lead) card.append(...starter(true, slow, (on) => send({ t: 'slow', on }), () => send({ t: 'again' }), 'Play again'))
        return [card]
      }
    }
  }
}

/** The button that starts a game, and the one choice that goes with it */
export function starter(enough: boolean, slow: boolean, setSlow: (on: boolean) => void, start: () => void, label: string): HTMLElement[] {
  const box = el('input', { type: 'checkbox', checked: slow })
  box.addEventListener('change', () => setSlow(box.checked))
  return [
    el('button', { className: 'main', type: 'button', disabled: !enough, onclick: start }, enough ? label : 'You need at least 3 players'),
    el('label', 'tick', box, 'Take our time (twice as long to answer)'),
  ]
}
