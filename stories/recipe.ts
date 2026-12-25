import catalogue from '@signal/ui/catalogue.json'
import { components, example } from './guide'

type Recipe = {
  inputs: string
  keyboard: string
  failure: string
  react: string
  script?: string
  setup: (root: HTMLElement, failed: boolean) => void
}

/** The examples exercise the HTML shipped to consumers, including the public class names. */
export function recipe(name: keyof typeof components, details: Recipe) {
  const entry = catalogue.find(item => item.name === name)
  if (!entry) throw new Error('Missing catalogue entry for ' + name)
  return (failed = false) => example({
    ...details,
    name,
    guidance: entry.guidance,
    html: entry.markup + (details.script ? '\n' + details.script : ''),
    demo(target, failure) {
      const root = document.createElement('div')
      root.className = 'stack'
      root.innerHTML = entry.markup
      target.append(root)
      details.setup(root, failure)
    },
  }, failed)
}
