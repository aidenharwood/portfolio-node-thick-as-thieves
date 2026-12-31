import { ART_NUMBERS, INKS, NIBS, OVERLAP, PAINTS, STRIP, type Art, type Stroke } from '../game/types.ts'
import { lines, strokePath } from './art.ts'
import { el, svg } from './dom.ts'

const INK_NAMES = ['Black', 'Red', 'Blue', 'Green', 'Yellow', 'Brown', 'Tan', 'Peach', 'Grey', 'White']
const NIB_NAMES = ['Thin', 'Medium', 'Thick']

/** Somewhere to draw with a finger, a pen or a mouse */
export class Pad {
  readonly node: HTMLElement
  readonly art: Art = []
  private colour = 0
  private nib = 1
  private readonly paper: SVGSVGElement
  private readonly layer: Element
  private readonly height: number
  private numbers = 0
  private readonly pen: number | undefined

  /** `under` is what's already there. With a `pen` there's only one line to draw, so another go replaces it. A strip is a third of a photofit, and `above` is the one it joins on to. */
  constructor({ under, pen, above, strip }: { under?: string[]; pen?: number; above?: string | null; strip?: boolean } = {}) {
    this.height = strip ? STRIP : 1000
    this.pen = pen
    const before = under ? `<g>${under.map(lines).join('')}</g>` : above ? `<g opacity=".55" transform="translate(0 ${OVERLAP - STRIP})">${lines(above)}</g>` : ''
    this.paper = svg(`0 0 1000 ${this.height}`, `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${before}<g></g></g>`, strip ? 'pad strip' : 'pad')
    this.layer = this.paper.firstElementChild!.lastElementChild!
    if (pen !== undefined) {
      this.node = el('div', 'easel', this.paper as unknown as HTMLElement)
      this.listen()
      return
    }
    const choice = (group: string, i: number, name: string, picked: boolean, look: HTMLElement, choose: () => void) => {
      const input = el('input', { type: 'radio', checked: picked })
      input.name = group
      input.setAttribute('aria-label', name)
      input.addEventListener('change', choose)
      look.style.setProperty('--i', String(i))
      return el('label', {}, input, look)
    }
    const inks = el('div', 'inks', ...INKS.map((ink, i) => {
      const look = el('i')
      look.style.background = ink
      return choice('ink', i, INK_NAMES[i]!, i === 0, look, () => { this.colour = i })
    }))
    const nibs = el('div', 'nibs', ...NIBS.map((_, i) => choice('nib', i, NIB_NAMES[i]!, i === 1, el('i'), () => { this.nib = i })))
    const undo = el('button', { type: 'button', onclick: () => this.undo() }, 'Undo')
    this.node = el('div', 'easel', this.paper as unknown as HTMLElement, inks, el('div', 'tools', nibs, undo))
    this.listen()
  }

  private undo() {
    const gone = this.art.pop()
    if (gone) this.numbers -= gone.p.length
    this.layer.lastElementChild?.remove()
  }

  private listen() {
    const { paper } = this
    let stroke: Stroke | null = null
    let line: SVGPathElement | null = null
    let finger = -1
    const add = (e: PointerEvent) => {
      if (!stroke || this.numbers >= ART_NUMBERS - 2) return
      const box = paper.getBoundingClientRect()
      const at = (v: number, most: number) => Math.round(Math.min(most, Math.max(0, v * most)))
      const x = at((e.clientX - box.left) / box.width, 1000), y = at((e.clientY - box.top) / box.height, this.height)
      const { p } = stroke
      // Skips points too close to matter, which keeps drawings small enough to send
      if (p.length && Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < 7) return
      p.push(x, y)
      this.numbers += 2
    }
    paper.addEventListener('pointerdown', (e) => {
      if (stroke || e.button !== 0) return
      if (this.pen !== undefined) this.undo()
      if (this.numbers >= ART_NUMBERS - 2) return
      e.preventDefault()
      finger = e.pointerId
      paper.setPointerCapture(finger)
      stroke = { c: this.colour, w: this.nib, p: [] }
      add(e)
      this.art.push(stroke)
      line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      line.setAttribute('stroke', PAINTS[this.pen ?? this.colour]!)
      line.setAttribute('stroke-width', String(NIBS[this.nib]))
      line.setAttribute('d', strokePath(stroke))
      this.layer.append(line)
    })
    paper.addEventListener('pointermove', (e) => {
      if (!stroke || e.pointerId !== finger) return
      for (const point of e.getCoalescedEvents?.() ?? [e]) add(point)
      line!.setAttribute('d', strokePath(stroke))
    })
    const lift = (e: PointerEvent) => { if (e.pointerId === finger) { stroke = null; line = null; finger = -1 } }
    paper.addEventListener('pointerup', lift)
    paper.addEventListener('pointercancel', lift)
  }
}
