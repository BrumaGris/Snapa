import { spawn } from 'node:child_process'
import { mkdir, open } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = new URL('../.cache/', import.meta.url)
const url = 'http://localhost:5173'

await mkdir(cache, { recursive: true })
const log = await open(new URL('vite.log', cache), 'a')
const child = spawn(
  process.execPath,
  [
    fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url)),
    '--host',
    'localhost',
    '--port',
    '5173',
    '--strictPort',
  ],
  {
    cwd: root,
    detached: true,
    windowsHide: true,
    stdio: ['ignore', log.fd, log.fd],
  },
)

child.on('error', (error) => {
  console.error(error.message)
  process.exitCode = 1
})

let exited = false
child.on('exit', () => {
  exited = true
})
child.unref()
await log.close()

let ready = false
for (let attempt = 0; attempt < 30; attempt += 1) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  if (exited) break
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) })
    const html = await response.text()
    if (response.ok && html.includes('Snapa — Modern Instant Camera')) {
      ready = true
      break
    }
  } catch {
    // Wait for Vite to finish starting. No browser automation is used.
  }
}

if (ready) {
  console.log(`Snapa: ${url} (PID ${child.pid})`)
  console.log('Log: .cache/vite.log')
} else {
  console.error('Vite did not start. See .cache/vite.log for details.')
  process.exitCode = 1
}
