import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { frameworks, resolve } from './code-connect/build.mjs'
import { trace } from './drawings.mjs'
import { createHost } from './host.mjs'
import { bundle, componentSets, native } from './kit.mjs'

const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const manifest = json('dist/figma/manifest.json')
const code = read('dist/figma/' + manifest.main)
const built = json('dist/figma/tokens.json')
const catalogue = json('packages/ui/catalogue.json')
const source = read('figma/plugin.ts')
const kit = JSON.parse(code.match(/^const kit = (.*);$/m)[1])
const evaluate = script => figma => runInNewContext(script, { figma })
const plugin = evaluate(code)
/** The plugin with changed data, as a later build of the repository would have it. */
const changed = edit => { const copy = structuredClone(kit); edit(copy); return evaluate(bundle(copy, source)) }
const namespace = 'signal.folio.v1'

const entry = (name, attributes, extra = {}) => ({
  name, category: 'Data display', status: 'experimental', since: '0.2.0', selector: '.sg-' + name.toLowerCase().replaceAll(' ', '-'),
  styles: 'content', description: `About ${name}.`, anatomy: '', guidance: 'Guidance.', markup: '', react: name.replaceAll(' ', ''),
  attributes, story: `components-${name.toLowerCase().replaceAll(' ', '-')}--overview`, failure: '', ...extra,
})
const states = [5, 8, 9, 10].map(minute => ({ time: '10:0' + minute, lastTime: '10:05', latency: 88, summary: 'Summary.', threshold: 80, samples: [32, 36, null, 84, 91, 88, 40, 41, 42, 43, 44] }))
const severityValues = ['critical', 'major', 'minor', 'warning', 'indeterminate', 'cleared']
/** The entries that other engineers add. A real entry replaces the one here. */
const arriving = [
  entry('Severity', [{ name: 'data-severity', values: severityValues, description: '' }]),
  ...['Menu', 'Combobox', 'Time Range', 'Event Log', 'Topology', 'Text Area', 'Spinner', 'Disclosure', 'Code Block'].map(name => entry(name)),
  entry('Card', [{ name: 'data-inset', values: ['none'], description: '' }]),
].filter(({ name }) => !catalogue.some(item => item.name === name))
const everything = [...catalogue, ...arriving]
const all = componentSets(everything, states, 'https://example.test/').sets
const find = (sets, name) => sets.find(set => set.key === name)
const variant = (set, key) => set.variants.find(v => v.key === key)

test('the archive matches the import folder and has no network permission', () => {
  assert.deepEqual(manifest.networkAccess, { allowedDomains: ['none'] })
  for (const file of ['code.js', 'manifest.json', 'tokens.json', 'README.md']) {
    assert.equal(execFileSync('unzip', ['-p', 'dist/signal-figma.zip', file], { encoding: 'utf8', maxBuffer: 1e8 }), read('dist/figma/' + file))
  }
  assert.deepEqual(built.collections, kit.collections)
})

test('a fresh file has collections, aliases, scopes and code syntax', async () => {
  const host = createHost()
  assert.match(await host.run(plugin), /Created the Signal library/)
  const tokens = json('tokens/dist/tokens.json')
  assert.equal(host.collection('Reference').hiddenFromPublishing, true)
  assert(host.variables.filter(v => v.variableCollectionId === host.collection('Reference').id).every(v => !v.scopes.length))
  assert.deepEqual(host.collection('Size').modes.map(m => m.name), ['Comfortable', 'Compact'])
  assert.deepEqual(host.collection('Color').modes.map(m => m.name).slice(0, 4), ['Base light', 'Base dark', 'Folio light', 'Folio dark'])

  const hex = value => '#' + ['r', 'g', 'b'].map(c => Math.round(value[c] * 255).toString(16).padStart(2, '0')).join('')
  for (const [group, suffix] of [['color', ''], ['contrast', ', more contrast']]) {
    for (const [look, modes] of Object.entries(tokens[group])) for (const [mode, colors] of Object.entries(modes)) {
      const id = host.mode('Color', `${look[0].toUpperCase() + look.slice(1)} ${mode}${suffix}`)
      for (const [name, value] of Object.entries(colors)) {
        const variable = host.variable('Color', name)
        const alias = variable.valuesByMode[id]
        assert.equal(alias.type, 'VARIABLE_ALIAS', name)
        assert.equal(hex(Object.values(host.variables.find(v => v.id === alias.id).valuesByMode)[0]), value, `${name} ${look} ${mode}`)
        assert.equal(variable.codeSyntax.WEB, `var(--sg-${name})`)
        assert.equal(variable.description, tokens.descriptions[name])
      }
    }
  }
  const height = host.variable('Size', 'control-height')
  assert.deepEqual(Object.values(height.valuesByMode), [40, 32])
  assert.equal(height.scopes.join(), 'WIDTH_HEIGHT')
  assert.deepEqual(Object.values(host.variable('Color', 'radius').valuesByMode).slice(0, 4), [6, 6, 0, 0])
  assert.equal(host.variable('Color', 'display').valuesByMode[host.mode('Color', 'Folio light')], 'Georgia')
  assert.deepEqual(host.texts.map(s => s.name), Object.keys(tokens.scale).filter(n => n.startsWith('type-')).map(n => n.replace('-', '/')))
  assert(host.texts.every(s => s.bound.fontFamily && s.bound.fontSize && s.bound.lineHeight))
  assert.equal(host.effects[0].name, 'elevation')
  assert.equal(host.effects[0].effects[0].color.a, 0.14)
})

test('each entry has a set with its description, documentation link and properties', async () => {
  const host = createHost()
  await host.run(plugin)
  for (const item of catalogue) {
    const set = host.set(item.name)
    assert.ok(set, item.name)
    assert(set.description.startsWith(item.description))
    for (const { situation } of item.avoidWhen ?? []) assert(set.description.includes(situation))
    assert.match(set.documentationLinks[0].uri, /^https:\/\/.*\/component-[a-z-]+\.html$/)
    assert.equal(new Set(set.children.map(c => c.name)).size, set.children.length)
  }
  const action = host.set('Action')
  assert.deepEqual(Object.values(action.componentPropertyDefinitions).map(p => p.type), ['TEXT', 'BOOLEAN'])
  const label = action.children[0].findAll(n => n.name === 'label')[0]
  assert.match(label.componentPropertyReferences.characters, /^label#/)
  assert.equal(action.children[0].name, 'variant=default, size=default, interaction=rest')
  assert.equal(action.children[0].bound.minHeight, host.variable('Size', 'control-height').id)
})

test('variant names come from the catalogue or from the list of native states, and no value is missing', () => {
  for (const set of all) {
    const item = everything.find(e => e.name === set.entry)
    const attributes = Object.fromEntries((item.attributes ?? []).map(a => [a.name.replace(/^(data|aria)-/, ''), a.values ?? []]))
    if (set.key === 'Topology Node') attributes.state = everything.find(e => e.name === 'Status').attributes[0].values
    if (set.key === 'Event Log Row') attributes.severity = severityValues
    for (const { name } of set.variants) for (const part of name.split(', ')) {
      const [property, value] = part.split('=')
      // "example" shows different content of one component. It has no equivalent in code.
      if (property === 'example' || value === 'default') continue
      const allowed = [...(native[property] ?? []), ...(attributes[property] ?? []), ...(attributes[property]?.includes('true') ? ['false'] : [])]
      assert(allowed.includes(value), `${set.key}: ${part}`)
    }
    if (set.key !== set.entry) continue
    for (const a of item.attributes ?? []) {
      if (a.on || ['aria-busy', 'aria-disabled'].includes(a.name) || !/^(data|aria)-/.test(a.name)) continue
      for (const value of a.values ?? []) assert(set.variants.some(v => v.name.includes(`${a.name.replace(/^(data|aria)-/, '')}=${value}`)), `${set.key} ${a.name}=${value}`)
    }
    assert(!set.variants.some(v => /interaction=busy/.test(v.name)) || attributes.busy, set.key)
  }
})

test('state drawings follow status.css, and stale or unknown is never green', () => {
  const css = read('packages/ui/src/styles/status.css')
  const status = find(all, 'Status')
  const success = new Set()
  for (const { key, spec } of status.variants) {
    const [property, value] = key === 'base' ? ['tone', 'neutral'] : key.split('=')
    const rule = css.split('}').find(block => block.includes('--_ink') && block.includes(`data-${property}="${value}"`))
    const ink = rule?.match(/--_ink: var\(--sg-([\w-]+)\)/)[1] ?? 'muted'
    const fill = rule?.match(/--_fill: var\(--sg-([\w-]+)\)/)[1] ?? 'subtle'
    assert.deepEqual([spec.children[0].ink, spec.children[1].color, spec.fill], [ink, ink, fill], key)
    if (ink === 'success') success.add(value)
  }
  assert.deepEqual([...success].sort(), ['cleared', 'normal', 'success'])
  const shape = key => variant(status, key).spec.children[0].shape
  assert.deepEqual(['state=warning', 'state=critical', 'state=normal', 'state=stale', 'state=unknown', 'state=maintenance', 'state=acknowledged', 'state=suppressed', 'tone=info'].map(shape),
    ['triangle', 'diamond', 'disc', 'dotted', 'square', 'target', 'check', 'dash', 'ring'])
  for (const { spec } of find(all, 'Topology Node').variants.filter(v => /stale|unknown/.test(v.key))) assert.equal(spec.stroke.color, 'muted')
})

test('severity bars show the rank', () => {
  const ranks = Object.fromEntries(find(all, 'Severity').variants.map(({ key, spec }) =>
    [key, spec.children[0].children?.filter(bar => bar.opacity === 1).length]))
  assert.deepEqual(ranks, { 'severity=critical': 4, 'severity=major': 3, 'severity=minor': 2, 'severity=warning': 1, base: 0, 'severity=cleared': undefined })
})

test('a missing value makes a gap and never a zero', () => {
  assert.equal(trace([1, null, 3, 4], i => i, v => v), 'M0.0 1.0M2.0 3.0L3.0 4.0')
  const plot = key => variant(find(kit.sets, 'Trend'), key).spec.children.find(c => c.name === 'plot').children
  const one = plot('base').find(c => c.name === 'series 1').svg
  assert.equal(one.match(/M/g).length, 2)
  assert.equal(one.match(/<circle/g).length, 5)
  const two = plot('example=two-series').filter(c => c.name.startsWith('series'))
  assert.equal(two.length, 2)
  assert(two.every(({ svg }) => svg.match(/d="([^"]+)"/)[1].match(/M/g).length > 1))
  assert.notEqual(two[0].ink, two[1].ink)
})

test('drawings of the new components work, and an unknown entry gets a generic set', async () => {
  const custom = entry('Heat Map', [{ name: 'data-scale', values: ['linear', 'log'], default: 'linear', description: '' }, { name: 'aria-label', description: '' }])
  const { sets, warnings } = componentSets([...everything, custom], states, 'https://example.test/')
  assert.deepEqual(find(sets, 'Heat Map').variants.map(v => v.name), ['scale=linear', 'scale=log'])
  assert.deepEqual(warnings.filter(w => w.startsWith('Heat Map')), [])
  const host = createHost()
  assert.match(await host.run(changed(copy => { copy.sets = sets })), /Created/)
  for (const { name } of [...everything, custom]) assert.ok(host.set(name), name)
  assert.deepEqual(find(sets, 'Combobox').variants.map(v => v.key), ['base', 'open=true', 'example=no-matches, open=true', 'open=true, status=loading', 'open=true, status=error'])
  assert.ok(host.set('Menu Item') && host.set('Event Log Row') && host.set('Topology Node'))
  assert.match(await host.run(changed(copy => { copy.sets = sets })), /No changes/)
})

test('a second run changes nothing', async () => {
  const host = createHost()
  await host.run(plugin)
  const before = host.state()
  assert.equal(await host.run(plugin), 'No changes. This file matches the repository build.')
  assert.equal(host.state(), before)
})

test('a changed token updates in place, and a review does not write', async () => {
  const host = createHost()
  await host.run(plugin)
  const ids = host.nodes().map(n => n.id)
  const height = host.variable('Size', 'control-height')
  const next = changed(copy => {
    copy.collections[2].variables.find(v => v.name === 'control-height').values.compact = 30
    copy.collections[0].variables.find(v => v.name === 'slate/900').values.value = '#101010'
  })
  const before = host.state()
  const report = await host.run(next, 'review')
  assert.match(report, /Size {2}control-height {2}Compact {2}32 → 30/)
  assert.match(report, /Reference {2}slate\/900 {2}Value {2}#132536 → #101010/)
  assert.equal(host.state(), before)
  assert.match(await host.run(next), /Made 2 changes/)
  assert.equal(height.valuesByMode[host.mode('Size', 'Compact')], 30)
  assert.deepEqual(host.nodes().map(n => n.id), ids)
})

test('a changed drawing updates layers in place, adds a variant and retires a removed one', async () => {
  const host = createHost()
  await host.run(plugin)
  const action = host.set('Action')
  const [first] = action.children
  const label = first.findAll(n => n.name === 'label')[0]
  const quiet = action.children.find(c => c.name === 'variant=quiet, size=small, interaction=rest')
  const instance = quiet.createInstance()
  const next = changed(copy => {
    const set = find(copy.sets, 'Action')
    set.variants[0].spec.children.find(c => c.name === 'label').color = 'accent'
    set.variants = set.variants.filter(v => v.key !== 'size=small, variant=quiet')
    // A new property gives each variant a new name. The identity stays.
    for (const v of set.variants) v.name += ', shape=default'
    set.variants.push({ ...set.variants[0], key: 'shape=round', name: 'variant=default, size=default, interaction=rest, shape=round' })
  })
  await host.run(next, 'review')
  assert.equal(first.name, 'variant=default, size=default, interaction=rest')
  await host.run(next)
  assert.equal(first.name, 'variant=default, size=default, interaction=rest, shape=default')
  assert.equal(host.color(label.fills[0]), 'accent')
  assert.equal(label.parent, first)
  assert(action.children.some(c => c.name.endsWith('shape=round')))
  assert.equal(quiet.removed, false)
  assert.equal(quiet.parent.name, 'Retired')
  assert.equal(instance.main, quiet)
  assert.match(await host.run(next), /No changes/)
})

test('the work of a designer stays', async () => {
  const host = createHost()
  const { figma } = host
  const mine = figma.createFrame()
  mine.name = 'Shift overview'
  const local = figma.variables.createVariableCollection('Product')
  figma.variables.createVariable('gap', local, 'FLOAT').setValueForMode(local.defaultModeId, 3)
  await host.run(plugin)

  const badge = host.set('Badge').children[0]
  const note = figma.createText()
  badge.appendChild(note)
  const label = badge.findAll(n => n.name === 'label')[0]
  label.opacity = 0.5
  host.set('Metric').name = 'Our metric'
  const inside = figma.createFrame()
  const legend = host.set('Trend').children[0].findAll(n => n.name === 'legend')[0]
  legend.appendChild(inside)
  assert.match(await host.run(plugin), /No changes/)

  await host.run(changed(copy => {
    find(copy.sets, 'Badge').variants[0].spec.fill = 'selected'
    const trend = variant(find(copy.sets, 'Trend'), 'base').spec
    trend.children = trend.children.filter(c => c.name !== 'legend')
  }))
  assert.equal(host.color(badge.fills[0]), 'selected')
  assert.equal(label.opacity, 0.5)
  assert.equal(note.parent, badge)
  assert.equal(inside.removed, false)
  assert.equal(legend.visible, false)
  assert(host.sets().some(s => s.name === 'Our metric'))
  assert.equal(mine.parent, host.page)
  assert.deepEqual(host.variables.filter(v => v.variableCollectionId === local.id).map(v => v.name), ['gap'])

  const conflict = createHost()
  await conflict.run(plugin)
  const size = conflict.collection('Size')
  conflict.figma.variables.createVariable('space-9', size, 'FLOAT')
  const adds = changed(copy => copy.collections[2].variables.push({ ...copy.collections[2].variables[0], key: 'size/space-9', name: 'space-9' }))
  assert.match(await conflict.run(adds), /Rename the variable space-9 in Size/)
})

test('a plan with fewer modes gets the modes that fit and a clear message', async () => {
  const one = createHost({ modeLimit: 1 })
  const report = await one.run(plugin)
  assert.match(report, /Color: the plan of this file permits 1 mode for each collection\. Not in this file: Base dark; Folio light/)
  assert.match(report, /Size: the plan .* Not in this file: Compact/)
  const [mode] = one.collection('Color').modes
  assert.equal(mode.name, 'Base light')
  const names = v => one.variables.find(x => x.id === v.valuesByMode[mode.modeId].id).name
  assert.equal(names(one.variable('Color', 'text')), 'slate/900')
  assert.equal(names(one.variable('Color', 'dark/text')), 'slate/100')
  assert.equal(one.sets().length, kit.sets.length)
  const before = one.state()
  assert.match(await one.run(plugin), /No changes/)
  assert.equal(one.state(), before)

  // The plan changes later.
  one.modeLimit = 10
  await one.run(plugin)
  assert.equal(one.collection('Color').modes.length, 8)
  assert.equal(names(one.variable('Color', 'dark/text')), 'slate/100')

  const four = createHost({ modeLimit: 4 })
  await four.run(plugin)
  assert.deepEqual(four.collection('Color').modes.map(m => m.name), ['Base light', 'Base dark', 'Folio light', 'Folio dark'])
})

/** A file as the first release left it. */
function oldFile(single) {
  const host = createHost({ modeLimit: single ? 1 : 10 })
  const { figma } = host
  const owner = 'signal-folio-v1'
  const mark = (node, value) => node.setSharedPluginData(namespace, owner, value)
  const collection = figma.variables.createVariableCollection('Signal · Folio')
  mark(collection, 'tokens')
  collection.renameMode(collection.defaultModeId, 'Light')
  if (single) collection.setSharedPluginData(namespace, 'singleMode', 'yes')
  else collection.addMode('Dark')
  const add = (name, type, value) => {
    const variable = figma.variables.createVariable(name, collection, type)
    mark(variable, name)
    for (const { modeId } of collection.modes) variable.setValueForMode(modeId, value)
    return variable
  }
  const black = { r: 0, g: 0, b: 0 }
  const colors = single ? [add('light/sg/warning', 'COLOR', black), add('dark/sg/warning', 'COLOR', black)] : [add('sg/warning', 'COLOR', black)]
  const sizes = [add('sg/space-1', 'FLOAT', 4), add('sg/type/display', 'FLOAT', 36), add('sg/radius', 'FLOAT', 0)]
  const board = figma.createFrame()
  mark(figma.root, board.id)
  const shelf = figma.createFrame()
  shelf.name = 'Components · light'
  board.appendChild(shelf)
  const make = (name, values) => {
    const section = figma.createFrame()
    section.name = name
    shelf.appendChild(section)
    const set = figma.combineAsVariants(values.map(value => {
      const component = figma.createComponent()
      component.name = 'State=' + value
      const text = figma.createText()
      text.name = value
      component.appendChild(text)
      return component
    }), section)
    set.name = 'Signal / ' + name + (single ? ' / light' : '')
    return set
  }
  return { host, colors, sizes, action: make('Action', ['Primary', 'Secondary', 'Quiet', 'Pending']), dialog: make('Dialog', ['Inspect', 'Stale']) }
}

test('a file of the first release keeps its ids and gets the names in code', async () => {
  for (const single of [false, true]) {
    const { host, colors, sizes, action, dialog } = oldFile(single)
    const [primary, secondary, , pending] = action.children
    const [text] = primary.children
    const instance = secondary.createInstance()
    const stale = dialog.children[1]
    const before = host.state()
    assert.match(await host.run(plugin, 'review'), /library of the first release/)
    assert.equal(host.state(), before)
    assert.match(await host.run(plugin), /Made \d+ changes/)

    assert.equal(primary.name, 'variant=primary, size=default, interaction=rest')
    assert.equal(secondary.name, 'variant=default, size=default, interaction=rest')
    assert.equal(pending.name, 'variant=default, size=default, interaction=busy')
    assert.equal(instance.main, secondary)
    assert.equal(primary.parent, action)
    assert.equal(action.name, 'Signal / Action')
    assert.equal(text.parent, primary)
    assert.equal(text.name, 'label')
    assert.equal(stale.parent.name, 'Retired')

    assert.deepEqual(colors.map(v => v.name), single ? ['warning', 'dark/warning'] : ['warning'])
    assert.equal(host.collection('Color').modes[0].name, 'Folio light')
    const [space, display, radius] = sizes
    assert.equal(Object.values(space.valuesByMode)[0].id, host.variable('Size', 'space-1').id)
    assert.equal(Object.values(display.valuesByMode)[0].id, host.variable('Size', 'type/heading/size').id)
    assert.equal(radius.name, 'radius')
    assert.equal(host.sets().length, kit.sets.length)
    const after = host.state()
    assert.match(await host.run(plugin), /No changes|matches the repository/)
    assert.equal(host.state(), after)
  }
})

test('a file without the usual fonts gets a substitute, and a file without Inter gets a clear message', async () => {
  const plain = createHost({ fonts: ['Inter'] })
  await plain.run(plugin)
  assert.equal(plain.variable('Color', 'mono').valuesByMode[plain.mode('Color', 'Base light')], 'Inter')
  assert.match(await createHost({ fonts: ['Arial'] }).run(plugin), /Enable the font Inter/)
})

test('Code Connect templates use names of the catalogue and of the library', async () => {
  const wanted = []
  for (const framework of Object.keys(frameworks)) {
    for (const file of readdirSync('figma/code-connect/' + framework)) {
      const template = read(`figma/code-connect/${framework}/${file}`)
      const name = template.match(/^\/\/ url=signal:(.+)$/m)[1]
      const item = everything.find(e => e.name === name)
      const set = find(all, name)
      assert.ok(item && set, `${file}: ${name}`)
      wanted.push(name)
      const component = template.match(/^\/\/ component=(.+)$/m)[1]
      assert.equal(component, framework === 'react' ? item.react : item.selector.split('.').at(-1))
      assert.match(resolve(template, { file: 'https://www.figma.com/design/KEY/Signal', nodes: { [name]: '12:34' } }), /^\/\/ url=https:\/\/www\.figma\.com\/design\/KEY\/Signal\?node-id=12-34$/m)

      const { outputText } = ts.transpileModule(template, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } })
      for (const v of set.variants) {
        const values = Object.fromEntries(v.name.split(', ').map(part => part.split('=')))
        const selectedInstance = {
          getString(property) { assert.equal(set.properties[property]?.type, 'TEXT', `${file} ${property}`); return set.properties[property].value },
          getEnum(property, options) {
            if (!(property in values)) assert.fail(`${file}: the set has no property ${property}`)
            assert(values[property] in options, `${file}: no value for ${property}=${values[property]}`)
            return options[values[property]]
          },
          findText(layer) { const found = v.spec.children.find(c => c.name === layer); assert.ok(found, file); return { textContent: found.value } },
        }
        const exports = {}
        runInNewContext(outputText, { exports, require: id => { assert.equal(id, 'figma'); return { default: { selectedInstance, code: String.raw }, __esModule: true } } })
        const { example } = exports.default
        assert.doesNotMatch(example, /undefined|null/)
        for (const property of ['variant', 'size', 'state', 'severity']) {
          if (values[property] && values[property] !== 'default') assert(example.includes(`${property}="${values[property]}"`), `${file} ${v.name}: ${example}`)
        }
      }
    }
  }
  assert.throws(() => resolve('// url=signal:Action', { file: '', nodes: {} }), /no node for "Action"/)
  const host = createHost()
  await host.run(plugin)
  const shown = await host.run(plugin, 'links')
  for (const name of wanted.filter(name => host.set(name))) assert(shown.includes(`"${name}": "${host.set(name).id}"`))
})

test('comparison controls show Apply and a partially selected table without changing sort keys', () => {
  for (const { spec } of find(kit.sets, 'Time Range').variants) {
    const fields = spec.children.find(child => child.name === 'fields')
    assert.equal(fields.align, 'end', 'Apply aligns with the bottom of the time inputs')
    assert(fields.children.some(child => child.of === 'Action' && child.props.label === 'Apply'))
  }
  const table = find(kit.sets, 'Table')
  for (const key of ['base', 'sort=ascending', 'sort=descending']) assert(variant(table, key))
  const [head, north, other] = variant(table, 'example=selection').spec.children
  assert.equal(head.children[0].children[0].name, 'mixed')
  assert.equal(north.fill, 'selected')
  assert.equal(north.children[0].children[0].variant, 'checked=true')
  assert.equal(other.children[0].children[0].variant, 'base')
})

test('Folio exports all sheets on a single-mode plan and removes the temporary board', async () => {
  assert.doesNotMatch(JSON.stringify(kit.sets), /No drawing yet/)
  const host = createHost({ modeLimit: 1 })
  await host.run(plugin)
  const before = host.state()
  const create = host.figma.createFrame
  const exported = []
  host.figma.createFrame = () => Object.assign(create(), {
    async exportAsync() { exported.push(this.name); return new Uint8Array([1]) },
  })
  host.figma.base64Encode = () => 'AQ=='
  assert.match(await host.run(plugin, 'export'), /Save documentation captures/)
  assert.equal(exported.length, 5)
  assert.equal(host.state(), before)
})

test('export layers have distinct names so drawings cannot overwrite their captions', () => {
  function check(node) {
    if (!node.children) return
    assert.equal(new Set(node.children.map(c => c.name)).size, node.children.length, node.name)
    node.children.forEach(check)
  }
  Object.values(kit.presentation.sheets).forEach(check)
})
