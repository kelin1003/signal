// Build embeds these values in code.js. The plugin has no network access.
type Theme = 'light' | 'dark'
type State = {
  time: string; lastTime: string; status: string; latency: number; summary: string
  threshold: number; samples: (number | null)[]
}
declare const kit: {
  colors: Record<string, Record<Theme, string>>
  sizes: Record<string, number>
  catalogue: { name: string; selector: string; guidance: string }[]
  states: State[]
  mark: string
}

const themes: Theme[] = ['light', 'dark']
const owner = 'signal-folio-v1'
const namespace = 'signal.folio.v1'

// The connector and the desktop plugin have separate private data stores.
// Retain support for files created by the original desktop-only generator.
function metadata(node: PluginDataMixin, key: string) {
  return node.getSharedPluginData(namespace, key) || node.getPluginData(key)
}
type Values = Record<string, number | RGB>
type Collection = { collection: VariableCollection; dark: string; light: string }

function rgb(hex: string): RGB {
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255
  return { r: channel(1), g: channel(3), b: channel(5) }
}

function readable(value: VariableValue | undefined): string {
  if (value === undefined) return 'Missing'
  if (typeof value !== 'object') return String(value)
  if ('id' in value) return 'Alias ' + value.id
  if (!('r' in value)) return JSON.stringify(value)
  const channels = [value.r, value.g, value.b]
  if ('a' in value && value.a !== 1) channels.push(value.a)
  return '#' + channels.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}

async function collectionForFile(review: boolean): Promise<Collection> {
  const collections = await figma.variables.getLocalVariableCollectionsAsync()
  let collection = collections.find(c => metadata(c, owner) === 'tokens')
  if (!collection) {
    if (review) throw Error('Create the Signal library in this file before comparing tokens.')
    collection = figma.variables.createVariableCollection('Signal · Folio')
    collection.setSharedPluginData(namespace, owner, 'tokens')
    collection.renameMode(collection.defaultModeId, 'Light')
    try {
      collection.addMode('Dark')
    } catch (error) {
      if (!/limited to .* modes/i.test(String(error))) throw error
      // Files limited to one mode get separate light and dark color variables.
      collection.setSharedPluginData(namespace, 'singleMode', 'yes')
    }
  }
  const light = collection.modes.find(mode => mode.name === 'Light')
  const dark = metadata(collection, 'singleMode') ? undefined : collection.modes.find(mode => mode.name === 'Dark')
  if (!light || (!dark && !metadata(collection, 'singleMode'))) {
    throw Error('Restore the original Signal mode names before syncing.')
  }
  return { collection, light: light.modeId, dark: dark?.modeId ?? light.modeId }
}

function keyFor(key: string, theme: Theme, modes: Collection) {
  return (modes.dark === modes.light ? theme + '/' : '') + 'sg/' + key
}

async function variablesFor(modes: Collection, review: boolean) {
  const wanted: Record<string, Values> = {}
  for (const theme of themes) {
    for (const key of Object.keys(kit.colors)) {
      const name = keyFor(key, theme, modes)
      wanted[name] ??= {}
      wanted[name][modes[theme]] = rgb(kit.colors[key][theme])
    }
  }
  for (const [key, size] of Object.entries(kit.sizes)) {
    wanted['sg/' + key] = { [modes.light]: size, [modes.dark]: size }
  }

  const local = (await figma.variables.getLocalVariablesAsync())
    .filter(v => v.variableCollectionId === modes.collection.id)
  const variables = new Map<string, Variable>()
  const changes: string[] = []
  for (const [name, values] of Object.entries(wanted)) {
    const type = typeof values[modes.light] === 'number' ? 'FLOAT' : 'COLOR'
    let variable = local.find(v => metadata(v, owner) === name)
    if (variable && variable.resolvedType !== type) throw Error('Incompatible variable ' + name)
    if (!variable && !review) {
      if (local.some(v => v.name === name)) throw Error('Rename the unmanaged variable ' + name)
      variable = figma.variables.createVariable(name, modes.collection, type)
      variable.setSharedPluginData(namespace, owner, name)
      variable.scopes = type === 'COLOR' ? ['ALL_FILLS', 'STROKE_COLOR']
        : name.includes('/type/') ? ['FONT_SIZE']
        : name.endsWith('/radius') ? ['CORNER_RADIUS'] : ['GAP', 'WIDTH_HEIGHT']
      if (!name.startsWith('sg/type/')) variable.setVariableCodeSyntax('WEB', 'var(--sg-' + name.split('sg/')[1] + ')')
    }
    if (variable) variables.set(name, variable)
    for (const [mode, next] of Object.entries(values)) {
      const previous = readable(variable?.valuesByMode[mode])
      if (previous === readable(next)) continue
      const label = modes.collection.modes.find(m => m.modeId === mode)!.name
      changes.push(label + '  ' + name + '  ' + previous + ' → ' + readable(next))
      if (!review) variable!.setValueForMode(mode, next)
    }
  }
  return { variables, changes }
}

async function fonts() {
  const available = (await figma.listAvailableFontsAsync()).map(font => font.fontName)
  const pick = (family: string, style: string) =>
    available.find(f => f.family === family && f.style === style)
  const body = pick('Inter', 'Regular')
  if (!body) throw Error('Enable Inter Regular before importing Signal.')
  const heading = pick('Georgia', 'Regular') ?? pick('Times New Roman', 'Regular') ??
    pick('Noto Serif', 'Regular') ?? body
  const result = {
    body, heading,
    strong: pick('Inter', 'Semi Bold') ?? pick('Inter', 'Bold') ?? body,
    label: pick('Roboto Mono', 'Medium') ?? pick('Roboto Mono', 'Regular') ?? body,
  }
  await Promise.all(Object.values(result).map(font => figma.loadFontAsync(font)))
  return result
}

type Fonts = Awaited<ReturnType<typeof fonts>>
type Container = FrameNode | ComponentNode | ComponentSetNode

function buildLibrary(modes: Collection, variables: Map<string, Variable>, font: Fonts) {
  let theme: Theme = 'light'
  function paint(key: string) {
    const color = rgb(kit.colors[key][theme])
    return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color }, 'color',
      variables.get(keyFor(key, theme, modes))!)
  }
  const size = (key: string) => variables.get('sg/' + key)!
  function layout(node: Container, direction: 'HORIZONTAL' | 'VERTICAL', gap: number, padding = 0) {
    node.fills = []
    node.layoutMode = direction
    node.primaryAxisSizingMode = 'AUTO'
    node.counterAxisSizingMode = 'AUTO'
    node.counterAxisAlignItems = direction === 'HORIZONTAL' ? 'CENTER' : 'MIN'
    node.clipsContent = false
    node.itemSpacing = 0
    if (gap) node.setBoundVariable('itemSpacing', size('space-' + gap))
    if (padding) {
      for (const side of ['paddingLeft', 'paddingTop', 'paddingRight', 'paddingBottom'] as const) {
        node.setBoundVariable(side, size('space-' + padding))
      }
    }
  }
  function frame(parent: Container, name: string, horizontal = false, gap = 2, padding = 0) {
    const node = figma.createFrame()
    node.name = name
    parent.appendChild(node)
    layout(node, horizontal ? 'HORIZONTAL' : 'VERTICAL', gap, padding)
    return node
  }
  function text(parent: Container, content: string, role: keyof Fonts | 'metric' = 'body',
    color = 'text', width?: number) {
    const node = figma.createText()
    parent.appendChild(node)
    node.name = content || 'Placeholder'
    node.fontName = font[role === 'metric' ? 'strong' : role]
    const scale = role === 'heading' ? 'display' : role === 'strong' ? 'body' : role
    node.characters = content
    node.setBoundVariable('fontSize', size('type/' + scale))
    node.fills = [paint(color)]
    if (width) {
      node.resize(width, node.height)
      node.textAutoResize = 'HEIGHT'
    }
    return node
  }
  function border(node: Container, color = 'border') {
    node.strokes = [paint(color)]
    node.strokeWeight = 1
    node.setBoundVariable('cornerRadius', size('radius'))
  }
  function title(parent: Container, name: string) {
    const row = frame(parent, 'Header', true, 3)
    const mark = figma.createNodeFromSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
      <path d="${kit.mark}" stroke="#000" stroke-width="3.8" stroke-linecap="round" fill="none"/></svg>`)
    row.appendChild(mark)
    mark.name = 'Signal'
    for (const path of mark.findAllWithCriteria({ types: ['VECTOR'] })) {
      path.strokes = [paint('art')]
    }
    text(row, name, 'heading')
  }

  function plot(parent: ComponentNode, state: State) {
    text(parent, 'p95 latency  /  ms     ·     Threshold ' + state.threshold + ' ms', 'strong')
    const plot = figma.createFrame()
    parent.appendChild(plot)
    plot.name = 'Minute observations'
    plot.resize(320, 100)
    plot.fills = []
    plot.clipsContent = false
    function segment(x: number, y: number, endX: number, endY: number, dashed = false) {
      const line = figma.createLine()
      plot.appendChild(line)
      line.resize(Math.hypot(endX - x, endY - y), 0)
      line.rotation = -Math.atan2(endY - y, endX - x) * 180 / Math.PI
      line.x = x
      line.y = y
      line.strokes = [paint(dashed ? 'warning' : 'chart')]
      line.strokeWeight = dashed ? 1.5 : 2.5
      if (dashed) line.dashPattern = [5, 4]
      line.name = dashed ? 'Threshold' : 'Observations'
    }
    segment(0, 100 - state.threshold, 320, 100 - state.threshold, true)
    const step = 320 / (state.samples.length - 1)
    state.samples.forEach((value, i) => {
      if (value === null) return
      const prev = state.samples[i - 1]
      if (i && prev !== null) segment((i - 1) * step, 100 - prev, i * step, 100 - value)
      const dot = figma.createEllipse()
      plot.appendChild(dot)
      dot.resize(6, 6)
      dot.x = step * i - 3
      dot.y = 100 - value - 3
      dot.fills = [paint('chart')]
      dot.name = '10:' + String(i).padStart(2, '0') + ' UTC · ' + value + ' ms'
    })
    text(parent, '10:00–' + state.time + ' UTC  /  Gaps indicate missing samples', 'label', 'muted')
    text(parent, state.summary, 'body', 'text', 320)
  }

  const board = figma.createFrame()
  board.name = 'Signal · Folio'
  layout(board, 'VERTICAL', 6, 8)
  board.fills = [paint('bg')]
  board.setExplicitVariableModeForCollection(modes.collection, modes.light)
  title(board, 'Signal  /  Folio')
  text(board, 'COMPONENT LIBRARY     ·     NETWORK OPERATIONS     /     SYNTHETIC DATA', 'label', 'brand')
  const pair = frame(board, 'Investigation previews', true, 6)

  function masters() {
    const shelf = frame(board, 'Components · ' + theme, false, 6, 6)
    shelf.fills = [paint('surface')]
    title(shelf, modes.light === modes.dark ? 'Components · ' + theme : 'Components')
    const scale = frame(shelf, 'Spacing scale', true, 3)
    for (let i = 1; i <= 8; i++) {
      const block = figma.createRectangle()
      block.name = 'space-' + i
      scale.appendChild(block)
      block.resize(4, 24)
      block.setBoundVariable('width', size(block.name))
      block.fills = [paint('brand')]
      text(scale, block.name, 'label', 'muted')
    }

    function group(name: string, values: string[], draw: (node: ComponentNode, variant: string, i: number) => void) {
      const meta = kit.catalogue.find(item => item.name === name)!
      const section = frame(shelf, name, false, 3)
      text(section, name + '   /   ' + meta.selector, 'label', 'brand')
      const variants = values.map((variant, i) => {
        const node = figma.createComponent()
        section.appendChild(node)
        node.name = 'State=' + variant
        layout(node, 'VERTICAL', 2)
        draw(node, variant, i)
        return node
      })
      const set = figma.combineAsVariants(variants, section)
      set.name = 'Signal / ' + name + (modes.light === modes.dark ? ' / ' + theme : '')
      set.description = meta.selector + ' · ' + meta.guidance
      layout(set, 'HORIZONTAL', 5, 4)
      border(set)
      return variants
    }

    const actions = group('Action', ['Primary', 'Secondary', 'Quiet', 'Pending'], (node, variant) => {
      layout(node, 'HORIZONTAL', 0)
      node.setBoundVariable('minHeight', size('control-height'))
      node.setBoundVariable('paddingLeft', size('space-3'))
      node.setBoundVariable('paddingRight', size('space-3'))
      if (variant === 'Primary') node.fills = [paint('brand')]
      if (variant === 'Secondary') border(node, 'control-border')
      if (variant === 'Pending') node.opacity = 0.55
      const label = { Primary: 'Inspect site', Secondary: 'Reset', Quiet: 'Clear', Pending: 'Loading…' }
      text(node, label[variant as keyof typeof label], 'strong',
        variant === 'Primary' ? 'on-brand' : variant === 'Quiet' ? 'brand' : 'text')
    })
    group('Filter', ['Search', 'No matches'], (node, variant, i) => {
      text(node, 'Search sites', 'strong')
      const field = frame(node, 'Search', true, 0, 3)
      border(field, 'control-border')
      text(field, i ? 'North 99' : 'North', 'body', 'text', 200)
      text(node, i ? 'No matching sites. Clear filters.' : '2 sites', 'body', 'muted')
    })
    const statuses = group('Status', ['Warning', 'Stale', 'Normal', 'Unknown'], (node, variant, i) => {
      layout(node, 'HORIZONTAL', 1, 2)
      const tone = ['warning', 'muted', 'success', 'muted'][i]
      node.fills = [paint(tone === 'muted' ? 'subtle' : tone + '-bg')]
      const shape = i === 0 ? figma.createPolygon() : i === 2 ? figma.createEllipse() : figma.createRectangle()
      node.appendChild(shape)
      shape.resize(8, 8)
      shape.fills = [paint(tone)]
      text(node, variant, 'strong', tone)
    })
    const metrics = group('Metric', ['Current', 'Stale', 'Missing', 'Recovered'], (node, variant, i) => {
      const state = kit.states[i]
      text(node, variant === 'Stale' ? 'Last known p95 latency' : 'p95 latency', 'body', 'muted')
      text(node, variant === 'Missing' ? 'Missing' : state.latency + ' ms', 'metric')
      text(node, (variant === 'Missing' ? '10:02' : state.lastTime) + ' UTC', 'label', 'muted')
    })
    group('Table', ['Descending', 'Ascending'], (node, variant, i) => {
      const rows = [['North 07', '88'], ['North 02', '24']]
      if (i) rows.reverse()
      rows.unshift(['Site', i ? 'p95 (ms) ↑' : 'p95 (ms) ↓'])
      rows.forEach(([site, reading], index) => {
        const row = frame(node, site, true, 3, 3)
        if (!index) row.fills = [paint('subtle')]
        row.setBoundVariable('paddingTop', size('cell-padding'))
        row.setBoundVariable('paddingBottom', size('cell-padding'))
        text(row, site, 'strong', 'text', 140)
        text(row, reading, 'body', 'text', 94)
      })
    })
    const trends = group('Trend', ['Warning', 'Stale', 'Recovering', 'Recovered'], (node, _variant, i) => {
      plot(node, kit.states[i])
    })
    group('Dialog', ['Inspect', 'Stale'], (node, _variant, i) => {
      layout(node, 'VERTICAL', 4, 5)
      border(node)
      text(node, 'North 07', 'heading')
      text(node, kit.states[i].summary, 'body', 'text', 300)
      button(node, 'Close')
    })
    const notices = group('Notice', ['Warning', 'Stale', 'Recovery'], (node, _variant, i) => {
      layout(node, 'VERTICAL', 2, 4)
      const tone = ['info', 'warning', 'success'][i]
      node.fills = [paint(tone + '-bg')]
      text(node, ['Compare neighboring sites', 'Check the monitoring feed', 'Warning cleared'][i], 'strong', tone)
      text(node, kit.states[i === 2 ? 3 : i].summary, 'body', tone, 320)
    })
    function button(parent: Container, label: string, primary = false) {
      const instance = actions[primary ? 0 : 1].createInstance()
      parent.appendChild(instance)
      const child = instance.findOne(n => n.type === 'TEXT')
      if (child?.type === 'TEXT') child.characters = label
    }
    function shape(parent: Container, width: number, height: number, color: string, radius = 0) {
      const rect = figma.createRectangle()
      parent.appendChild(rect)
      rect.name = color
      rect.resize(width, height)
      rect.cornerRadius = radius
      rect.fills = [paint(color)]
      return rect
    }
    group('Icon Button', ['Default', 'Disabled'], (node, _, i) => {
      layout(node, 'HORIZONTAL', 0, 2)
      border(node, 'control-border')
      node.opacity = i ? 0.55 : 1
      const icon = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M20 11a8 8 0 1 0-2 7M20 4v7h-7" fill="none" stroke="black" stroke-width="2"/></svg>')
      node.appendChild(icon)
      icon.name = 'Refresh readings'
      for (const path of icon.findAllWithCriteria({ types: ['VECTOR'] })) path.strokes = [paint('text')]
    })
    group('Button Group', ['Threshold', 'Events'], (node, _, i) => {
      layout(node, 'HORIZONTAL', 0)
      button(node, 'Threshold', i === 0)
      button(node, 'Events', i === 1)
    })
    for (const [name, label, value] of [
      ['Text Input', 'Report name', 'Handover'],
      ['Select', 'Region', 'North'],
      ['Search', 'Site name', 'North 07'],
    ]) {
      group(name, ['Filled', 'Error'], (node, _, i) => {
        text(node, label, 'strong')
        const row = frame(node, label, true, 2)
        const input = frame(row, 'Value', true, 3, 3)
        border(input, i ? 'danger' : 'control-border')
        text(input, i ? ' ' : value, 'body', 'text', 160)
        if (name === 'Select') text(input, '⌄')
        if (name === 'Search') {
          button(row, 'Search', true)
          button(row, 'Clear')
        }
        if (i) text(node, name === 'Select' ? 'Choose a region.' : 'Enter a ' + label.toLowerCase() + '.', 'body', 'danger')
      })
    }
    for (const [name, label] of [
      ['Checkbox', 'Include incident history'], ['Radio', 'Last hour'], ['Switch', 'Compact readings'],
    ]) {
      group(name, ['Off', 'On'], (node, _, i) => {
        layout(node, 'HORIZONTAL', 2)
        const track = figma.createFrame()
        node.appendChild(track)
        track.name = name
        const toggle = name === 'Switch'
        track.resize(toggle ? 36 : 18, toggle ? 20 : 18)
        track.cornerRadius = name === 'Checkbox' ? 0 : 10
        track.fills = [paint(i ? 'brand' : toggle ? 'muted' : 'surface')]
        track.strokes = [paint(i ? 'brand' : 'control-border')]
        if (name === 'Checkbox' && i) {
          const tick = text(track, '✓', 'strong', 'on-brand')
          tick.x = 3
          tick.y = 0
        } else if (toggle || i) {
          const length = toggle ? 16 : 8
          const mark = shape(track, length, length, 'on-brand', 8)
          mark.x = toggle ? (i ? 18 : 2) : 5
          mark.y = toggle ? 2 : 5
        }
        text(node, label)
      })
    }
    group('Toast', ['Saved', 'Copied'], (node, _, i) => {
      layout(node, 'HORIZONTAL', 5, 3)
      border(node)
      text(node, i ? 'Site ID copied.' : 'Report saved.')
      button(node, 'Dismiss')
    })
    group('Badge', ['Count', 'Zero'], (node, _, i) => {
      layout(node, 'HORIZONTAL', 0, 1)
      node.fills = [paint('subtle')]
      text(node, i ? '0' : '3', 'strong')
    })
    group('Progress', ['Preparing', 'Complete'], (node, _, i) => {
      text(node, i ? 'Ready · 100%' : 'Preparing report · 40%')
      const track = frame(node, 'Progress', true, 0)
      shape(track, i ? 240 : 96, 8, 'brand')
      if (!i) shape(track, 144, 8, 'subtle')
    })
    group('Skeleton', ['One row', 'Summary'], (node, _, i) => {
      shape(node, 240, 14, 'subtle')
      if (i) shape(node, 156, 14, 'subtle')
    })
    for (const [name, first, last] of [
      ['Tabs', 'Summary', 'Events'], ['Side Navigation', 'Sites', 'Reports'], ['Pagination', '1', '2'],
    ]) {
      group(name, [first, last], (node, active) => {
        const row = frame(node, 'Destinations', name !== 'Side Navigation', 1)
        if (name === 'Pagination') text(row, 'Previous', 'body', active === first ? 'muted' : 'brand')
        for (const title of [first, last]) {
          const item = frame(row, title, true, 1, 3)
          if (active === title) {
            item.fills = [paint('subtle')]
            border(item, 'brand')
          }
          text(item, title, 'strong', active === title ? 'brand' : 'text')
        }
        if (name === 'Pagination') text(row, 'Next', 'body', active === first ? 'brand' : 'muted')
        if (name === 'Tabs') text(node, active === first ? 'Latency above 80 ms.' : 'Warning opened at 10:04 UTC.')
      })
    }
    group('Breadcrumbs', ['Site', 'History'], (node, _, i) => {
      layout(node, 'HORIZONTAL', 2)
      text(node, 'Sites', 'body', 'brand')
      text(node, '/', 'label', 'muted')
      text(node, 'North 07', 'body', i ? 'brand' : 'text')
      if (i) text(node, '/   History')
    })
    group('Tooltip', ['Export', 'Refresh'], (node, _, i) => {
      layout(node, 'VERTICAL', 1, 2)
      node.fills = [paint('text')]
      text(node, i ? 'Check for new readings.' : 'Includes all visible sites.', 'body', 'surface')
    })
    for (const [name, title, body] of [
      ['Drawer', 'Site history', 'Warning opened at 10:04 UTC.'],
      ['Popover', 'Sampling', 'One reading per minute. Times are shown in UTC.'],
      ['Empty State', 'No matching sites', 'Try another region or clear filters.'],
    ]) {
      group(name, ['Default', 'Unavailable'], (node, _, i) => {
        layout(node, 'VERTICAL', 3, 5)
        border(node)
        if (name === 'Empty State') node.fills = [paint('subtle')]
        text(node, i ? 'Request failed' : title, name === 'Drawer' ? 'heading' : 'strong')
        text(node, i ? 'Data unavailable. Check the connection.' : body, 'body', 'muted', 264)
        if (i) button(node, 'Retry')
        if (name !== 'Empty State') button(node, 'Close')
        else if (!i) button(node, 'Clear filters')
      })
    }
    return { actions, statuses, metrics, trends, notices }
  }

  const shared = masters()
  for (theme of themes) {
    const library = theme === 'dark' && modes.dark === modes.light ? masters() : shared
    const preview = frame(pair, 'North 07 · ' + theme, false, 5, 6)
    preview.setExplicitVariableModeForCollection(modes.collection, modes[theme])
    preview.fills = [paint('surface')]
    border(preview)
    const i = theme === 'light' ? 0 : 1
    text(preview, 'INCIDENT INVESTIGATION   /   ' + kit.states[i].time + ' UTC', 'label', 'brand')
    const row = frame(preview, 'Site', true, 4)
    text(row, 'North 07', 'heading')
    row.appendChild(library.statuses[i].createInstance())
    preview.appendChild(library.metrics[i].createInstance())
    preview.appendChild(library.trends[i].createInstance())
    preview.appendChild(library.notices[i].createInstance())
    preview.appendChild(library.actions[0].createInstance())
  }
  board.x = Math.round(figma.viewport.center.x - board.width / 2)
  board.y = Math.round(figma.viewport.center.y - board.height / 2)
  figma.currentPage.selection = [board]
  figma.viewport.scrollAndZoomIntoView([pair])
  return board
}

async function run() {
  const review = figma.command === 'review'
  const existing = metadata(figma.root, owner)
  const font = !review && !existing ? await fonts() : null
  const modes = await collectionForFile(review)
  const { changes, variables } = await variablesFor(modes, review)
  if (review) {
    const summary = changes.join('\n') || 'All managed values match.'
    const safe = summary.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    figma.showUI(`<style>body{font:14px/1.5 system-ui;padding:12px}pre{white-space:pre-wrap}</style>
      <b>Folio · Figma → repository build</b><p>Applying repository tokens replaces the values on the left.</p>
      <pre>${safe}</pre>`, { width: 540, height: 420, title: 'Review local token differences' })
    return
  }
  if (font) {
    const board = buildLibrary(modes, variables, font)
    figma.root.setSharedPluginData(namespace, owner, board.id)
  }
  figma.closePlugin(font ? 'Created Signal · Folio' : 'Updated ' + changes.length + ' token values. Component edits preserved.')
}

run().catch(error => figma.closePlugin(String(error)))
