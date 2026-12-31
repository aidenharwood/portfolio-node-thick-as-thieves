import { CRISP, type PublicPlayer, type Round, type Scene, type Show, type Statement } from '../game/types.ts'
import { drawing, figure, photofit } from './art.ts'
import { el, svg } from './dom.ts'

export const ROUND_NAMES: Record<Round, string> = { mugshots: 'Mugshots', statements: 'False statements', lineup: 'The line-up', story: 'Get your story straight',
  alibis: 'Alibis', mole: 'The mole', ownup: 'Own up', never: 'Never have I ever', hearts: 'Lonely hearts',
  photofit: 'Photofit', rumour: 'The rumour mill', forger: 'The forger', disguise: 'In disguise',
  safe: 'Crack the safe', loot: 'Split the loot', oneline: 'One line each', evidence: 'Finish the evidence',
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
  photofit: 'Three of you draw each suspect: head, body, then legs. You only see the edge of the bit before yours. Then pick the guiltiest.',
  rumour: 'Draw a rumour, pass it on, describe what you’re given, pass it on. Then see what became of it, and vote for the best bit.',
  forger: 'Everyone draws the same thing, except one of you. When the pictures go up, work out whose is the forgery.',
  disguise: 'Draw a disguise on top of a friend’s mugshot. The best one wins votes, and they’ll be wearing it for the rest of the game.',
  safe: 'Everyone has a dial to set, but only somebody else can see what yours should be. Shout. Wrong numbers cost you all time.',
  loot: 'Share it, and split it with everyone else who does. One thief takes the lot, but if two of you steal, thieves get nothing.',
  oneline: 'You’re all drawing one picture, a line at a time. One of you has no idea what it is. Work out who.',
  evidence: 'You all get the same squiggle. Turn it into something, say what it is, then vote for the best.',
}

/** What Inspector Crisp has to say about it */
export function remark(scene: Scene, name: (id: number) => string): string {
  switch (scene.k) {
    case 'lobby': return 'Nobody’s leaving until I know who did it.'
    case 'intro': return ({ mugshots: 'Budget cuts. You’re drawing your own.', statements: 'One of you is lying. Actually, all of you are.', lineup: 'Face forward. No giggling.', story: 'Separate rooms, please.',
      alibis: 'This had better be good.', mole: 'One of you isn’t who they think they are.', ownup: 'It’ll feel better once it’s out.', never: 'I’m sending the constable out for this bit.', hearts: 'Love is a serious offence.',
      photofit: 'The artist’s off sick. You’ll have to do.', rumour: 'I heard it from a man in a pub.', forger: 'I know a fake when I see one. Usually.', disguise: 'Nobody will ever know.',
      safe: 'I didn’t see this. Carry on.', loot: 'No honour among thieves. I’ve checked.', oneline: 'One of you is making it up as you go.', evidence: 'It was like that when I found it.' } satisfies Record<Round, string>)[scene.round]
    case 'draw': return 'The nose is always harder than you think.'
    case 'poster': return `I’d know ${name(scene.sitter)} anywhere.`
    case 'mask': return 'More moustache.'
    case 'part': return ['Start with the eyes. They’re always shifty.', 'Tall? Short? Any tentacles?', 'And did you see their shoes?'][scene.part]!
    case 'fits': return scene.shown ? 'Bring them in.' : 'I’ve arrested worse.'
    case 'whisper': return scene.drawing ? 'Just draw what you’re told.' : 'In your own words.'
    case 'case': return scene.shown ? 'And that’s how rumours start.' : 'That’s not how I heard it.'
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
    case 'line': return scene.shown ? (scene.shown.votes.filter((v) => v.pick === scene.shown!.mole).length * 2 >= scene.shown.votes.length && scene.shown.votes.length ? 'I had my eye on that one.' : 'Clean away. Lovely wrist action.') : scene.turn === null ? 'One of these lines is lying.' : 'It’s coming along. Whatever it is.'
    case 'doodle': return 'Forensics gave up on it.'
    case 'vault': return scene.open === null ? 'One at a time! No? Fine.' : scene.open ? 'I’m impressed. And worried.' : 'I could have knocked.'
    case 'loot': return !scene.shown ? 'Look them in the eye.' : !scene.choices.some((c) => c.steal) ? 'Not one thief. I feel ill.' : scene.choices.filter((c) => c.steal).length === 1 ? 'There’s always one.' : 'Greedy. Look where it got you.'
    case 'story': return 'No signals. I can see your feet.'
    case 'told': return scene.matches === scene.rows.length ? 'That’s suspicious. Well done.' : scene.matches >= scene.rows.length / 2 ? 'Close enough for a jury.' : 'Have you two met?'
    case 'end': return 'No charges. Go home, the lot of you.'
  }
}

export function roundOf(scene: Scene): string {
  switch (scene.k) {
    case 'intro': return ROUND_NAMES[scene.round]
    case 'draw': case 'poster': return ROUND_NAMES.mugshots
    case 'mask': return ROUND_NAMES.disguise
    case 'part': case 'fits': return ROUND_NAMES.photofit
    case 'whisper': case 'case': return ROUND_NAMES.rumour
    case 'truths': case 'bluffs': case 'statement': case 'revealed': return ROUND_NAMES.statements
    case 'lineup': return ROUND_NAMES.lineup
    case 'gag': case 'judge': case 'judged': case 'own': case 'owned': case 'best': case 'cover': case 'hunt': case 'caught': return ROUND_NAMES[scene.round]
    case 'line': return ROUND_NAMES.oneline
    case 'doodle': return ROUND_NAMES.evidence
    case 'vault': return ROUND_NAMES.safe
    case 'loot': return ROUND_NAMES.loot
    case 'story': case 'told': return ROUND_NAMES.story
    default: return ''
  }
}

const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

/** The part everyone looks at */
export function buildScene(show: Show, lobby: () => HTMLElement): HTMLElement {
  const { scene } = show
  const player = (id: number): PublicPlayer | undefined => show.players.find((p) => p.id === id)
  const name = (id: number) => player(id)?.name ?? (id === CRISP ? 'Inspector Crisp' : 'Somebody')
  const chip = (id: number, note = '') => {
    const node = el('span', 'chip', id === CRISP ? 'Tie-break: Crisp' : name(id) + note)
    node.style.setProperty('--c', player(id)?.colour ?? (id === CRISP ? '#1b2340' : '#888'))
    return node
  }
  const step = (node: HTMLElement, i: number) => { node.style.setProperty('--n', String(i)); return node }
  const big = (title: string, text: string) => el('div', 'big', el('h2', '', title), el('p', '', text))
  const poster = (p: { art: string; sitter: number | null; charge: string }, i = 0) =>
    el('article', 'poster', scene.k === 'best' && scene.round !== 'mugshots' ? null : el('h3', '', 'Wanted'), drawing(p.art) as unknown as HTMLElement, el('b', '', p.sitter === null ? `Exhibit ${String.fromCharCode(65 + i)}` : name(p.sitter)), el('p', '', p.charge))

  const voted = (by: string, voters: number[]) => el('footer', '', el('small', '', by), el('div', '', ...voters.map((v, i) => step(chip(v), i))))
  const wall = (posters: HTMLElement[]) => {
    const node = el('div', 'wall', ...posters.map(step))
    node.dataset.count = String(posters.length)
    return node
  }

  switch (scene.k) {
    case 'lobby': return lobby()
    case 'intro': return el('div', 'big intro', el('small', '', `Round ${scene.n} of ${scene.of}`), el('h2', '', ROUND_NAMES[scene.round]), el('p', '', RULES[scene.round]))
    case 'draw': return big('Draw your mugshots', 'Everyone has a friend to draw. Keep it to yourself until it’s done.')
    case 'truths': return big('Tell the truth', 'Everyone’s answering a question about themselves.')
    case 'bluffs': return big('Now lie', 'Everyone’s making up answers for two of their friends.')
    case 'story': return el('div', 'big', el('h2', '', 'Separate rooms'), el('p', '', 'Six questions. Give the answer your partner will give.'),
      el('div', 'groups', ...scene.groups.map((g) => el('div', 'group', ...g.map((id) => chip(id))))))
    case 'mask': return big('Disguise your friends', 'Everyone has a mugshot to draw on. Beards are popular.')
    case 'part': return big(['Draw the heads', 'Now the bodies', 'And the legs'][scene.part]!, scene.part ? 'Everyone has a different suspect now, and can only see where the last bit stopped.' : 'Everyone has a suspect to start off.')
    case 'whisper': return el('div', 'big', el('small', '', `${scene.n} of ${scene.of}`), el('h2', '', scene.drawing ? 'Draw what you’ve heard' : 'Say what you see'),
      el('p', '', scene.drawing ? 'Then it goes to somebody else, who’ll have to describe it.' : 'Everyone’s describing somebody else’s drawing.'))
    case 'fits': return el('div', 'votes', el('h2', '', scene.shown ? 'We’ve got our suspect' : 'Who looks the guiltiest?'), wall(scene.fits.map((f, i) => {
      const node = el('article', 'poster', photofit(f.parts) as unknown as HTMLElement, el('b', '', f.name))
      if (scene.shown && scene.top.includes(i)) node.classList.add('won')
      if (scene.shown) node.append(voted(scene.top.includes(i) ? `Drawn by ${listed(f.artists.map(name))}` : '', f.voters))
      return node
    })))
    case 'case': {
      const most = Math.max(0, ...scene.links.map((l) => l.voters.length))
      const said = (text: string, note: string) => el('article', 'poster words', el('small', '', note), el('b', '', text))
      return el('div', 'votes', el('h2', '', `Rumour ${scene.n} of ${scene.of}`), wall([said(scene.prompt, 'It started as'), ...scene.links.map((l, i) => {
        const node = l.art ? el('article', 'poster', drawing(l.art) as unknown as HTMLElement, el('small', '', `Drawing ${scene.links.slice(0, i + 1).filter((k) => k.art).length}`)) : said(l.text!, 'Then it was')
        if (most && l.voters.length === most) node.classList.add('won')
        if (scene.shown) node.append(voted(`By ${name(l.who!)}`, l.voters))
        return node
      })]))
    }
    case 'poster': return el('div', 'one', poster(scene))
    case 'best': {
      const most = Math.max(0, ...scene.posters.map((p) => p.voters.length))
      return el('div', 'votes', el('h2', '', scene.shown ? 'The people have spoken' : scene.round === 'disguise' ? 'Vote for the best disguise' : scene.round === 'evidence' ? 'Vote for the best find' : 'Vote for the best poster'), wall(scene.posters.map((p, i) => {
        const node = poster(p, i)
        if (!scene.shown) return node
        if (most && p.voters.length === most) node.classList.add('won')
        node.append(voted(`Drawn by ${name(p.artist)}`, p.voters))
        return node
      })))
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
      const votes = (voters: number[]) => voters.reduce((n, v) => n + (v === scene.subject ? 2 : 1), 0)
      const most = Math.max(0, ...scene.options.map((o) => votes(o.voters)))
      return el('div', 'votes', el('h2', '', scene.question), el('div', 'claims jokes', ...scene.options.map((o, i) => step(
        el('div', most && votes(o.voters) === most ? 'claim won' : 'claim', el('b', '', o.text), el('small', '', listed(o.by.map(name))),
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
    case 'cover': return scene.round === 'forger' ? big('One of you is the forger', 'Everyone’s drawing the same thing. One of you isn’t, and doesn’t know it.') : big('One of you is the mole', 'Everyone’s answering a question. One of you has a different one, and doesn’t know it.')
    case 'hunt': case 'caught': {
      const shown = scene.k === 'caught' ? scene : null
      const spotted = shown?.votes.filter((v) => v.pick === shown.mole).length ?? 0
      const verdict = spotted ? `${spotted} of you spotted it.` : 'Nobody spotted it.'
      if (scene.round === 'forger') return el('div', 'votes', el('h2', '', shown ? `${name(shown.mole)} is the forger` : `Everyone was asked to draw ${scene.question}`),
        el('p', '', shown ? `Everyone else drew ${scene.question}. ${name(shown.mole)} was asked to draw ${shown.other}. ${verdict}` : 'Except one of you. Talk it over, then vote.'),
        wall(scene.answers.map((a) => {
          const node = el('article', shown?.mole === a.who ? 'poster won' : 'poster', a.art ? (drawing(a.art) as unknown as HTMLElement) : el('p', '', 'Drew nothing'), el('b', '', name(a.who)))
          if (shown) node.append(el('footer', '', el('div', '', ...shown.votes.filter((v) => v.pick === a.who).map((v) => chip(v.by)))))
          return node
        })))
      return el('div', 'votes', el('h2', '', scene.question), el('p', '', shown ? `${name(shown.mole)} was asked: ${shown.other} ${verdict}` : 'Whose answer doesn’t fit? Talk it over, then vote.'),
        el('div', 'tally answers', ...scene.answers.map((a, i) => {
          const row = step(el('div', shown?.mole === a.who ? 'row top' : 'row', el('b', '', name(a.who)), el('span', '', a.text ?? 'No answer'),
            el('div', '', ...(shown?.votes ?? []).filter((v) => v.pick === a.who).map((v) => chip(v.by)))), i)
          row.style.setProperty('--c', player(a.who)?.colour ?? '#888')
          return row
        })))
    }
    case 'line': {
      const { shown } = scene
      const art = drawing(...scene.lines) as unknown as HTMLElement
      if (!shown) return el('div', 'canvas', art, el('div', '', el('small', '', scene.turn === null ? 'It’s finished' : `Line ${scene.n} of ${scene.of}`),
        el('h2', '', scene.turn === null ? 'Who had no idea what it was?' : `${name(scene.turn)}’s turn`), el('p', '', scene.turn === null ? 'Talk it over, then vote.' : `It’s ${scene.category}.`)))
      const spotted = shown.votes.filter((v) => v.pick === shown.mole)
      const others = shown.votes.filter((v) => v.pick !== shown.mole)
      const worked = shown.guess === shown.thing
      return el('div', 'canvas', art, el('div', '', el('h2', '', `${name(shown.mole)} had no idea`), el('p', '', `It was ${shown.thing}. ${!shown.guess ? `${name(shown.mole)} didn’t guess.` : worked ? `${name(shown.mole)} worked it out.` : `${name(shown.mole)} guessed ${shown.guess}.`}`),
        spotted.length ? el('p', 'guessers', 'Spotted by ', ...spotted.map((v) => chip(v.by))) : el('p', '', 'Nobody spotted it.'),
        others.length ? el('p', 'guessers', 'Wrongly blamed: ', ...[...new Set(others.map((v) => v.pick))].map((id) => chip(id))) : null))
    }
    case 'doodle': return el('div', 'canvas', drawing(scene.art) as unknown as HTMLElement, el('div', '', el('h2', '', 'What is it?'), el('p', '', 'Everyone’s turning this into something.')))
    case 'vault': {
      const done = scene.dials.reduce((n, d) => n + d.set, 0), all = scene.dials.length * scene.each
      const lights = el('div', 'dials', ...scene.dials.map((d) => {
        const node = el('span', 'dial', name(d.who), ...Array.from({ length: scene.each }, (_, i) => el('i', i < d.set ? 'on' : '')))
        node.style.setProperty('--c', player(d.who)?.colour ?? '#888')
        return node
      }))
      const title = scene.open === null ? 'Shout!' : scene.open ? 'It’s open!' : 'Still shut'
      return el('div', 'canvas', safe(done / all, scene.open === true) as unknown as HTMLElement, el('div', '', el('small', '', `Safe ${scene.n} of ${scene.of}`), el('h2', '', title),
        el('p', '', scene.open === null ? 'What you need is on somebody else’s screen.' : scene.open ? 'A share for everyone.' : `${done} of ${all} dials set.`),
        lights, scene.wrong ? el('p', '', `${scene.wrong} wrong so far, at 5 seconds each.`) : null))
    }
    case 'loot': {
      const points = (n: number) => n.toLocaleString('en-GB')
      if (!scene.shown) return el('div', 'big', el('small', '', `Job ${scene.n} of ${scene.of}`), el('h2', '', scene.what), el('strong', 'pot', points(scene.pot)), el('p', '', 'Share it or steal it? Make your promises now.'))
      const thieves = scene.choices.filter((c) => c.steal)
      return el('div', 'votes', el('h2', '', !scene.choices.length ? 'Nobody touched it' : !thieves.length ? 'Everybody shared' : thieves.length === 1 ? `${name(thieves[0]!.who)} took the lot` : thieves.length === scene.choices.length ? 'You all got greedy' : thieves.length > 3 ? `${thieves.length} of you got greedy` : `${listed(thieves.map((t) => name(t.who)))} got greedy`),
        el('div', scene.choices.length > 4 ? 'tally answers' : 'tally', ...[...scene.choices].sort((a, b) => Number(a.steal) - Number(b.steal)).map((c, i) => {
          const row = step(el('div', c.steal ? 'row top' : 'row', el('b', '', name(c.who)), el('span', '', c.steal ? 'Stole' : 'Shared'), el('div', '', el('b', '', c.got ? `+${points(c.got)}` : '0'))), i)
          row.style.setProperty('--c', player(c.who)?.colour ?? '#888')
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

/** A safe whose handle turns as the dials are set */
const safe = (done: number, open: boolean) => svg('0 0 200 200', `
  <rect x="30" y="180" width="26" height="16" fill="#1b2340"/><rect x="144" y="180" width="26" height="16" fill="#1b2340"/><rect x="10" y="10" width="180" height="174" rx="12" fill="#1b2340"/>
  ${open ? `<rect x="24" y="24" width="152" height="146" rx="6" fill="#0c1126"/><path d="M40 170h100l-8-26H48z" fill="#ffd21f"/><path d="M56 144h68l-8-24H64z" fill="#f2a900"/><path d="M176 24l20 -12v170l-20-12z" fill="#8b93a6"/>`
    : `<rect x="24" y="24" width="152" height="146" rx="6" fill="#8b93a6"/><g transform="rotate(${Math.round(done * 270)} 100 97)" stroke="#1b2340" stroke-width="10" stroke-linecap="round"><path d="M100 49v96M52 97h96"/><circle cx="100" cy="97" r="30" fill="#fff"/><path d="M100 82v-6" stroke="#e5322d"/></g>`}`, 'safe')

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
    const spotlight = scene.k === 'statement' || scene.k === 'revealed' ? [scene.suspect] : scene.k === 'poster' ? [scene.sitter] : scene.k === 'told' ? scene.group : scene.k === 'lineup' ? scene.top : scene.k === 'caught' ? [scene.mole] : scene.k === 'line' ? (scene.shown ? [scene.shown.mole] : scene.turn === null ? [] : [scene.turn]) : scene.k === 'loot' ? scene.choices.filter((c) => c.steal).map((c) => c.who) : (scene.k === 'gag' || scene.k === 'judged') && scene.subject !== null ? [scene.subject] : []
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
