import type { PublicPlayer, Round, Scene, Show, Statement } from '../game/types.ts'
import { drawing, figure } from './art.ts'
import { el, svg } from './dom.ts'

export const ROUND_NAMES: Record<Round, string> = { mugshots: 'Mugshots', statements: 'False statements', lineup: 'The line-up', story: 'Get your story straight',
  alibis: 'Alibis', mole: 'The mole', ownup: 'Own up', never: 'Never have I ever', hearts: 'Lonely hearts',
}
const RULES: Record<Round, string> = {
  mugshots: 'Draw the friend you’re given, then say what they’re wanted for. The best poster wins votes, and your drawing becomes their face.',
  statements: 'Tell the truth about yourself, then make things up about your friends. Score by fooling people, and by spotting the real answer.',
  lineup: 'Who’s most likely to do it? Pick the person you think everyone else will pick.',
  story: 'I’ve paired up those of you who seem to know each other least. Answer apart, and score every time your stories match.',
  alibis: 'You’ve all been caught doing something ridiculous. Write the best excuse, then vote for your favourite.',
  mole: 'Everyone gets the same question, except one of you. When the answers come out, work out whose doesn’t fit. The mole won’t know it’s them until then.',
  ownup: 'Say in secret whether you’ve done it, then guess how many of you have. Nobody’s told who.',
  never: 'Be honest, and nobody’s told who. Score by guessing how many of you have.',
  hearts: 'Write something about one of your friends. Everyone votes, and that friend’s vote counts double.',
}

/** What Inspector Crisp has to say about it */
export function remark(scene: Scene, name: (id: number) => string): string {
  switch (scene.k) {
    case 'lobby': return 'Nobody’s leaving until I know who did it.'
    case 'intro': return ({ mugshots: 'Budget cuts. You’re drawing your own.', statements: 'One of you is lying. Actually, all of you are.', lineup: 'Face forward. No giggling.', story: 'Separate rooms, please.',
      alibis: 'This had better be good.', mole: 'One of you isn’t who they think they are.', ownup: 'It’ll feel better once it’s out.', never: 'I’m sending the constable out for this bit.', hearts: 'Love is a serious offence.' } satisfies Record<Round, string>)[scene.round]
    case 'draw': return 'The nose is always harder than you think.'
    case 'poster': return `I’d know ${name(scene.sitter)} anywhere.`
    case 'best': return scene.shown ? 'That one’s going on my fridge.' : 'Which of these goes up in the station?'
    case 'truths': return 'For the tape, please.'
    case 'bluffs': return 'Say it like you mean it.'
    case 'statement': return `${name(scene.suspect)}, stop looking at the exit.`
    case 'revealed': return scene.options.find((o) => o.truth)?.voters.length || scene.knew.length ? 'So somebody does listen.' : 'And you call yourselves friends.'
    case 'lineup': return !scene.shown ? 'Take your time. They can’t see you.' : scene.top.length ? 'I thought as much.' : 'No two of you agree. Marvellous.'
    case 'gag': return scene.subject === null ? 'I’ve heard them all. Try me.' : `${name(scene.subject)}, you may want to sit down.`
    case 'judge': return 'I’m not laughing. This is my face.'
    case 'judged': return 'I’ll be using that one myself.'
    case 'own': return 'Just between us.'
    case 'owned': return !scene.count ? 'Not one of you. I don’t believe it.' : scene.count === scene.of ? 'All of you. I need a lie-down.' : 'I’ll find out who.'
    case 'cover': return 'Eyes on your own paper.'
    case 'hunt': return 'Somebody here is sweating.'
    case 'caught': return scene.votes.filter((v) => v.pick === scene.mole).length * 2 >= scene.answers.length - 1 ? 'Take them downstairs.' : 'Right under your noses.'
    case 'story': return 'No signals. I can see your feet.'
    case 'told': return scene.matches === scene.rows.length ? 'That’s suspicious. Well done.' : scene.matches >= scene.rows.length / 2 ? 'Close enough for a jury.' : 'Have you two met?'
    case 'end': return 'No charges. Go home, the lot of you.'
  }
}

export function roundOf(scene: Scene): string {
  switch (scene.k) {
    case 'intro': return ROUND_NAMES[scene.round]
    case 'draw': case 'poster': case 'best': return ROUND_NAMES.mugshots
    case 'truths': case 'bluffs': case 'statement': case 'revealed': return ROUND_NAMES.statements
    case 'lineup': return ROUND_NAMES.lineup
    case 'gag': case 'judge': case 'judged': case 'own': case 'owned': return ROUND_NAMES[scene.round]
    case 'cover': case 'hunt': case 'caught': return ROUND_NAMES.mole
    case 'story': case 'told': return ROUND_NAMES.story
    default: return ''
  }
}

const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** The part everyone looks at */
export function buildScene(show: Show, lobby: () => HTMLElement): HTMLElement {
  const { scene } = show
  const player = (id: number): PublicPlayer | undefined => show.players.find((p) => p.id === id)
  const name = (id: number) => player(id)?.name ?? 'Somebody'
  const chip = (id: number, note = '') => {
    const node = el('span', 'chip', name(id) + note)
    node.style.setProperty('--c', player(id)?.colour ?? '#888')
    return node
  }
  const step = (node: HTMLElement, i: number) => { node.style.setProperty('--n', String(i)); return node }
  const big = (title: string, text: string) => el('div', 'big', el('h2', '', title), el('p', '', text))
  const poster = (p: { art: string; sitter: number; charge: string }) =>
    el('article', 'poster', el('h3', '', 'Wanted'), drawing(p.art) as unknown as HTMLElement, el('b', '', name(p.sitter)), el('p', '', p.charge))

  switch (scene.k) {
    case 'lobby': return lobby()
    case 'intro': return el('div', 'big intro', el('h2', '', ROUND_NAMES[scene.round]), el('p', '', RULES[scene.round]))
    case 'draw': return big('Draw your mugshots', 'Everyone has a friend to draw. Keep it to yourself until it’s done.')
    case 'truths': return big('Tell the truth', 'Everyone’s answering a question about themselves.')
    case 'bluffs': return big('Now lie', 'Everyone’s making up answers for two of their friends.')
    case 'story': return el('div', 'big', el('h2', '', 'Separate rooms'), el('p', '', 'Six questions. Give the answer your partner will give.'),
      el('div', 'groups', ...scene.groups.map((g) => el('div', 'group', ...g.map((id) => chip(id))))))
    case 'poster': return el('div', 'one', poster(scene))
    case 'best': {
      const most = Math.max(0, ...scene.posters.map((p) => p.voters.length))
      const wall = el('div', 'wall', ...scene.posters.map((p) => {
        const node = poster(p)
        if (!scene.shown) return node
        if (most && p.voters.length === most) node.classList.add('won')
        node.append(el('footer', '', el('small', '', `Drawn by ${name(p.artist)}`), el('div', '', ...p.voters.map((v, i) => step(chip(v), i)))))
        return node
      }))
      wall.dataset.count = String(scene.posters.length)
      return el('div', 'votes', el('h2', '', scene.shown ? 'The people have spoken' : 'Vote for the best poster'), wall)
    }
    case 'statement': return el('div', 'votes', el('h2', '', scene.question), el('p', '', 'One of these is true.'),
      el('div', 'claims', ...scene.options.map((o, i) => step(el('div', 'claim', el('b', '', o)), i))))
    case 'revealed': {
      // Lies come out first, and the truth last
      const order = [...scene.options].sort((a, b) => Number(a.truth) - Number(b.truth))
      const claim = (o: Statement) => {
        const by = o.truth ? 'The truth' : o.by.length ? `${listed(o.by.map(name))} made that up` : 'I made that up'
        const node = el('div', o.truth ? 'claim true' : 'claim lie', el('b', '', o.text), el('small', '', by), el('div', '', ...o.voters.map((v) => chip(v))))
        return step(node, order.indexOf(o))
      }
      return el('div', 'votes', el('h2', '', scene.question), el('div', 'claims', ...scene.options.map(claim)),
        scene.knew.length ? step(el('p', 'knew', `${listed(scene.knew.map(name))} wrote the real answer word for word.`), order.length) : null)
    }
    case 'lineup': {
      if (!scene.shown) return el('div', 'big', el('small', '', `${scene.n} of ${scene.of}`), el('h2', '', scene.question))
      const counts = show.players.filter((p) => p.playing).map((p) => ({ p, by: scene.votes.filter((v) => v.pick === p.id).map((v) => v.by) }))
        .filter((c) => c.by.length).sort((a, b) => b.by.length - a.by.length)
      return el('div', 'votes', el('h2', '', scene.question), counts.length ? el('div', 'tally', ...counts.map(({ p, by }, i) => {
        const row = step(el('div', scene.top.includes(p.id) ? 'row top' : 'row', el('b', '', p.name), el('div', '', ...by.map((v) => chip(v, v === p.id ? ' owned up' : '')))), i)
        row.style.setProperty('--c', p.colour)
        return row
      })) : el('p', '', 'Nobody would say.'))
    }
    case 'gag': return el('div', 'big', el('h2', '', scene.question), el('p', '', scene.subject === null ? 'Everyone’s thinking up an excuse.' : `Everyone but ${name(scene.subject)} is writing.`))
    case 'judge': return el('div', 'votes', el('h2', '', scene.question), el('div', 'claims jokes', ...scene.options.map((o, i) => step(el('div', 'claim', el('b', '', o)), i))))
    case 'judged': {
      const most = Math.max(0, ...scene.options.map((o) => o.voters.length))
      return el('div', 'votes', el('h2', '', scene.question), el('div', 'claims jokes', ...scene.options.map((o, i) => step(
        el('div', most && o.voters.length === most ? 'claim won' : 'claim', el('b', '', o.text), el('small', '', listed(o.by.map(name))),
          el('div', '', ...o.voters.map((v) => chip(v, v === scene.subject ? ' counts double' : '')))), i))))
    }
    case 'own': return el('div', 'big', el('small', '', `${scene.n} of ${scene.of}`), el('h2', '', scene.question), el('p', '', 'Answer in secret, then guess how many said yes.'))
    case 'owned': {
      const near = [...scene.guesses].sort((a, b) => Math.abs(a.guess - scene.count) - Math.abs(b.guess - scene.count)).filter((g) => Math.abs(g.guess - scene.count) < 2)
      const spot = near.filter((g) => g.guess === scene.count), close = near.filter((g) => g.guess !== scene.count)
      return el('div', 'big', el('h2', '', scene.question), el('strong', 'total', String(scene.count)), el('p', '', scene.of ? `of the ${scene.of} who answered` : 'Nobody would say.'),
        spot.length ? el('p', 'guessers', 'Spot on: ', ...spot.map((g) => chip(g.who))) : null,
        close.length ? el('p', 'guessers', 'One out: ', ...close.map((g) => chip(g.who))) : null)
    }
    case 'cover': return big('One of you is the mole', 'Everyone’s answering a question. One of you has a different one, and doesn’t know it.')
    case 'hunt': case 'caught': {
      const shown = scene.k === 'caught' ? scene : null
      return el('div', 'votes', el('h2', '', scene.question), el('p', '', shown ? `${name(shown.mole)} was asked: ${shown.other}` : 'Whose answer doesn’t fit? Talk it over, then vote.'),
        el('div', 'tally answers', ...scene.answers.map((a, i) => {
          const row = step(el('div', shown?.mole === a.who ? 'row top' : 'row', el('b', '', name(a.who)), el('span', '', a.text ?? 'No answer'),
            el('div', '', ...(shown?.votes ?? []).filter((v) => v.pick === a.who).map((v) => chip(v.by)))), i)
          row.style.setProperty('--c', player(a.who)?.colour ?? '#888')
          return row
        })))
    }
    case 'told': return el('div', 'votes', el('h2', '', listed(scene.group.map(name))),
      el('div', 'story', ...scene.rows.map((r, i) => step(el('div', r.match ? 'row match' : 'row', el('span', '', r.question),
        el('div', '', ...r.answers.map((a) => (a.said === null ? el('span', 'chip none', 'No answer') : chip(a.said))))), i))),
      step(el('p', 'score', scene.matches === scene.rows.length ? 'Every single one matched.' : `${scene.matches} of ${scene.rows.length} matched.`), scene.rows.length))
    case 'end': {
      const { closest } = scene
      return el('div', 'ending',
        el('div', 'verdict',
          el('h2', '', `${name(scene.ranking[0]!)} got away with it`),
          closest ? el('p', 'thick', el('b', '', `${name(closest.a)} and ${name(closest.b)}`), ' are thick as thieves.') : null,
          el('ul', '', ...scene.awards.map((a) => el('li', '', el('b', '', a.title), chip(a.who), el('small', '', a.why))))),
        web(show, scene))
    }
  }
}

/** The pinboard: a string between everyone who knew something about each other, thicker the more they knew */
function web(show: Show, scene: Extract<Scene, { k: 'end' }>): HTMLElement {
  const spots = new Map(scene.ranking.map((id, i) => {
    const turn = (i / scene.ranking.length) * Math.PI * 2 - Math.PI / 2
    return [id, { x: 50 + Math.cos(turn) * 41, y: 50 + Math.sin(turn) * 38 }] as const
  }))
  const most = Math.max(1, ...scene.bonds.map((b) => b.n))
  const strings = scene.bonds.map(({ a, b, n }, i) => {
    const from = spots.get(a), to = spots.get(b)
    if (!from || !to) return ''
    return `<path pathLength="1" style="--n:${scene.bonds.length - i}" d="M${from.x} ${from.y}Q${(from.x + to.x) / 2} ${(from.y + to.y) / 2 + 3} ${to.x} ${to.y}" stroke-width="${0.25 + (n / most) * 1.5}" opacity="${0.45 + (n / most) * 0.55}"/>`
  }).join('')
  const board = el('div', 'web', svg('0 0 100 100', `<g fill="none" stroke="#e5322d" stroke-linecap="round">${strings}</g>`, 'strings') as unknown as HTMLElement)
  for (const p of show.players) {
    const at = spots.get(p.id)
    if (!at) continue
    const pin = el('div', 'pin', p.face ? (drawing(p.face) as unknown as HTMLElement) : el('i'), el('b', '', p.name))
    // Eight people only fit round the board if they're a bit smaller
    pin.style.cssText = `left:${at.x}%;top:${at.y}%;width:${spots.size > 6 ? 13.5 : 17}%`
    pin.style.setProperty('--c', p.colour)
    board.append(pin)
  }
  return board
}

/** Everybody along the bottom, updated in place so nobody walks on twice */
export class Lineup {
  private readonly known = new Map<number, { node: HTMLLIElement; look: string }>()
  private readonly root: HTMLElement
  /** Set on the big screen, where people can be sent home from the lobby */
  onRemove: ((id: number) => void) | null = null
  constructor(root: HTMLElement) { this.root = root }

  clear() { this.known.clear(); this.root.replaceChildren() }

  update(show: Show) {
    const { scene } = show
    const spotlight = scene.k === 'statement' || scene.k === 'revealed' ? [scene.suspect] : scene.k === 'poster' ? [scene.sitter] : scene.k === 'told' ? scene.group : scene.k === 'lineup' ? scene.top : scene.k === 'caught' ? [scene.mole] : (scene.k === 'gag' || scene.k === 'judged') && scene.subject !== null ? [scene.subject] : []
    const order = scene.k === 'end' ? scene.ranking : null
    for (const [id, { node }] of this.known) if (!show.players.some((p) => p.id === id)) { node.remove(); this.known.delete(id) }
    for (const p of show.players) {
      let entry = this.known.get(p.id)
      if (!entry) { entry = { node: el('li'), look: '' }; this.known.set(p.id, entry); this.root.append(entry.node) }
      const { node } = entry
      const removable = scene.k === 'lobby' && !!this.onRemove
      const look = JSON.stringify([p, removable])
      if (look !== entry.look) {
        entry.look = look
        const state = !p.online ? 'Lost touch' : !p.playing ? 'Next game' : ''
        node.replaceChildren(figure(p.colour, p.name, p.face), el('span', 'points', state || (scene.k === 'lobby' ? '' : p.score.toLocaleString('en-GB'))))
        if (removable) {
          const button = el('button', { type: 'button', onclick: () => this.onRemove?.(p.id) }, 'Remove')
          button.setAttribute('aria-label', `Remove ${p.name}`)
          node.append(button)
        }
      }
      node.classList.toggle('off', !p.online || !p.playing)
      node.classList.toggle('done', p.done)
      node.classList.toggle('lit', spotlight.includes(p.id))
      node.style.order = String(order ? order.indexOf(p.id) : 0)
    }
    this.root.classList.toggle('dim', spotlight.length > 0)
  }
}
