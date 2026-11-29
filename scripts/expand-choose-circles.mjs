// The supplied SVGs contain complete circular paths but crop them with their viewBox.
// Restore the full viewBox so the rings can rotate without exposing the crop edge.
import { readFileSync, writeFileSync } from 'node:fs'

for (const [name, size] of [
  ['big', 1020],
  ['middle', 860],
  ['small', 760],
]) {
  const source = new URL(
    `../src/assets/choose/Choose-circle-${name}.svg`,
    import.meta.url,
  )
  const target = new URL(
    `../src/assets/choose/Choose-circle-${name}-full.svg`,
    import.meta.url,
  )
  const svg = readFileSync(source, 'utf8').replace(
    /^<svg width="\d+" height="\d+" viewBox="0 0 \d+ \d+"/,
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"`,
  )
  writeFileSync(target, svg)
}
