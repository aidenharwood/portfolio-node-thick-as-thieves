import { NIBS, OVERLAP, PAINTS, STRIP, type Art, type Stroke } from '../game/types.ts'
import { svg } from './dom.ts'

/** Drawings we've been sent, by id */
export const gallery = new Map<string, Art>()

export function strokePath({ p }: Stroke): string {
  if (p.length === 2) return `M${p[0]} ${p[1]}l.1 0`
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i]! + p[i + 2]!) / 2} ${(p[i + 1]! + p[i + 3]!) / 2}`
  return `${d}L${p.at(-2)} ${p.at(-1)}`
}
const strokes = (art: Art) => art.map((s) => `<path d="${strokePath(s)}" stroke="${PAINTS[s.c]}" stroke-width="${NIBS[s.w]}"/>`).join('')

/** One drawing, or several on the same bit of paper */
export const drawing = (...ids: string[]) =>
  svg('0 0 1000 1000', `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${ids.map(lines).join('')}</g>`, 'drawing')

/** The lines of a drawing, to go inside another picture */
export const lines = (id: string) => strokes(gallery.get(id) ?? [])

/** Three strips, one above another. Each was drawn over the last bit of the one before, so the lines meet. */
export const photofit = (parts: (string | null)[]) =>
  svg(`0 0 1000 ${STRIP * parts.length - OVERLAP * (parts.length - 1)}`, `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${parts.map((id, i) => (id ? `<g transform="translate(0 ${i * (STRIP - OVERLAP)})">${lines(id)}</g>` : '')).join('')}</g>`, 'drawing photofit')

const INK = '#1b2340'

/** Somebody in the line-up. Their face is a masked nobody until a friend has drawn them. */
export function figure(colour: string, name: string, face: string | null): SVGSVGElement {
  const stripes = [98, 114, 130, 146].map((y) => `<rect x="22" y="${y}" width="76" height="8" fill="${colour}"/>`).join('')
  const art = face ? gallery.get(face) : undefined
  const head = art
    ? `<g transform="rotate(-3 60 44)"><rect x="19" y="4" width="82" height="82" rx="2" fill="#fff"/><svg x="21" y="6" width="78" height="78" viewBox="0 0 1000 1000"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${strokes(art)}</g></svg><rect x="46" y="-1" width="28" height="11" fill="#ffd21f" opacity=".85" transform="rotate(4 60 4)"/></g>`
    : `<circle cx="60" cy="48" r="33" fill="#fff"/><path d="M30 34q1-24 30-24t30 24q-30-9-60 0z" fill="${colour}"/><path d="M27 41q33-9 66 0v11q-14 9-27 1l-6-4-6 4q-13 8-27-1z" fill="${INK}"/><circle cx="46" cy="47" r="5.5" fill="#fff"/><circle cx="74" cy="47" r="5.5" fill="#fff"/><circle class="eye" cx="47" cy="47" r="2.6" fill="${INK}"/><circle class="eye" cx="73" cy="47" r="2.6" fill="${INK}"/><path d="M52 67q8 5 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
  const node = svg('0 0 120 216', `
    <rect x="36" y="160" width="20" height="44" fill="${INK}"/><rect x="64" y="160" width="20" height="44" fill="${INK}"/>
    <path d="M28 212q0-12 14-12h14v12zM92 212q0-12-14-12H64v12z" fill="#fff"/>
    <rect x="22" y="84" width="76" height="82" rx="20" fill="#fff"/><g clip-path="inset(0 round 20px)">${stripes}</g>
    <path d="M24 100q-16 14-4 34M96 100q16 14 4 34" fill="none" stroke="${colour}" stroke-width="13" stroke-linecap="round"/>
    ${head}
    <rect x="6" y="117" width="108" height="32" rx="3" fill="${INK}"/><circle cx="8" cy="136" r="7" fill="#fff"/><circle cx="112" cy="136" r="7" fill="#fff"/>
    <text x="60" y="140" text-anchor="middle" fill="#fff" class="board"></text>`, 'figure')
  const board = node.querySelector<SVGTextElement>('.board')!
  board.textContent = name
  // Long names still have to fit on the board
  board.setAttribute('font-size', String(Math.min(23, 190 / Math.max(1, [...name].length))))
  return node
}

/** Detective Inspector Crisp, who has seen it all before */
export const inspector = () => svg('0 0 170 240', `
  <path d="M22 240l10-92q4-26 34-30h38q30 4 34 30l10 92z" fill="#c99a5b"/><path d="M66 118l19 42 19-42z" fill="#fff"/><path d="M80 128h10l5 46-10 12-10-12z" fill="#e5322d"/>
  <path d="M58 118l27 50-22 16-20-52zM112 118l-27 50 22 16 20-52z" fill="#b0803f"/>
  <path d="M38 66q-4-52 47-54 51 2 47 54l4 38q-20 8-26-6H60q-6 14-26 6z" fill="#5a2d1c"/>
  <path d="M52 56q0 58 33 60 33-2 33-60-34 4-46-18-6 14-20 18z" fill="#f0c3a0"/>
  <circle cx="71" cy="70" r="12" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="99" cy="70" r="12" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M83 69h4" stroke="${INK}" stroke-width="3"/>
  <circle class="eye" cx="69" cy="71" r="3.4" fill="${INK}"/><circle class="eye" cx="97" cy="71" r="3.4" fill="${INK}"/>
  <path d="M60 54l20 3M110 51l-20 6" stroke="#5a2d1c" stroke-width="4" stroke-linecap="round"/><path d="M76 98q10-5 20 1" fill="none" stroke="#a33" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M20 178h34v34q0 8-8 8H28q-8 0-8-8z" fill="#fff"/><path d="M20 186h-6q-8 0-8 10t8 10h6" fill="none" stroke="#fff" stroke-width="6"/><path d="M58 200q-14-10-10-18l38-14" fill="none" stroke="#c99a5b" stroke-width="20" stroke-linecap="round"/><circle cx="50" cy="194" r="10" fill="#f0c3a0"/>`, 'detective')
