// Restore the section, not the former pixel offset: pinned stages always open
// on their first, already revealed frame, even after a viewport resize.
export const sectionKey = 'snapa:last-section'
export const sections = [
  ['hero', '.Hero'],
  ['intro', '.Intro'],
  ['slider', '.Slider-stage'],
  ['mask', '.Mask-stage'],
  ['big-print', '.BigPrint-stage'],
  ['choose', '.Choose'],
  ['steps', '.Steps'],
  ['footer', '.Footer'],
] as const

export type SectionName = (typeof sections)[number][0]

export function readSection(): SectionName | null {
  try {
    const saved = sessionStorage.getItem(sectionKey)
    return sections.find(([name]) => name === saved)?.[0] ?? null
  } catch {
    return null
  }
}

export function activeSection(root: HTMLElement): SectionName {
  const midpoint = window.innerHeight / 2
  let current: SectionName = 'hero'
  for (const [name, selector] of sections) {
    const rect = root
      .querySelector<HTMLElement>(selector)
      ?.getBoundingClientRect()
    if (rect && rect.top <= midpoint && rect.bottom > midpoint) current = name
  }
  return current
}

export function sectionNode(root: HTMLElement, name: SectionName) {
  return root.querySelector<HTMLElement>(
    sections.find(([key]) => key === name)![1],
  )
}
