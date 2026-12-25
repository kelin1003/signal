import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))
const manifest = json('dist/figma/manifest.json')
const code = read('dist/figma/' + manifest.main)
const tokens = json('dist/figma/tokens.json')
const catalogue = json('packages/ui/catalogue.json')

// Minimal API double for the built development plugin. Figma owns layout,
// actual font rendering, instance inheritance and canvas interactions.
function file(singleMode = false) {
  const collections = []
  const variables = []
  const sets = []
  const bindings = []
  function record() {
    const data = new Map()
    return {
      getPluginData: key => data.get(key) || '',
      getSharedPluginData: (namespace, key) => data.get(namespace + ':' + key) || '',
      setSharedPluginData(namespace, key, value) {
        assert.equal(namespace, 'signal.folio.v1')
        data.set(namespace + ':' + key, value)
      },
    }
  }
  function node(type) {
    const children = []
    return {
      type, children, id: 'example',
      appendChild: child => children.push(child),
      resize(width, height) { this.width = width; this.height = height },
      setBoundVariable(field, variable) {
        assert.equal(variable.resolvedType, 'FLOAT')
        bindings.push([field, variable.name])
      },
      setExplicitVariableModeForCollection(collection, mode) {
        assert(collection.modes.some(m => m.modeId === mode))
      },
      findAllWithCriteria: () => [node('VECTOR')],
      createInstance() { return { findOne: predicate => children.find(predicate) } },
    }
  }
  const figma = {
    root: record(),
    currentPage: {},
    viewport: { center: { x: 100, y: 100 }, scrollAndZoomIntoView() {} },
    listAvailableFontsAsync: () => [{ fontName: { family: 'Inter', style: 'Regular' } }],
    loadFontAsync: () => {},
    createFrame: () => node('FRAME'),
    createComponent: () => node('COMPONENT'),
    createText: () => node('TEXT'),
    createLine: () => node('LINE'),
    createRectangle: () => node('RECTANGLE'),
    createPolygon: () => node('POLYGON'),
    createEllipse: () => node('ELLIPSE'),
    createNodeFromSvg: () => node('FRAME'),
    combineAsVariants(variants) {
      const set = { ...node('COMPONENT_SET'), variants }
      sets.push(set)
      return set
    },
    variables: {
      getLocalVariableCollectionsAsync: () => collections,
      getLocalVariablesAsync: () => variables,
      createVariableCollection(name) {
        const collection = {
          ...record(), name, id: '1', defaultModeId: 'a',
          modes: [{ modeId: 'a', name: 'Mode 1' }],
          renameMode(id, value) { this.modes.find(mode => mode.modeId === id).name = value },
          addMode(value) {
            if (singleMode) throw Error('in addMode: Limited to 1 modes only')
            this.modes.push({ modeId: 'b', name: value })
          },
        }
        collections.push(collection)
        return collection
      },
      createVariable(name, collection, resolvedType) {
        const variable = {
          ...record(), name, resolvedType, variableCollectionId: collection.id, valuesByMode: {},
          setVariableCodeSyntax() {},
          setValueForMode(mode, value) { this.valuesByMode[mode] = value },
        }
        variables.push(variable)
        return variable
      },
      setBoundVariableForPaint(paint, field, variable) {
        assert.equal(variable.resolvedType, 'COLOR')
        bindings.push([field, variable.name])
        return { ...paint, variable }
      },
    },
  }
  function run(command) {
    return new Promise(resolve => {
      figma.command = command
      figma.closePlugin = figma.showUI = resolve
      runInNewContext(code, { figma })
    })
  }
  return { run, sets, variables, bindings }
}

test('download matches the local import folder and has no network permissions', () => {
  assert.deepEqual(manifest.networkAccess, { allowedDomains: ['none'] })
  for (const file of ['code.js', 'manifest.json', 'tokens.json', 'README.md']) {
    const archived = execFileSync('unzip', ['-p', 'dist/signal-figma.zip', file], { encoding: 'utf8' })
    assert.equal(archived, read('dist/figma/' + file))
  }
  const { folio } = json('tokens/dist/palettes.json')
  for (const theme of ['light', 'dark']) {
    for (const [key, hex] of Object.entries(folio[theme])) assert.equal(tokens.colors[key][theme], hex)
  }
})

test('creates each editable set with bound color, spacing and type, and leaves gaps in the trend', async () => {
  const { run, sets, bindings } = file()
  assert.match(await run('sync'), /^Created/)
  assert.equal(sets.length, catalogue.length)
  for (const { name } of catalogue) {
    const set = sets.find(set => set.name === 'Signal / ' + name)
    assert.ok(set?.variants.length >= 2, name)
    assert.ok(set.variants.every(v => v.name.startsWith('State=')))
  }
  const trend = sets.find(set => set.name === 'Signal / Trend')
  const plot = trend.variants[0].children.find(child => child.name === 'Minute observations')
  assert.equal(plot.children.filter(n => n.type === 'ELLIPSE').length, 5)
  assert.equal(plot.children.filter(n => n.name === 'Observations').length, 3)
  for (const field of ['color', 'paddingLeft', 'itemSpacing', 'fontSize']) {
    assert.ok(bindings.some(([key]) => field === key), field)
  }
})

test('review is read-only and applying tokens reuses both variables and component sets', async () => {
  const { run, sets, variables } = file()
  assert.match(await run('sync'), /^Created/)
  const count = variables.length
  const warning = variables.find(v => v.name === 'sg/warning')
  assert.equal(warning.getSharedPluginData('signal.folio.v1', 'signal-folio-v1'), 'sg/warning')
  assert.ok(warning.scopes.includes('ALL_FILLS'))
  const original = JSON.stringify(warning.valuesByMode.b)
  warning.valuesByMode.b = { r: 0, g: 0, b: 0 }
  sets[0].name = 'Local experiment'
  assert.match(await run('review'), /Dark {2}sg\/warning {2}#000000/)
  assert.equal(warning.valuesByMode.b.g, 0)
  assert.match(await run('sync'), /Updated 1 token/)
  assert.equal(variables.length, count)
  assert.equal(JSON.stringify(warning.valuesByMode.b), original)
  assert.equal(sets.length, catalogue.length)
  assert.equal(sets[0].name, 'Local experiment')
  assert.match(await run('sync'), /Updated 0 token/)
})

test('one-mode files get light and dark sets with distinct color bindings', async () => {
  const { run, sets, bindings } = file(true)
  assert.match(await run('sync'), /^Created/)
  assert.equal(sets.length, catalogue.length * 2)
  for (const theme of ['light', 'dark']) {
    assert.ok(bindings.some(([, name]) => name === theme + '/sg/brand'))
  }
  assert.match(await run('sync'), /Updated 0 token/)
})
