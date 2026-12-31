import '@fontsource/londrina-solid/latin-400.css'
import '@fontsource/londrina-solid/latin-900.css'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import './style.css'
import qrcode from 'qrcode-generator'
import { MAX_PLAYERS, type Hand, type Show, type ToHost } from '../game/types.ts'
import { GuestLine } from '../net/guest.ts'
import { Host, forgetGame, savedGame } from '../net/host.ts'
import { cleanCode, isCode } from '../shared/lobbyCode.ts'
import type { Nearby } from '../shared/protocol.ts'
import { figure, gallery, inspector } from './art.ts'
import { Sound } from './audio.ts'
import { $, el, svg } from './dom.ts'
import { HandView, starter } from './hand.ts'
import { Lineup, buildScene, remark, roundOf } from './stage.ts'

const store = (area: () => Storage) => ({
  get: (key: string) => { try { return area().getItem(`thick-as-thieves.${key}`) } catch { return null } },
  set: (key: string, value: string) => { try { area().setItem(`thick-as-thieves.${key}`, value) } catch { /* private window */ } },
})
const forever = store(() => localStorage)
// Belongs to the tab, so two tabs on one computer can be two people
const thisTab = store(() => sessionStorage)

/** Proves we're the same player after losing touch */
const myKey = thisTab.get('key') ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
thisTab.set('key', myKey)

const sound = new Sound(forever.get('muted') === '1')
const lineup = new Lineup($('lineup'))
const act = (m: ToHost) => { if (host && me !== null) host.act(me, m); else guest?.send(m) }
const hand = new HandView($('hand'), act)

let host: Host | null = null
let guest: GuestLine | null = null
/** Our own number in a game we host and play in */
let me: number | null = null
let myId = -1
let latest: Show | null = null
let sceneShown = ''
let endsAt = 0
let ticked = -1

$('inspector').append(inspector())
const COVER = [['#e5322d', 'Dot'], ['#1f6fd6', 'Ronnie'], ['#f2a900', 'Mags']] as const
$('extras').append(...COVER.map(([colour, name]) => figure(colour, name, null)), inspector())

// ---- Signing in ----

const codeBox = $<HTMLInputElement>('code'), nameBox = $<HTMLInputElement>('name')
nameBox.value = forever.get('name') ?? ''
function readInvite() {
  const code = cleanCode(/code=/.test(location.hash) ? location.hash : '')
  if (!isCode(code)) return
  codeBox.value = code
  document.body.classList.add('invited')
}
readInvite()
window.addEventListener('hashchange', () => { if (!host && !guest) readInvite() })
codeBox.addEventListener('input', () => { codeBox.value = cleanCode(codeBox.value) })
codeBox.addEventListener('paste', (e) => { e.preventDefault(); codeBox.value = cleanCode(e.clipboardData?.getData('text') ?? '') })

const busy = (on: boolean) => document.querySelectorAll<HTMLButtonElement>('#ways button').forEach((b) => { b.disabled = on })
const complain = (where: 'join-error' | 'host-error', text: string) => { $(where).textContent = text }

$('join').addEventListener('submit', (e) => {
  e.preventDefault()
  const code = codeBox.value, name = nameBox.value.trim()
  complain('join-error', '')
  if (!isCode(code)) { complain('join-error', 'A code is four letters. It’s on the big screen.'); codeBox.focus(); return }
  if (!name) { complain('join-error', 'Your friends need to know who you are. Add your name.'); nameBox.focus(); return }
  forever.set('name', name)
  sound.start()
  joinGame(code, name)
})

// ---- Games on the same internet connection ----

let listed = ''
async function lookAround() {
  if (host || guest || document.body.dataset.mode || document.visibilityState !== 'visible') return
  let games: Nearby[] = []
  try {
    const answer = await fetch(new URL('nearby', document.baseURI), { signal: AbortSignal.timeout(4000) })
    if (answer.ok) games = await answer.json() as Nearby[]
  } catch { /* the code still works */ }
  const key = JSON.stringify(games)
  if (key === listed) return
  listed = key
  $('nearby').hidden = !games.length
  $('nearby-list').replaceChildren(...games.map(({ code, name, players }) => el('button', { type: 'button', onclick: () => {
    codeBox.value = code
    if (nameBox.value.trim()) { $<HTMLFormElement>('join').requestSubmit(); return }
    complain('join-error', 'Add your name, then press Join.')
    nameBox.focus()
  } }, el('b', '', name ? `${name}’s game` : 'A new game'), el('span', '', `${code}, ${players} of ${MAX_PLAYERS} in`))))
}
setInterval(() => void lookAround(), 4000)
document.addEventListener('visibilitychange', () => void lookAround())
void lookAround()

function joinGame(code: string, name: string) {
  busy(true)
  const line = (guest = new GuestLine(code, myKey, name))
  line.onArt = (id, art) => gallery.set(id, art)
  line.onView = (view) => {
    if (guest !== line) return
    myId = view.you
    enter(view.telly ? 'phone' : 'own')
    thisTab.set('seat', JSON.stringify({ code, name }))
    render(view.show, view.hand)
  }
  line.onState = (connected) => trouble(connected ? null : 'Lost touch. Getting you back in…')
  line.onEnd = (text) => {
    if (guest !== line) return
    guest = null
    backToTitle()
    codeBox.value = code
    complain('join-error', text)
  }
  line.start()
}

$('host-telly').addEventListener('click', () => void hostGame(true))
$('host-own').addEventListener('click', () => void hostGame(false))

async function hostGame(telly: boolean, saved = null as ReturnType<typeof savedGame>) {
  complain('host-error', '')
  const name = nameBox.value.trim()
  if (!telly && !name) { complain('host-error', 'Add your name first, in the box for joining.'); nameBox.focus(); return }
  if (!telly) forever.set('name', name)
  sound.start()
  busy(true)
  const opened = new Host(telly)
  try {
    await opened.open(saved)
    host = opened
    me = telly ? null : opened.seat(myKey, name)
  } catch (error) {
    busy(false)
    host = null
    complain('host-error', (error as Error).message)
    return
  }
  lineup.onRemove = telly ? (id) => opened.remove(id) : null
  opened.onTrouble = trouble
  opened.onChange = () => {
    for (const { id, art } of opened.engine.gallery(me)) gallery.set(id, art)
    render(opened.engine.show(Date.now()), me === null ? null : opened.engine.hand(me))
  }
  enter(telly ? 'telly' : 'own')
  opened.onChange()
}

function enter(mode: 'telly' | 'phone' | 'own') {
  if (document.body.dataset.mode) return
  document.body.dataset.mode = mode
  $('title').hidden = true
  $('game').hidden = false
  $('leave').textContent = host ? 'End game' : 'Leave'
  $('mute').hidden = mode === 'phone'
  busy(false)
  void stayAwake()
}

function backToTitle() {
  delete document.body.dataset.mode
  $('title').hidden = false
  $('game').hidden = true
  thisTab.set('seat', '')
  history.replaceState(null, '', location.pathname + location.search)
  document.body.classList.remove('invited')
  latest = null
  me = null
  sceneShown = ''
  gallery.clear()
  lineup.clear()
  hand.clear()
  trouble(null)
  sound.music(false)
  busy(false)
}

function trouble(text: string | null) { $('trouble').hidden = !text; $('trouble').textContent = text ?? '' }

let sure = 0
$('leave').addEventListener('click', () => {
  // Ending it ends it for everyone, so it takes a second press
  if (host && performance.now() - sure > 3000) {
    sure = performance.now()
    $('leave').textContent = 'Really end it?'
    setTimeout(() => { $('leave').textContent = host ? 'End game' : 'Leave' }, 3000)
    return
  }
  host?.close()
  guest?.leave()
  host = guest = null
  backToTitle()
})
$('hurry').addEventListener('click', () => { if (host) host.hurry(); else act({ t: 'hurry' }) })
const drawMute = () => {
  const waves = sound.muted ? 'M16 9l5 6M21 9l-5 6' : 'M16 9q3 3 0 6M19 6q5 6 0 12'
  $('mute').replaceChildren(svg('0 0 24 24', `<path d="M3 9h4l5-4v14l-5-4H3z" fill="#1b2340"/><path d="${waves}" fill="none" stroke="#1b2340" stroke-width="2" stroke-linecap="round"/>`))
  $('mute').setAttribute('aria-label', sound.muted ? 'Turn the sound on' : 'Turn the sound off')
}
$('mute').addEventListener('click', () => { sound.mute(!sound.muted); forever.set('muted', sound.muted ? '1' : '0'); drawMute() })
drawMute()

let awake: WakeLockSentinel | null = null
async function stayAwake() {
  if (!document.body.dataset.mode || document.visibilityState !== 'visible' || (awake && !awake.released)) return
  try { awake = await navigator.wakeLock.request('screen') } catch { /* not allowed, or not supported */ }
}
document.addEventListener('visibilitychange', () => void stayAwake())

// ---- Drawing the game ----

function render(show: Show, mine: Hand | null) {
  const before = latest
  latest = show
  const { mode } = document.body.dataset
  const { scene } = show
  document.body.dataset.scene = scene.k
  // On our own screens the question takes over, except when there are pictures to vote on
  const looking = scene.k === 'best' || scene.k === 'case' || scene.k === 'fits' || (scene.k === 'line' && scene.turn === null) || (scene.k === 'hunt' && scene.round === 'forger')
  document.body.dataset.looking = String(looking)
  document.body.dataset.asked = String(!!mine && ['draw', 'write', 'pick'].includes(mine.k) && !looking)
  endsAt = show.left === null ? 0 : performance.now() + show.left
  if (mine) hand.update(mine, show.left, show.settings)
  $('round').textContent = roundOf(scene) || 'Thick as Thieves'
  $('room').textContent = scene.k === 'lobby' ? '' : show.code
  $('hurry').hidden = show.left === null || !(host || (mine && isLead(show)))
  tickClock()
  if (mode === 'phone') return

  const name = (id: number) => show.players.find((p) => p.id === id)?.name ?? 'Somebody'
  // The scene is only rebuilt when it's different, so its animations play once
  const key = JSON.stringify([show.key, scene, scene.k === 'lobby' ? [show.settings, show.code, enough(show)] : 0])
  if (key !== sceneShown) {
    sceneShown = key
    $('stage').replaceChildren(buildScene(show, () => lobby(show)))
    $('stage').scrollTop = 0
    $('says').textContent = remark(scene, name)
  }
  lineup.update(show)

  sound.music(show.answering || scene.k === 'lobby')
  if (!before) return
  if (show.players.length > before.players.length) sound.cue('arrive')
  if (show.key === before.key) {
    if (show.players.filter((p) => p.done).length > before.players.filter((p) => p.done).length) sound.cue('done')
  } else if (scene.k === 'end') sound.cue('end')
  else if (scene.k === 'revealed') { sound.cue('turn'); sound.cue('truth', 0.5 + (scene.options.length - 1) * 0.9) }
  else sound.cue('turn')
}

/** The lead is the first person still here, which the host works out the same way */
const isLead = (show: Show) => !!guest && show.players.find((p) => p.online)?.id === myId
const enough = (show: Show) => show.players.filter((p) => p.online).length >= 3

function lobby(show: Show): HTMLElement {
  const address = new URL(`#code=${show.code}`, new URL('.', document.baseURI)).href
  const code = qrcode(0, 'M')
  code.addData(address)
  code.make()
  const size = code.getModuleCount()
  let dots = ''
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) dots += `M${x} ${y}h1v1h-1z`
  const share = el('button', { type: 'button', onclick: async () => {
    try {
      if (navigator.share && document.body.dataset.mode === 'own' && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Thick as Thieves', url: address })
      else { await navigator.clipboard.writeText(address); share.textContent = 'Copied' }
    } catch { /* they changed their mind */ }
  } }, 'Copy the invite link')
  const plainAddress = new URL('.', document.baseURI).href.replace(/^https?:\/\//, '').replace(/\/$/, '')
  const words = el('div', 'invite', el('p', '', 'On your phone, scan this or go to ', el('b', '', plainAddress)), el('strong', 'code', show.code), share)
  const choices = host?.telly ? el('div', 'paper choices', ...starter(enough(show), show.settings, (what, to) => host?.set(what, to), () => { sound.start(); host?.start() }, 'Everyone’s here')) : null
  return el('div', 'lobby', svg(`-2 -2 ${size + 4} ${size + 4}`, `<path d="${dots}" fill="#1b2340"/>`, 'qr') as unknown as HTMLElement, words, choices)
}

function tickClock() {
  const clock = $('clock')
  clock.hidden = !endsAt || !latest?.answering
  if (clock.hidden) return
  const seconds = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000))
  clock.textContent = String(seconds)
  clock.classList.toggle('late', seconds <= 10)
  if (seconds !== ticked) { ticked = seconds; if (seconds <= 5 && seconds > 0 && document.body.dataset.mode !== 'phone') sound.cue('tick') }
}
setInterval(tickClock, 200)

// ---- Coming back after a refresh ----

window.addEventListener('beforeunload', (e) => { if (host && host.engine.s.step.k !== 'lobby') e.preventDefault() })
const saved = savedGame()
const seat = thisTab.get('seat')
if (saved?.state.players.length) {
  if (!saved.telly) nameBox.value = saved.state.players.find((p) => p.key === myKey)?.name ?? nameBox.value
  void hostGame(saved.telly, saved)
} else {
  forgetGame()
  if (seat) { const { code, name } = JSON.parse(seat) as { code: string; name: string }; joinGame(code, name) }
}
