// Turn tokens and the catalogue into the data that the plugin applies to a Figma file.
// This file is pure: scripts/figma.mjs reads the files and writes the result.
import ts from 'typescript'
import { drawings, generic, header, parts, previews } from './drawings.mjs'
import { oldValues } from './migrations.mjs'

/** Properties that come from HTML or from a helper, and not from an attribute in the catalogue. */
export const native = {
  interaction: ['rest', 'hover', 'focus', 'disabled', 'busy'],
  checked: ['false', 'true'],
  open: ['false', 'true'],
  selected: ['false', 'true'],
  status: ['ready', 'loading', 'error'],
}

// CSS sizes text in rem. Figma has px only, and a browser has a default root size of 16 px.
const root = 16
const px = ({ value, unit }) => unit === 'rem' ? value * root : value
const title = text => text[0].toUpperCase() + text.slice(1)

function scopes(name) {
  if (/^(border|control-border|focus)$/.test(name)) return ['STROKE_COLOR']
  if (/^on-/.test(name)) return ['TEXT_FILL', 'SHAPE_FILL']
  if (/(^|-)bg$|^(surface|subtle|selected|overlay)$/.test(name)) return ['FRAME_FILL', 'SHAPE_FILL']
  return ['ALL_FILLS', 'STROKE_COLOR']
}

function walk(node, path = []) {
  if ('$value' in node) return [[path, node.$value]]
  return Object.entries(node).flatMap(([key, child]) => key.startsWith('$') ? [] : walk(child, [...path, key]))
}
const roles = file => Object.fromEntries(walk(file.sg).map(([path, value]) => [path.join('-'), value]))

/**
 * @param tokens tokens/dist/tokens.json
 * @param sources The DTCG files: reference, foundation, system.light, density.compact, themes['folio.light'], contrast.light and so on.
 */
export function variables(tokens, sources) {
  const palette = Object.fromEntries(walk(sources.reference.palette).map(([path, value]) => [path.join('/'), value.hex]))
  const describe = name => tokens.descriptions[name] ?? ''
  const css = name => `var(--sg-${name})`

  function alias(look, mode, contrast, name) {
    const files = [
      ...(contrast ? [sources.contrast[mode]] : []),
      ...(look === 'base' ? [] : [sources.themes[`${look}.${mode}`]]),
      sources.system[mode],
    ].map(roles)
    let value = `{sg.${name}}`
    while (/^\{sg\./.test(value)) {
      const role = value.slice(4, -1).replaceAll('.', '-')
      value = files.find(file => role in file)?.[role]
    }
    const expected = tokens[contrast ? 'contrast' : 'color'][look][mode][name]
    const key = typeof value === 'string' && value.slice('{palette.'.length, -1).replaceAll('.', '/')
    const hex = key ? palette[key] : value?.hex
    if (hex !== expected) throw Error(`Figma variables: ${name} in ${look} ${mode} is ${hex} in tokens/ and ${expected} in tokens/dist. Run pnpm tokens.`)
    return key ? { alias: 'reference/' + key } : hex
  }

  const looks = Object.keys(tokens.color)
  // A plan can limit the number of modes. The first modes in this list have priority.
  const colorModes = [false, true].flatMap(contrast => looks.flatMap(look => ['light', 'dark'].map(mode => ({
    key: [look, mode, ...(contrast ? ['more'] : [])].join('/'),
    name: `${title(look)} ${mode}${contrast ? ', more contrast' : ''}`,
    look, mode, contrast,
  }))))
  const across = (modes, value) => Object.fromEntries(modes.map(mode => [mode.key, value(mode)]))

  const color = Object.keys(tokens.color.base.light).map(name => ({
    key: 'color/' + name, name, type: 'COLOR', scopes: scopes(name), description: describe(name), code: css(name),
    values: across(colorModes, m => alias(m.look, m.mode, m.contrast, name)),
  }))

  const sizeModes = [{ key: 'comfortable', name: 'Comfortable' },
    ...Object.keys(tokens.density).map(key => ({ key, name: title(key) }))]
  const foundation = roles(sources.foundation)
  const density = Object.fromEntries(Object.entries(sources.density).map(([key, file]) => [key, roles(file)]))
  const size = []
  const text = []
  const effects = []
  const skipped = {}
  const themed = name => Object.values(tokens.themes).some(theme => name in theme)
  const themeSource = (look, name) => look === 'base' ? undefined : roles(sources.themes[look])[name]

  for (const [name, { type, source }] of Object.entries(tokens.scale)) {
    const common = { description: describe(name), code: css(name) }
    if (type === 'color') {
      const value = { hex: source.hex ?? '#' + source.components.map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join(''), alpha: source.alpha ?? 1 }
      color.push({ key: 'color/' + name, name, type: 'COLOR', scopes: scopes(name), ...common, values: across(colorModes, () => value) })
    } else if (type === 'dimension') {
      const scope = name.includes('radius') ? 'CORNER_RADIUS' : name.includes('height') ? 'WIDTH_HEIGHT' : 'GAP'
      const entry = { name, type: 'FLOAT', scopes: [scope], ...common }
      if (themed(name)) color.push({ key: 'color/' + name, ...entry, values: across(colorModes, m => px(themeSource(m.look, name) ?? source)) })
      else size.push({ key: 'size/' + name, ...entry,
        values: across(sizeModes, m => px(density[m.key]?.[name] ?? source)) })
    } else if (type === 'fontFamily') {
      color.push({ key: 'color/' + name, name, type: 'STRING', scopes: ['FONT_FAMILY'], ...common,
        values: across(colorModes, m => ({ fonts: themeSource(m.look, name) ?? source })) })
    } else if (type === 'typography') {
      const style = name.replace('-', '/')
      const family = foundation[name].fontFamily.slice('{sg.'.length, -1).replaceAll('.', '-')
      // CSS has one variable for the complete font, so these two variables have no code syntax.
      for (const [part, scope, value] of [
        ['size', 'FONT_SIZE', px(source.fontSize)],
        ['line-height', 'LINE_HEIGHT', px(source.fontSize) * source.lineHeight],
      ]) size.push({ key: `size/${style}/${part}`, name: `${style}/${part}`, type: 'FLOAT', scopes: [], code: '',
        description: `The ${scope.toLowerCase().replace('_', ' ')} of the text style ${style}. Use the style.`,
        values: across(sizeModes, () => Math.round(value * 1000) / 1000) })
      text.push({ key: style, description: `${describe(name)}\nfont: ${css(name)}`, family: 'color/' + family,
        size: px(source.fontSize), lineHeight: Math.round(px(source.fontSize) * source.lineHeight * 1000) / 1000,
        weight: source.fontWeight, spacing: px(source.letterSpacing) })
    } else if (type === 'shadow') {
      effects.push({ key: name, description: `${describe(name)}\nbox-shadow: ${css(name)}`,
        color: { components: source.color.components, alpha: source.color.alpha ?? 1 },
        x: px(source.offsetX), y: px(source.offsetY), blur: px(source.blur), spread: px(source.spread) })
    } else if (type === 'border') {
      size.push({ key: `size/${name}-width`, name: `${name}-width`, type: 'FLOAT', scopes: ['STROKE_FLOAT'], code: '',
        description: `The line width of the CSS variable ${css(name)}.`, values: across(sizeModes, () => px(source.width)) })
    } else skipped[name] = `Figma has no variable or style for the type ${type}.`
  }
  const dialog = color.find(v => v.name === 'radius')
  if (dialog) color.push({ ...dialog, key: 'color/radius-dialog', name: 'radius-dialog', code: 'calc(2 * var(--sg-radius))',
    description: 'Corners of a dialog: two times the radius.', values: Object.fromEntries(Object.entries(dialog.values).map(([mode, v]) => [mode, 2 * v])) })

  return {
    collections: [
      { key: 'reference', name: 'Reference', hidden: true, modes: [{ key: 'value', name: 'Value' }],
        variables: Object.entries(palette).map(([name, hex]) => ({ key: 'reference/' + name, name, type: 'COLOR', scopes: [], code: '',
          description: 'A raw color. Use a variable from the Color collection.', values: { value: hex } })) },
      { key: 'color', name: 'Color', modes: colorModes.map(({ key, name, mode }) => ({ key, name, mode })), variables: color },
      { key: 'size', name: 'Size', modes: sizeModes, variables: size },
    ],
    text, effects, skipped,
  }
}

/** The variant properties that the attributes of an entry give, with the default value first. */
export function axes(entry) {
  const result = {}
  for (const { name, on, values = [], default: fallback } of entry.attributes ?? []) {
    const property = name.match(/^(?:data|aria)-([\w-]+)$/)?.[1]
    const usable = values.filter(value => /^[\w-]+$/.test(value))
    if (!property || !usable.length) continue
    const first = usable.includes(fallback) ? fallback
      : usable.every(value => value === 'true' || value === 'false') ? 'false' : 'default'
    result[property] = { attribute: name, on, values: [first, ...usable.filter(value => value !== first)] }
  }
  return result
}

const refs = spec => [...(spec.of ? [spec.of] : []), ...(spec.children ?? []).flatMap(refs)]

/** The identity of a variant leaves out default values, so a new property does not change it. */
export function identity(props, properties) {
  return Object.keys(props).filter(name => props[name] !== properties[name][0]).sort()
    .map(name => `${name}=${props[name]}`).join(', ') || 'base'
}

/** Stop the build when a drawing names a variant, a property or a layer that cannot exist. */
function check(sets, set, spec) {
  if (spec.of) {
    const target = sets.find(s => s.key === spec.of)
    if (!target?.variants.some(v => v.key === spec.variant)) throw Error(`${set.key}: ${spec.of} has no variant "${spec.variant}".`)
    for (const name of Object.keys(spec.props)) if (!target.properties[name]) throw Error(`${set.key}: ${spec.of} has no property "${name}".`)
  }
  for (const name of Object.values(spec.refs ?? {})) if (!set.properties[name]) throw Error(`${set.key}: the property "${name}" is not declared.`)
  // A property has one default for all variants, so a layer with a different text would lose it.
  const bound = spec.refs?.characters
  if (bound && set.properties[bound].value !== spec.value) throw Error(`${set.key}: the layer "${spec.name}" and the property "${bound}" have different texts.`)
  const names = (spec.children ?? []).map(child => child.name)
  if (new Set(names).size !== names.length) throw Error(`${set.key}: two layers in "${spec.name}" have the same name.`)
  spec.children?.forEach(child => check(sets, set, child))
}

export function componentSets(catalogue, states, site) {
  const warnings = []
  const entries = new Map(catalogue.map(entry => [entry.name, entry]))
  const sets = []

  function describe(entry) {
    return [entry.description,
      entry.useWhen?.length ? 'Use when:\n' + entry.useWhen.map(line => '- ' + line).join('\n') : entry.guidance,
      entry.avoidWhen?.length ? 'Do not use when:\n' + entry.avoidWhen.map(({ situation, instead }) => `- ${situation} Instead: ${instead}`).join('\n') : '',
      `Code: ${entry.selector}${entry.react ? `, <${entry.react}> in @signal/react` : ''}. Status: ${entry.status}.`,
    ].filter(Boolean).join('\n\n')
  }

  function add(name, entry, drawing, extra) {
    const available = axes(entry)
    const drawn = drawing({ entry, axes: available, states, catalogue: entries })
    const variants = [...drawn.variants]
    if (extra) {
      // Each value in the catalogue gets a variant, also when a drawing does not know it.
      for (const [property, { attribute, on, values }] of Object.entries(available)) {
        if (on || drawn.covers?.includes(attribute)) continue
        const missing = values.slice(1).filter(value => !variants.some(v => v[property] === value))
        if (missing.length && drawing !== generic) warnings.push(`${name}: the drawing does not show ${attribute}="${missing.join('|')}".`)
        variants.push(...missing.map(value => ({ [property]: value })))
      }
    }
    const properties = {}
    for (const variant of variants) for (const [property, value] of Object.entries(variant)) {
      const first = available[property]?.values[0] ?? native[property]?.[0] ?? 'default'
      properties[property] ??= [first]
      if (!properties[property].includes(value)) properties[property].push(value)
    }
    if (!Object.keys(properties).length) properties.interaction = ['rest']
    const full = variants.map(variant => Object.fromEntries(Object.entries(properties).map(([property, [first]]) => [property, variant[property] ?? first])))
    const seen = new Set()
    const made = full.map((props, index) => {
      const key = identity(props, properties)
      if (seen.has(key)) throw Error(`${name}: two variants have the identity "${key}".`)
      seen.add(key)
      return { key, name: Object.entries(props).map(([property, value]) => `${property}=${value}`).join(', '),
        spec: drawn.draw({ ...variants[index], ...props }) }
    })
    sets.push({
      key: name, name: 'Signal / ' + name, entry: entry.name, category: entry.category,
      description: describe(entry), link: `${site}component-${entry.story.slice('components-'.length).split('--')[0]}.html`,
      properties: drawn.properties ?? {}, variants: made, old: oldValues[name] ?? {},
    })
  }

  for (const entry of catalogue) {
    for (const [name, drawing] of Object.entries(parts[entry.name] ?? {})) add(name, entry, drawing, false)
    add(entry.name, entry, drawings[entry.name] ?? generic, true)
  }

  // A set comes after the sets of its nested instances.
  const ordered = []
  function visit(set, path = []) {
    if (ordered.includes(set)) return
    if (path.includes(set.key)) throw Error('Nested instances make a circle: ' + [...path, set.key].join(' > '))
    for (const key of new Set(set.variants.flatMap(v => refs(v.spec)))) {
      const target = sets.find(s => s.key === key)
      if (!target) throw Error(`${set.key}: there is no set "${key}".`)
      visit(target, [...path, set.key])
    }
    ordered.push(set)
  }
  sets.forEach(set => visit(set))
  for (const set of sets) for (const variant of set.variants) check(sets, set, variant.spec)
  return { sets: ordered, warnings }
}

export function createKit({ tokens, sources, catalogue, states, mark, site }) {
  const { sets, warnings } = componentSets(catalogue, states, site)
  const entries = new Map(catalogue.map(entry => [entry.name, entry]))
  const kit = { ...variables(tokens, sources), sets, header: header(mark) }
  kit.previews = previews({ states, catalogue: entries, axes: {} }, kit.collections[1].modes.slice(0, 4))
  for (const { spec } of kit.previews) check(sets, { key: spec.name, properties: {} }, spec)
  return { kit, warnings }
}

export function bundle(kit, source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2017, alwaysStrict: true },
  })
  return `(function () {\n"use strict";\nconst kit = ${JSON.stringify(kit)};\n${outputText}\n})();`
}

/** A short inventory for the archive, so that no document has a count that a person typed. */
export function inventory(kit) {
  const variants = kit.sets.reduce((sum, set) => sum + set.variants.length, 0)
  return `
## Contents of this build

The build wrote this section.

| Item | Contents |
| --- | --- |
${kit.collections.map(c => `| Collection ${c.name} | ${c.variables.length} variables, ${c.modes.length} ${c.modes.length === 1 ? 'mode' : 'modes'}: ${c.modes.map(m => m.name).join('; ')} |`).join('\n')}
| Text styles | ${kit.text.map(s => s.key).join(', ')} |
| Effect styles | ${kit.effects.map(s => s.key).join(', ')} |
| Component sets | ${kit.sets.length} sets with ${variants} variants |
| Tokens without a Figma equivalent | ${Object.keys(kit.skipped).join(', ')} |
`
}
