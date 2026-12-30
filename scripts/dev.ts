import { spawn } from 'node:child_process'

// The game server and Vite side by side; stopping one stops both
const run = (args: string[]) => spawn(process.execPath, args, { stdio: 'inherit' })
const children = [
  run(['--watch-path=src/server', '--watch-path=src/shared', 'src/server/main.ts']),
  run(['node_modules/vite/bin/vite.js']),
]
const stop = () => children.forEach((child) => child.kill())
children.forEach((child) => child.on('exit', stop))
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
