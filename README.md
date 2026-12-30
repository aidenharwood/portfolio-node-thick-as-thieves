# Thick as Thieves

A party game for three to eight friends, in the browser. One big screen, everyone's phone, and a detective who wants to know how well you all know each other. A game takes about 15 minutes.

1. **Mugshots.** Draw the friend you're given and say what they're wanted for. Vote for the best poster. Your drawing is their face for the rest of the game.
2. **False statements.** Tell the truth about yourself, make things up about your friends, then spot what's real.
3. **The line-up.** Who's most likely to befriend a pigeon? Score by thinking like everyone else.
4. **Get your story straight.** The two people who seem to know each other least are paired up and questioned apart. Score every time your stories match.

It ends with a pinboard: a string between everyone who knew something about each other, and the pair who are thick as thieves.

There are two ways to play. **On a big screen** is for one room, with phones as controllers. **On our own screens** is for friends in different places, and the person who starts it plays too.

Every picture and sound is made in code, or by your friends. The only assets are two fonts.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5210. Each tab can be a different player.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the introduction server and the client with hot reloading |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the client into `dist` |
| `npm start` | Serves the built game on port 7490 |

`PORT` changes the server's port and `MAX_LOBBIES` (200) how many lobbies can be open at once.

## How it works

| Folder | Job |
|---|---|
| `src/game` | The rules and the prompts. Knows nothing about networks or screens. |
| `src/net` | Connecting browsers to each other |
| `src/client` | Drawing the game, the controls and the sound |
| `src/server` | Lobby codes, introductions, and serving the built client |
| `src/shared` | Lobby codes and what browsers say to the server |

The game is peer to peer. The browser that starts it runs the rules, and everyone else connects straight to it over WebRTC. The server matches a four-letter code to that browser and passes on the few messages the two need to find each other.

Some networks, mostly mobile and office ones, don't allow direct connections. A player who can't connect within seven seconds plays through the server instead, which passes their messages on without reading or keeping them.

- **Addresses.** Direct connections mean the host's browser and the players' browsers learn each other's IP addresses, so share codes with people you know. Browsers find their own public address by asking Cloudflare's STUN server.
- **Trust.** The host's browser knows every answer, so a determined host could cheat. Other players are only sent what they should see.
- **Dropping out.** Players keep their place if their phone locks or they refresh. The host can refresh too, and the game carries on where it was. If the host closes the tab, it's over.

To add prompts, edit `src/game/prompts.ts`. In a question, `@` is the person's name.

## Deploy it

It runs at `games.aidenharwood.uk/thick-as-thieves/` through the pipeline in [portfolio-games](https://github.com/aidenharwood/portfolio-games), whose README has the steps. Every push to `main` is tested, built and released.

It has to stay at one replica, because lobby codes live in one process. A restart doesn't end games: hosts reconnect and take their codes back.
