// Flatten instance overrides only on the export board. Library instances stay connected.
import { createHash } from 'node:crypto'

const frame = (name, dir, children, options = {}) => ({ type: 'frame', name, dir, gap: 20, children, ...options })
const heading = value => ({ type: 'text', name: 'heading', value, style: 'label', color: 'text' })

export function presentation(kit) {
  const sets = new Map(kit.sets.map(set => [set.key, set]))
  const variables = new Map(kit.collections.flatMap(c => c.variables.map(v => [v.key, v.values])))
  function resolve(name, mode) {
    const values = variables.get(name)
    const value = values[mode] ?? values.comfortable ?? values.value
    return value?.alias ? resolve(value.alias, mode) : value
  }
  function expand(spec, mode, props = {}) {
    if (spec.type === 'instance') {
      const { of, variant, props: overrides, name, x, y, fillW } = spec
      const set = sets.get(of)
      const defaults = Object.fromEntries(Object.entries(set.properties).map(([k, p]) => [k, p.value]))
      const main = set.variants.find(v => v.key === variant).spec
      return expand({ ...main, name, x, y, fillW: fillW ?? main.fillW }, mode, { ...defaults, ...overrides })
    }
    const { refs, children, ...node } = spec
    if (refs?.visible && !props[refs.visible]) return null
    if (refs?.characters) node.value = props[refs.characters]
    if (children) node.children = children.map(child => expand(child, mode, props)).filter(Boolean)
    const color = name => resolve('color/' + name, mode)
    if (node.radius) { node.corner = color(node.radius); delete node.radius }
    for (const key of ['color', 'ink']) if (node[key]) node[key] = color(node[key])
    if (node.stroke) node.stroke = { ...node.stroke, color: color(node.stroke.color) }
    if (node.fill) {
      const layers = typeof node.fill === 'string' ? [[node.fill, 1]] : node.fill
      node.fill = layers.map(([name, opacity]) => {
        const value = color(name)
        return value.hex ? [value.hex, value.alpha * opacity] : [value, opacity]
      })
    }
    return node
  }
  const sample = (key, variant) => {
    const set = sets.get(key)
    return { type: 'instance', name: key, of: key, variant: variant ?? set.variants[0].key }
  }
  const card = (key, variant) => frame(key, 'column', [heading(key), sample(key, variant)], { w: 616, pad: 24, fill: 'surface' })
  const grid = cards => cards.flatMap((_, i) => i % 2 ? [] : [frame('Row ' + i, 'row', cards.slice(i, i + 2))])
  const sheet = (name, children, mode = 'folio/light') => expand(frame(name, 'column', [heading(name), ...children], { pad: 32, fill: 'bg' }), mode)
  const north = kit.previews.filter(p => p.mode.startsWith('folio/')).map(p => expand(frame(p.mode, 'column', [p.spec], { pad: 20, fill: 'bg' }), p.mode))
  const sheets = { 'north-07': frame('North 07', 'row', north, { gap: 0 }) }
  for (const look of ['light', 'dark']) {
    sheets[look] = sheet('Signal   /   Folio ' + look + '     ·     Component sets', grid(kit.sets.map(s => card(s.key))), 'folio/' + look)
  }
  sheets.advanced = sheet('Signal   /   Operations', grid([card('Combobox', 'open=true'), card('Time Range'), card('Event Log'), card('Topology')]))
  sheets.action = sheet('Signal   /   Action', ['primary', 'default', 'danger', 'quiet'].map(kind =>
    frame(kind, 'column', [heading(kind[0].toUpperCase() + kind.slice(1)), frame('States', 'row', ['rest', 'hover', 'focus', 'disabled', 'busy'].map(state =>
      frame(state, 'column', [heading(state), sample('Action', [state !== 'rest' && 'interaction=' + state, kind !== 'default' && 'variant=' + kind].filter(Boolean).join(', ') || 'base')], { w: 126 })
    ))], { pad: 16, fill: 'surface' })))
  const revision = createHash('sha256').update(JSON.stringify([sheets, kit.text, kit.effects, kit.collections])).digest('hex')
  return { revision, sheets }
}
