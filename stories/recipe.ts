import catalogue from '@signal/ui/catalogue.json'
import { components, example, page } from './guide'

type Recipe = {
  inputs: string
  keyboard: string
  failure: string
  setup: (root: HTMLElement, failed: boolean) => void
}

type Attribute = { name: string; on?: string; values?: string[]; default?: string; description: string }

function find(name: string) {
  const entry = catalogue.find(item => item.name === name)
  if (!entry) throw new Error('Missing catalogue entry for ' + name)
  return entry
}

/** The examples exercise the HTML shipped to consumers, including the public class names. */
export function recipe(name: keyof typeof components, details: Recipe) {
  const entry = find(name)
  return (failed = false) => example({
    ...details,
    name,
    guidance: entry.guidance,
    demo(target, failure) {
      const root = document.createElement('div')
      root.className = 'stack'
      root.innerHTML = entry.markup
      target.append(root)
      details.setup(root, failure)
    },
  }, failed)
}

/** The first text of the component, and the native control that can be disabled. */
function parts(target: Element) {
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT)
  while (walker.nextNode() && !walker.currentNode.nodeValue!.trim());
  const text = walker.currentNode instanceof Text ? walker.currentNode : null
  const native = 'button, input, select, textarea'
  return { text, control: target.matches(native) ? target : target.querySelector(native) }
}

/**
 * Controls for each attribute that the catalogue publishes, for the first text and for the
 * disabled state. The start values and the markup come from the catalogue.
 */
export function playground(name: keyof typeof components, setup?: (root: HTMLElement) => void) {
  const entry = find(name)
  const attributes = ((entry as { attributes?: Attribute[] }).attributes ?? []).filter(item => item.values && !item.on)
  const template = document.createElement('template')
  template.innerHTML = entry.markup
  const initial = template.content.querySelector(entry.selector)
  if (!initial) throw new Error(`playground: the markup of ${name} has no ${entry.selector}. Correct the catalogue.`)
  const { text, control } = parts(initial)
  return {
    argTypes: {
      ...(text && { text: { control: { type: 'text' }, description: 'The first text of the example. Try a long name.' } }),
      ...(control && { disabled: { control: { type: 'boolean' }, description: 'The native disabled state of the first control.' } }),
      ...Object.fromEntries(attributes.map(({ name, values, default: fallback, description }) => [name, {
        control: { type: 'select' },
        options: ['', ...values!],
        labels: { '': fallback ? `Not set: ${fallback}` : 'Not set' },
        description,
      }])),
    },
    args: {
      ...(text && { text: text.data.trim() }),
      ...(control && { disabled: control.hasAttribute('disabled') }),
      ...Object.fromEntries(attributes.map(({ name }) => [name, initial.getAttribute(name) ?? ''])),
    },
    render(args: Record<string, string | boolean>) {
      const main = page('Playground', name, components[name])
      const root = document.createElement('div')
      root.className = 'demo stack'
      root.innerHTML = entry.markup
      const target = root.querySelector(entry.selector)!
      const { text, control } = parts(target)
      if (text) text.data = String(args.text)
      control?.toggleAttribute('disabled', Boolean(args.disabled))
      for (const { name } of attributes) {
        if (args[name]) target.setAttribute(name, String(args[name]))
        else target.removeAttribute(name)
      }
      main.append(root)
      setup?.(root)
      return main
    },
  }
}
