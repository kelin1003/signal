// The build puts the data of this file in code.js. The plugin has no network access.
// Git owns the tokens, the names and the generated layers. The plugin never deletes other content.
type Value = number | string | { hex: string; alpha: number } | { alias: string } | { fonts: string[] }
type Mode = { key: string; name: string; mode?: string }
type VariableSpec = {
  key: string; name: string; type: VariableResolvedDataType; scopes: VariableScope[]
  description: string; code: string; values: Record<string, Value>
}
type CollectionSpec = { key: string; name: string; hidden?: boolean; modes: Mode[]; variables: VariableSpec[] }
type Size = number | string
type Spec = {
  type: 'frame' | 'text' | 'rect' | 'svg' | 'instance' | 'ring'; name: string; children?: Spec[]
  dir?: 'row' | 'column' | 'none'; w?: number; h?: number; minW?: Size; minH?: Size; gap?: Size; pad?: Size | [Size, Size]
  align?: 'start' | 'center' | 'end'; justify?: 'center' | 'between'; wrap?: boolean; fillW?: boolean
  fill?: string | [string, number][]; stroke?: { color: string; width?: number | [number, number, number, number] }
  radius?: string; corner?: number; opacity?: number; effect?: string; ring?: boolean; x?: number; y?: number
  value?: string; style?: string; color?: string; size?: string; truncate?: boolean; underline?: boolean; center?: boolean
  svg?: string; ink?: string; of?: string; variant?: string; props?: Record<string, string>
  refs?: { characters?: string; visible?: string }
}
type SetSpec = {
  key: string; name: string; category: string; description: string; link: string
  properties: Record<string, { type: 'TEXT' | 'BOOLEAN'; value: string | boolean }>
  variants: { key: string; name: string; spec: Spec }[]; old: Record<string, string>
}
declare const kit: {
  collections: CollectionSpec[]
  text: { key: string; description: string; family: string; size: number; lineHeight: number; weight: number; spacing: number }[]
  effects: { key: string; description: string; color: { components: number[]; alpha: number }; x: number; y: number; blur: number; spread: number }[]
  presentation: { revision: string; sheets: Record<string, Spec> }
  sets: SetSpec[]; header: Spec; previews: { mode: string; spec: Spec }[]
}

// The first release used this namespace and this key, so existing files need them.
const namespace = 'signal.folio.v1'
const owner = 'signal-folio-v1'
const read = (node: PluginDataMixin, key: string) => node.getSharedPluginData(namespace, key)
const write = (node: PluginDataMixin, key: string, value: string) => node.setSharedPluginData(namespace, key, value)
/** The first desktop release wrote private data, and the connector wrote shared data. */
const oldData = (node: PluginDataMixin) => read(node, owner) || node.getPluginData(owner)

let review = false
const changes: string[] = []
const notes: string[] = []
/** Report a change, and make it only when this is not a review. */
function change(label: string, make: () => void) {
  changes.push(label)
  if (!review) make()
}

function hash(value: unknown) {
  let result = 5381
  for (const character of JSON.stringify(value)) result = (result * 33 ^ character.charCodeAt(0)) >>> 0
  return result.toString(36)
}

// Variables

const variables = new Map<string, Variable>()
const fontValues = new Map<string, string>()
let families: Map<string, FontName[]>

function rgba(value: string | { hex: string; alpha: number }): RGBA {
  const { hex, alpha } = typeof value === 'string' ? { hex: value, alpha: 1 } : value
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255
  return { r: channel(1), g: channel(3), b: channel(5), a: alpha }
}

function readable(value: VariableValue | undefined): string {
  if (value === undefined) return 'nothing'
  if (typeof value !== 'object') return typeof value === 'number' ? String(Math.round(value * 1000) / 1000) : String(value)
  if ('id' in value) return [...variables.values()].find(v => v.id === value.id)?.name ?? 'alias ' + value.id
  if (!('r' in value)) return JSON.stringify(value)
  const alpha = 'a' in value ? value.a : 1
  return '#' + [value.r, value.g, value.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
    + (alpha < 1 ? ` ${Math.round(alpha * 100)}%` : '')
}

const plain = (family: string) => family.toLowerCase().replace(/-regular$/, '').replace(/[\s-]/g, '')
const substitutes: Record<string, string[]> = { serif: ['Noto Serif'], monospace: ['SF Mono', 'Roboto Mono'] }
/** The first font of the CSS list that Figma has. Keep the current one, so that two computers do not take turns. */
function pickFont(fonts: string[], current: unknown) {
  const list = [...fonts, ...(substitutes[fonts[fonts.length - 1]] ?? []), 'Inter']
  const available = list.map(name => families.get(plain(name))?.[0].family).filter(name => name !== undefined)
  const found = available.find(name => name === current) ?? available[0]
  if (!found) throw Error('Enable the font Inter in Figma. Then run the sync again.')
  return found
}
function fontFor(family: string, weight: number): FontName {
  const list = families.get(plain(family)) ?? []
  const names = weight >= 600 ? ['Semi Bold', 'SemiBold', 'Semibold', 'Bold', 'Medium', 'Regular'] : ['Regular', 'Book', 'Roman']
  for (const style of names) {
    const font = list.find(f => f.style === style)
    if (font) return font
  }
  return list[0]
}

function convert(value: Value, current: VariableValue | undefined): VariableValue | undefined {
  if (typeof value === 'number') return value
  if (typeof value === 'string' || 'hex' in value) return rgba(value)
  if ('fonts' in value) return pickFont(value.fonts, current)
  const target = variables.get(value.alias)
  return target && figma.variables.createVariableAlias(target)
}

function modesFor(spec: CollectionSpec, collection: VariableCollection, fresh: boolean) {
  const ids: Record<string, string> = {}
  let limit = ''
  for (const { key, name } of spec.modes) {
    const known = collection.modes.find(mode => mode.modeId === read(collection, 'mode:' + key))
    if (known) { ids[key] = known.modeId; continue }
    if (limit) continue
    if (review) { notes.push(`${spec.name}: this file does not have the mode ${name}. The sync adds it when the plan permits it.`); continue }
    let id = collection.defaultModeId
    if (fresh && !Object.keys(ids).length) collection.renameMode(id, name)
    else {
      try {
        id = collection.addMode(name)
      } catch (error) {
        limit = String(error).match(/limited to (\d+) mode/i)?.[1] ?? ''
        if (!limit) throw error
        continue
      }
      if (!fresh) changes.push(`${spec.name}: added the mode ${name}`)
    }
    write(collection, 'mode:' + key, id)
    ids[key] = id
  }
  const missing = spec.modes.filter(mode => !ids[mode.key]).map(mode => mode.name)
  if (limit) notes.push(`${spec.name}: the plan of this file permits ${limit} ${limit === '1' ? 'mode' : 'modes'} for each collection. Not in this file: ${missing.join('; ')}.`)
  return ids
}

async function syncCollection(spec: CollectionSpec) {
  let collection = (await figma.variables.getLocalVariableCollectionsAsync()).find(c => read(c, 'collection') === spec.key)
  if (!collection) {
    changes.push(`Added the collection ${spec.name}`)
    if (review) return
  }
  const fresh = !collection
  if (!collection) {
    collection = figma.variables.createVariableCollection(spec.name)
    write(collection, 'collection', spec.key)
  }
  if (spec.hidden && !collection.hiddenFromPublishing) {
    const target = collection
    if (fresh) target.hiddenFromPublishing = true
    else change(`${spec.name}: hidden from publishing`, () => { target.hiddenFromPublishing = true })
  }
  const ids = modesFor(spec, collection, fresh)
  const local = (await figma.variables.getLocalVariablesAsync()).filter(v => v.variableCollectionId === collection.id)
  const wanted = [...spec.variables]

  // With one mode, a light and a dark value cannot share a variable. The group "dark" has the dark values.
  const first = spec.modes.find(mode => ids[mode.key] === collection.defaultModeId)
  if (first?.mode === 'light' && (Object.keys(ids).length === 1 || local.some(v => read(v, 'variable').startsWith('color/dark/')))) {
    const dark = first.key.replace('light', 'dark')
    for (const v of spec.variables) {
      if (v.type === 'COLOR') wanted.push({ ...v, key: v.key.replace('/', '/dark/'), name: 'dark/' + v.name,
        values: Object.fromEntries(Object.keys(v.values).map(key => [key, v.values[dark]])) })
    }
  }

  const known = new Map(local.map(v => [read(v, 'variable'), v]))
  for (const v of wanted) {
    const existing = known.get(v.key)
    if (existing && existing.resolvedType !== v.type) throw Error(`The variable ${v.name} in ${spec.name} has the type ${existing.resolvedType}, and the repository has ${v.type}. Rename it and remove its Signal data, or use a new file.`)
    if (!existing && local.some(other => other.name === v.name)) throw Error(`Rename the variable ${v.name} in ${spec.name}. The sync did not create it and does not change it.`)
  }

  let added = 0
  for (const v of wanted) {
    let variable = known.get(v.key)
    const label = `${spec.name}  ${v.name}`
    const created = !variable
    if (!variable) {
      added++
      if (review) continue
      variable = figma.variables.createVariable(v.name, collection, v.type)
      write(variable, 'variable', v.key)
    }
    const target = variable
    variables.set(v.key, target)
    const update = (text: string, make: () => void) => created ? make() : change(text, make)
    if (target.name !== v.name) update(`${label}: renamed from ${target.name}`, () => { target.name = v.name })
    if (target.description !== v.description) update(`${label}: new description`, () => { target.description = v.description })
    if ([...target.scopes].sort().join() !== [...v.scopes].sort().join()) update(`${label}: new scopes`, () => { target.scopes = v.scopes })
    if (v.code && target.codeSyntax.WEB !== v.code) update(`${label}: new code syntax`, () => target.setVariableCodeSyntax('WEB', v.code))
    for (const [key, id] of Object.entries(ids)) {
      const current = target.valuesByMode[id]
      const next = convert(v.values[key], current)
      if (v.type === 'STRING') fontValues.set(v.key + '@' + key, String(next))
      if (next === undefined || !created && readable(current) === readable(next)) continue
      const mode = collection.modes.find(m => m.modeId === id)!.name
      update(`${label}  ${mode}  ${readable(current)} → ${readable(next)}`, () => target.setValueForMode(id, next))
    }
  }
  if (added && !fresh) changes.push(`${spec.name}: added ${added} variables`)
  for (const [key, variable] of known) {
    if (key && !key.startsWith('old/') && !wanted.some(v => v.key === key)) notes.push(`${spec.name}  ${variable.name}: the repository does not have this token now. The variable stays in the file.`)
  }
  return { collection, ids }
}

// Styles

const textStyles = new Map<string, TextStyle>()
const effectStyles = new Map<string, EffectStyle>()

async function loadFonts() {
  families = new Map()
  for (const { fontName } of await figma.listAvailableFontsAsync()) {
    const key = plain(fontName.family)
    families.set(key, [...(families.get(key) ?? []), fontName])
  }
}

async function syncStyles() {
  const local = await figma.getLocalTextStylesAsync()
  const names = new Set(fontValues.values())
  await Promise.all([...names].flatMap(family => [400, 600].map(weight => figma.loadFontAsync(fontFor(family, weight)))))
  for (const spec of kit.text) {
    let style = local.find(s => read(s, 'style') === spec.key)
    const { size, lineHeight, ...rest } = spec
    const version = hash(rest)
    if (style) textStyles.set(spec.key, style)
    if (style && read(style, 'hash') === version) continue
    changes.push(`${style ? 'Updated' : 'Added'} the text style ${spec.key}`)
    if (review) continue
    if (!style) {
      style = figma.createTextStyle()
      style.name = spec.key
      write(style, 'style', spec.key)
      textStyles.set(spec.key, style)
    }
    style.fontName = fontFor(String(variables.get(spec.family)!.valuesByMode[colorDefault]), spec.weight)
    style.fontSize = size
    style.lineHeight = { unit: 'PIXELS', value: lineHeight }
    style.letterSpacing = { unit: 'PIXELS', value: spec.spacing }
    style.description = spec.description
    style.setBoundVariable('fontFamily', variables.get(spec.family)!)
    style.setBoundVariable('fontSize', variables.get(`size/${spec.key}/size`)!)
    style.setBoundVariable('lineHeight', variables.get(`size/${spec.key}/line-height`)!)
    write(style, 'hash', version)
  }

  const effects = await figma.getLocalEffectStylesAsync()
  for (const spec of kit.effects) {
    let style = effects.find(s => read(s, 'style') === spec.key)
    if (style) effectStyles.set(spec.key, style)
    if (style && read(style, 'hash') === hash(spec)) continue
    changes.push(`${style ? 'Updated' : 'Added'} the effect style ${spec.key}`)
    if (review) continue
    if (!style) {
      style = figma.createEffectStyle()
      style.name = spec.key
      write(style, 'style', spec.key)
      effectStyles.set(spec.key, style)
    }
    const [r, g, b] = spec.color.components
    style.effects = [{ type: 'DROP_SHADOW', color: { r, g, b, a: spec.color.alpha }, offset: { x: spec.x, y: spec.y },
      radius: spec.blur, spread: spec.spread, visible: true, blendMode: 'NORMAL' }]
    style.description = spec.description
    write(style, 'hash', hash(spec))
  }
}

// Layers. Each generated layer has its name and a hash of its data. The sync writes to a layer only when
// the hash is different, so a manual change stays until the repository changes the same layer.

type Container = FrameNode | ComponentNode
let colorDefault = ''
const sizeOf = (name: string) => variables.get('size/' + name) ?? variables.get('color/' + name)

function paint(name: string, opacity = 1): SolidPaint {
  if (name.startsWith('#')) {
    const { r, g, b } = rgba(name)
    return { type: 'SOLID', color: { r, g, b }, opacity }
  }
  const variable = variables.get('color/' + name)
  if (!variable) throw Error(`A drawing uses the color ${name}, and the tokens do not have it.`)
  return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity }, 'color', variable)
}
const paints = (fill: Spec['fill']) => !fill ? [] : typeof fill === 'string' ? [paint(fill)] : fill.map(([name, opacity]) => paint(name, opacity))

type Field = 'itemSpacing' | 'counterAxisSpacing' | 'paddingLeft' | 'paddingRight' | 'paddingTop' | 'paddingBottom' | 'minWidth' | 'minHeight' | 'cornerRadius'
function measure(node: Container | RectangleNode, field: Field, value: Size | null) {
  if (typeof value === 'string') {
    const variable = sizeOf(value)
    if (!variable) throw Error(`A drawing uses the size ${value}, and the tokens do not have it.`)
    node.setBoundVariable(field, variable)
  } else {
    node.setBoundVariable(field, null)
    Object.assign(node, { [field]: value })
  }
}

const own = (spec: Spec) => { const { children, ...rest } = spec; return hash([rest, children?.length === 0]) }
const childrenOf = (spec: Spec): Spec[] => [...(spec.children ?? []),
  ...(spec.ring ? [{ type: 'ring' as const, name: 'focus ring', radius: spec.radius, corner: spec.corner }] : [])]
const layer = (parent: Container, name: string) => parent.children.find(child => read(child, 'layer') === name)
const extras = (parent: Container, spec: Spec) => parent.children.filter(child => {
  const name = read(child, 'layer')
  return name && !childrenOf(spec).some(s => s.name === name)
})
const nodeTypes = { frame: 'FRAME', text: 'TEXT', rect: 'RECTANGLE', svg: 'FRAME', instance: 'INSTANCE', ring: 'RECTANGLE' }

function differs(node: SceneNode, spec: Spec): boolean {
  if (read(node, 'hash') !== own(spec)) return true
  if (spec.type !== 'frame') return false
  const parent = node as Container
  return extras(parent, spec).some(child => child.visible) || childrenOf(spec).some(child => {
    const found = layer(parent, child.name)
    return !found || differs(found, child)
  })
}

const variants = new Map<string, ComponentNode>()
const propertyIds = new Map<string, string>()

function drawFrame(node: Container, spec: Spec, inside: boolean) {
  const { dir, w, h, pad = 0, stroke } = spec
  node.clipsContent = false
  node.fills = paints(spec.fill)
  node.strokes = stroke ? [paint(stroke.color)] : []
  node.strokeAlign = 'INSIDE'
  const width = stroke?.width ?? 1
  const sides = typeof width === 'number' ? [width, width, width, width] : width
  node.strokeTopWeight = sides[0]
  node.strokeRightWeight = sides[1]
  node.strokeBottomWeight = sides[2]
  node.strokeLeftWeight = sides[3]
  measure(node, 'cornerRadius', spec.radius ?? spec.corner ?? 0)
  if (dir === 'none') {
    node.layoutMode = 'NONE'
    node.resize(w!, h!)
    return
  }
  node.layoutMode = dir === 'row' ? 'HORIZONTAL' : 'VERTICAL'
  node.strokesIncludedInLayout = true
  node.layoutWrap = spec.wrap ? 'WRAP' : 'NO_WRAP'
  node.counterAxisAlignItems = { start: 'MIN' as const, center: 'CENTER' as const, end: 'MAX' as const }[spec.align ?? 'start']
  node.primaryAxisAlignItems = spec.justify === 'between' ? 'SPACE_BETWEEN' : spec.justify === 'center' ? 'CENTER' : 'MIN'
  measure(node, 'itemSpacing', spec.gap ?? 0)
  if (spec.wrap) measure(node, 'counterAxisSpacing', spec.gap ?? 0)
  const [block, inline] = Array.isArray(pad) ? pad : [pad, pad]
  measure(node, 'paddingTop', block)
  measure(node, 'paddingBottom', block)
  measure(node, 'paddingLeft', inline)
  measure(node, 'paddingRight', inline)
  measure(node, 'minWidth', spec.minW ?? null)
  measure(node, 'minHeight', spec.minH ?? null)
  if (w || h) node.resize(w ?? node.width, h ?? node.height)
  node.layoutSizingHorizontal = w ? 'FIXED' : spec.fillW && inside ? 'FILL' : 'HUG'
  node.layoutSizingVertical = h ? 'FIXED' : 'HUG'
}

async function drawText(node: TextNode, spec: Spec) {
  const style = textStyles.get('type/' + spec.style)
  if (!style) throw Error(`A drawing uses the text style ${spec.style}, and the tokens do not have it.`)
  await node.setTextStyleIdAsync(style.id)
  node.characters = spec.value!
  if (spec.size) node.setBoundVariable('fontSize', sizeOf(spec.size)!)
  node.textDecoration = spec.underline ? 'UNDERLINE' : 'NONE'
  node.textAlignHorizontal = spec.center ? 'CENTER' : 'LEFT'
  node.fills = [paint(spec.color!)]
  node.textAutoResize = spec.fillW ? 'HEIGHT' : 'WIDTH_AND_HEIGHT'
  node.textTruncation = spec.truncate ? 'ENDING' : 'DISABLED'
  if (spec.truncate) node.maxLines = 1
  node.layoutSizingHorizontal = spec.fillW ? 'FILL' : 'HUG'
}

function drawRing(node: RectangleNode, spec: Spec, parent: Container) {
  const offset = Number(kit.collections[2].variables.find(v => v.key === 'size/focus-offset')!.values.comfortable)
  if (parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE'
  node.resize(parent.width + 2 * offset, parent.height + 2 * offset)
  node.x = -offset
  node.y = -offset
  node.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' }
  node.fills = []
  node.strokes = [paint('focus')]
  node.strokeAlign = 'OUTSIDE'
  node.setBoundVariable('strokeWeight', sizeOf('focus-ring-width')!)
  measure(node, 'cornerRadius', spec.radius ?? (spec.corner ? spec.corner + offset : 0))
}

function create(spec: Spec): SceneNode {
  if (spec.type === 'frame') return figma.createFrame()
  if (spec.type === 'text') return figma.createText()
  if (spec.type === 'svg') return figma.createNodeFromSvg(spec.svg!)
  if (spec.type === 'instance') return variants.get(spec.of + '/' + spec.variant)!.createInstance()
  return figma.createRectangle()
}

async function draw(node: SceneNode, spec: Spec, set: string, parent?: Container) {
  if (read(node, 'hash') !== own(spec)) {
    if (parent) node.name = spec.name
    if (spec.type === 'frame') drawFrame(node as Container, spec, !!parent && parent.layoutMode !== 'NONE')
    if (spec.type === 'text') await drawText(node as TextNode, spec)
    if (spec.type === 'ring') drawRing(node as RectangleNode, spec, parent!)
    if (spec.type === 'rect') {
      const rectangle = node as RectangleNode
      rectangle.resize(spec.w!, spec.h!)
      rectangle.fills = paints(spec.fill)
      measure(rectangle, 'cornerRadius', spec.radius ?? spec.corner ?? 0)
    }
    if (spec.type === 'svg') {
      const drawing = node as FrameNode
      drawing.fills = []
      drawing.clipsContent = false
      for (const path of drawing.findAllWithCriteria({ types: ['VECTOR'] })) {
        // The import keeps the opacity of each paint, for example in the track of a spinner.
        const bound = (list: ReadonlyArray<Paint>) => list.map(p => paint(spec.ink!, p.opacity ?? 1))
        if (path.fills !== figma.mixed) path.fills = bound(path.fills)
        path.strokes = bound(path.strokes)
      }
    }
    if (spec.type === 'instance') {
      const instance = node as InstanceNode
      const main = variants.get(spec.of + '/' + spec.variant)!
      if (read(node, 'hash')) instance.swapComponent(main)
      instance.setProperties(Object.fromEntries(Object.entries(spec.props ?? {}).map(([name, value]) => [propertyIds.get(spec.of + '/' + name)!, value])))
    }
    if ('opacity' in node) node.opacity = spec.opacity ?? 1
    if (spec.type === 'frame') await (node as Container).setEffectStyleIdAsync(spec.effect ? effectStyles.get(spec.effect)!.id : '')
    if (parent && spec.x !== undefined) { node.x = spec.x; node.y = spec.y! }
    if (spec.refs) node.componentPropertyReferences = Object.fromEntries(Object.entries(spec.refs).map(([field, name]) => [field, propertyIds.get(set + '/' + name)!]))
    if (spec.refs?.visible) node.visible = kit.sets.find(s => s.key === set)!.properties[spec.refs.visible].value === true
  }
  if (spec.type === 'frame') {
    const container = node as Container
    for (const child of extras(container, spec)) removeLayer(container, child)
    for (const [index, childSpec] of childrenOf(spec).entries()) {
      let child = layer(container, childSpec.name)
      let position = Math.min(index, container.children.length)
      // An import of an SVG cannot change in place.
      if (child && (child.type !== nodeTypes[childSpec.type] || childSpec.type === 'svg' && read(child, 'hash') !== own(childSpec))) {
        position = container.children.indexOf(child)
        removeLayer(container, child)
        child = undefined
      }
      if (!child) {
        child = create(childSpec)
        container.insertChild(Math.min(position, container.children.length), child)
        write(child, 'layer', childSpec.name)
      }
      await draw(child, childSpec, set, container)
    }
  }
  write(node, 'kind', spec.type)
  write(node, 'hash', own(spec))
}

/** Tell whether a generated frame contains a layer that the sync did not make. */
function hasForeign(node: SceneNode): boolean {
  return read(node, 'kind') === 'frame' && 'children' in node
    && node.children.some(child => !read(child, 'layer') || hasForeign(child))
}
/** Remove a generated layer. When a designer put a layer in it, hide it and keep it. */
function removeLayer(parent: Container, node: SceneNode) {
  if (!hasForeign(node)) { node.remove(); return }
  node.visible = false
  write(node, 'layer', '')
  notes.push(`${parent.name}: the repository removed the layer "${node.name}". It contains layers of a designer, so it is hidden and not deleted.`)
}

// Component sets

const remember = (key: string, node: BaseNode) => write(figma.root, key, node.id)
async function recall(key: string) {
  const id = read(figma.root, key)
  const node = id ? await figma.getNodeByIdAsync(id) : null
  return node && !node.removed ? node : null
}

function stack(parent: FrameNode | undefined, name: string, gap: string, padding = 0 as Size) {
  const frame = figma.createFrame()
  parent?.appendChild(frame)
  frame.name = name
  frame.layoutMode = 'VERTICAL'
  frame.layoutSizingHorizontal = 'HUG'
  frame.layoutSizingVertical = 'HUG'
  frame.clipsContent = false
  frame.fills = []
  measure(frame, 'itemSpacing', gap)
  for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const) measure(frame, side, padding)
  return frame
}

let board: FrameNode
async function place(key: string, name: string) {
  const known = await recall(key)
  if (known?.type === 'FRAME') return known
  const frame = stack(board, name, 'space-5')
  remember(key, frame)
  return frame
}
/** Move a component out of its set. Its id stays, so its instances stay connected. */
async function retire(node: SceneNode, name: string) {
  const shelf = await place('retired', 'Retired')
  shelf.appendChild(node)
  node.name = name
}

async function heading(frame: FrameNode, name: string) {
  const spec: Spec = { type: 'text', name: 'heading', value: name, style: 'title', color: 'text' }
  if (layer(frame, 'heading')) return
  const node = figma.createText()
  frame.insertChild(0, node)
  write(node, 'layer', 'heading')
  await draw(node, spec, '', frame)
}

function newVariant({ key, name }: { key: string; name: string }) {
  const component = figma.createComponent()
  component.name = name
  write(component, 'variant', key)
  return component
}

async function syncSet(spec: SetSpec) {
  const node = await recall('set:' + spec.key)
  let set = node?.type === 'COMPONENT_SET' ? node : null
  const fresh = !set
  if (fresh) changes.push(`Added the component set ${spec.name} with ${spec.variants.length} variants`)
  if (fresh && review) return
  if (!set) {
    const section = await place('section:' + spec.category, spec.category)
    await heading(section, spec.category)
    const first = newVariant(spec.variants[0])
    section.appendChild(first)
    set = figma.combineAsVariants([first], section)
    remember('set:' + spec.key, set)
    set.layoutMode = 'HORIZONTAL'
    set.layoutWrap = 'WRAP'
    set.resize(1200, set.height)
    set.layoutSizingHorizontal = 'FIXED'
    set.layoutSizingVertical = 'HUG'
    for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing'] as const) {
      set.setBoundVariable(side, sizeOf('space-6')!)
    }
    set.fills = [paint('surface')]
    set.strokes = [paint('border')]
  }
  const target = set
  const update = (text: string, make: () => void) => fresh ? make() : change(`${spec.name}: ${text}`, make)

  // A name that a designer changed stays.
  const lastName = read(target, 'name')
  if (fresh || lastName !== spec.name && target.name === lastName) update('new name', () => { target.name = spec.name; write(target, 'name', spec.name) })
  if (target.description !== spec.description) update('new description', () => { target.description = spec.description })
  if (target.documentationLinks[0]?.uri !== spec.link) update('new documentation link', () => { target.documentationLinks = [{ uri: spec.link }] })

  // Give all variants the same property names first. Figma cannot read a set with mixed names.
  const known = new Map<string, ComponentNode>()
  for (const child of [...target.children]) {
    if (child.type !== 'COMPONENT') continue
    const key = read(child, 'variant')
    if (key && !known.has(key) && spec.variants.some(v => v.key === key)) known.set(key, child)
    else if (key && !known.has(key)) {
      changes.push(`${spec.name}: moved ${child.name} to Retired, because the code does not have it now`)
      if (!review) await retire(child, `${spec.name} / ${child.name}`)
    } else notes.push(`${spec.name}: the variant ${child.name} is not from the repository. It stays.`)
  }
  for (const variant of spec.variants) {
    const component = known.get(variant.key)
    if (component && component.name !== variant.name) update(`renamed ${component.name} to ${variant.name}`, () => { component.name = variant.name })
  }
  const created = new Set<string>()
  for (const variant of spec.variants) {
    if (known.has(variant.key)) continue
    created.add(variant.key)
    update(`added ${variant.name}`, () => {
      const component = newVariant(variant)
      target.appendChild(component)
      known.set(variant.key, component)
    })
  }

  for (const [name, { type, value }] of Object.entries(spec.properties)) {
    const id = read(target, 'property:' + name)
    const exists = id && id in target.componentPropertyDefinitions
    if (!exists) update(`added the property ${name}`, () => write(target, 'property:' + name, target.addComponentProperty(name, type, value)))
    else if (read(target, 'default:' + name) !== String(value)) {
      update(`new default for the property ${name}`, () => write(target, 'property:' + name, target.editComponentProperty(id, { defaultValue: value })))
    }
    if (!review) write(target, 'default:' + name, String(value))
    propertyIds.set(spec.key + '/' + name, read(target, 'property:' + name))
  }

  for (const variant of spec.variants) {
    const component = known.get(variant.key)
    if (!component) continue
    variants.set(spec.key + '/' + variant.key, component)
    if (!differs(component, variant.spec)) continue
    if (!fresh && !created.has(variant.key)) changes.push(`${spec.name}: updated ${variant.name}`)
    if (!review) await draw(component, variant.spec, spec.key)
  }
}

async function syncBoard() {
  const known = await recall('board')
  if (known?.type === 'FRAME') { board = known; return }
  if (review) return
  board = stack(undefined, 'Signal', 'space-8', 'space-8')
  board.fills = [paint('bg')]
  remember('board', board)
  await generated(kit.header)
}
/** Draw a frame that is not a component on the board. */
async function generated(spec: Spec, prepare?: (frame: FrameNode) => void) {
  const frame = figma.createFrame()
  board.appendChild(frame)
  write(frame, 'layer', spec.name)
  prepare?.(frame)
  await draw(frame, spec, '', board)
  return frame
}

async function syncPreviews(color: { collection: VariableCollection; ids: Record<string, string> }) {
  for (const { mode, spec } of kit.previews) {
    if (!color.ids[mode] || read(figma.root, 'preview:' + mode)) continue
    // A designer can delete a preview. The sync makes each one only once.
    changes.push(`Added the preview ${spec.name}`)
    if (review) continue
    const frame = await generated(spec, node => node.setExplicitVariableModeForCollection(color.collection, color.ids[mode]))
    remember('preview:' + mode, frame)
  }
}

// Files of the first release: one collection "Signal · Folio", and sets with the property "State"

async function migrate(collection: VariableCollection) {
  const single = !!read(collection, 'singleMode') || !!collection.getPluginData('singleMode')
  for (const mode of collection.modes) {
    const key = { Light: 'folio/light', Dark: 'folio/dark' }[mode.name]
    if (!key || single && mode.name === 'Dark') continue
    write(collection, 'mode:' + key, mode.modeId)
    collection.renameMode(mode.modeId, kit.collections[1].modes.find(m => m.key === key)!.name)
  }
  if (!read(collection, 'mode:folio/light')) throw Error('Restore the names of the modes Light and Dark in the collection Signal · Folio. Then run the sync again.')
  const all = (await figma.variables.getLocalVariablesAsync()).filter(v => v.variableCollectionId === collection.id)
  let count = 0
  for (const variable of all) {
    const old = oldData(variable)
    if (!old) continue
    count++
    const name = old.replace(/^(light|dark)\//, '').replace(/^sg\//, '')
    const kept = kit.collections[1].variables.some(v => v.key === 'color/' + name)
    write(variable, 'variable', kept ? (old.startsWith('dark/') ? 'color/dark/' : 'color/') + name : 'old/' + name)
  }
  collection.name = 'Color'
  write(collection, 'collection', 'color')
  changes.push(`Changed the collection Signal · Folio to Color, with ${count} variables. Their ids stay the same.`)
}

/** A variable cannot move to another collection. So an old size points to the new one. */
async function linkOldSizes() {
  const types: Record<string, string> = { 'type/label': 'type/caption/size', 'type/body': 'type/body/size', 'type/metric': 'type/metric/size', 'type/display': 'type/heading/size' }
  for (const variable of await figma.variables.getLocalVariablesAsync()) {
    const key = read(variable, 'variable')
    if (!key.startsWith('old/') || read(variable, 'linked')) continue
    const name = key.slice('old/'.length)
    const target = variables.get('size/' + (types[name] ?? name))
    if (!target) { notes.push(`${variable.name}: the repository does not have this token now. The variable stays in the file.`); continue }
    for (const mode of Object.keys(variable.valuesByMode)) variable.setValueForMode(mode, figma.variables.createVariableAlias(target))
    variable.description = `Old name. Use ${target.name} in the collection Size.`
    variable.scopes = []
    write(variable, 'linked', 'yes')
    changes.push(`${variable.name} points to ${target.name} in the collection Size`)
  }
}

async function migrateSets(old: FrameNode) {
  board = old
  remember('board', old)
  // The old board has its own previews, which use the same components.
  for (const { mode } of kit.previews) write(figma.root, 'preview:' + mode, 'old')
  for (const set of old.findAllWithCriteria({ types: ['COMPONENT_SET'] })) {
    const section = set.parent
    const spec = kit.sets.find(s => s.key === section?.name || set.name === s.name || set.name === s.name + ' / light')
    if (!spec || read(set, 'name')) continue
    if (set.name.endsWith(' / dark') || section?.parent?.name === 'Components · dark') {
      notes.push(`${set.name}: the sync does not update this set of the first release. It keeps its old layers and the variables in the group "dark".`)
      continue
    }
    remember('set:' + spec.key, set)
    const generatedName = spec.name + (set.name.endsWith(' / light') ? ' / light' : '')
    write(set, 'name', generatedName)
    for (const child of [...set.children]) {
      if (child.type !== 'COMPONENT') continue
      const value = child.name.replace(/^State=/, '')
      const key = spec.old[value]
      if (!key || !spec.variants.some(v => v.key === key)) {
        await retire(child, `${spec.name} / ${child.name}`)
        changes.push(`${spec.name}: moved ${value} to Retired, because the code has no such variant`)
        continue
      }
      write(child, 'variant', key)
      changes.push(`${spec.name}: ${value} is now ${key}`)
      // Old layers have no mark, so nobody can tell them from the layers of a designer. Keep them all.
      const label = child.children.find(node => node.type === 'TEXT')
      if (label && variantHasLabel(spec, key)) write(label, 'layer', 'label')
      const rest = child.children.filter(node => !read(node, 'layer'))
      if (!rest.length) continue
      const shelf = stack(undefined, '', 'space-2')
      for (const node of rest) shelf.appendChild(node)
      await retire(shelf, `Old layers of ${spec.name} / ${value}`)
    }
  }
}
const variantHasLabel = (spec: SetSpec, key: string) =>
  spec.variants.find(v => v.key === key)!.spec.children!.some(child => child.name === 'label' && child.type === 'text')

// Commands

function show(title: string, message = '') {
  const safe = (lines: string[]) => lines.join('\n').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  figma.showUI(`<style>body{font:14px/1.5 system-ui;padding:12px}pre{white-space:pre-wrap;font:12px/1.5 ui-monospace,monospace}</style>
    <b>${title}</b>${message ? `<p>${message}</p>` : ''}
    <pre>${safe(changes) || 'No changes.'}</pre>${notes.length ? `<b>Notes</b><pre>${safe(notes)}</pre>` : ''}`,
  { width: 560, height: 480, title: 'Signal' })
}

async function links() {
  const nodes: Record<string, string> = {}
  for (const { key } of kit.sets) {
    const node = await recall('set:' + key)
    if (node) nodes[key] = node.id
  }
  if (!Object.keys(nodes).length) throw Error('This file has no Signal library. Run the sync first.')
  figma.showUI(`<style>body{font:14px/1.5 system-ui;padding:12px}textarea{width:100%;height:340px}</style>
    <p><label for="nodes">Put this object in "nodes" in figma/code-connect/library.json.</label></p><textarea id="nodes" readonly>${JSON.stringify(nodes, null, 2)}</textarea>`,
  { width: 560, height: 480, title: 'Signal: ids for Code Connect' })
}

// Export temporary frames. No mode slots, detached assets or new styles are needed.
async function exportDocumentation() {
  const images: Record<string, string> = {}
  const { revision, sheets } = kit.presentation
  const frames: FrameNode[] = []
  try {
    let x = board.x + board.width + 160
    for (const [name, spec] of Object.entries(sheets)) {
      const frame = figma.createFrame()
      frames.push(frame)
      frame.name = spec.name
      frame.x = x
      frame.y = board.y
      await draw(frame, spec, '')
      x += frame.width + 64
      const value = Math.min(2, 7800 / Math.max(frame.width, frame.height))
      const bytes = await frame.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value } })
      images[name] = figma.base64Encode(bytes)
    }
  } finally {
    for (const frame of frames) frame.remove()
  }
  figma.showUI(`<style>body{font:15px/1.5 system-ui;padding:18px}a{color:#ac3014}</style>
    <p>Five Folio sheets are ready. The temporary frames have been removed.</p>
    <a download="signal-figma-captures.json">Save documentation captures</a>
    <script>document.querySelector('a').href=URL.createObjectURL(new Blob([JSON.stringify(${JSON.stringify({ revision, images })})],{type:'application/json'}))</script>`,
    { title: 'Signal documentation', width: 380, height: 180 })
}

async function run() {
  if (figma.command === 'links') return links()
  review = figma.command === 'review'
  const collections = await figma.variables.getLocalVariableCollectionsAsync()
  const old = collections.find(c => oldData(c) === 'tokens' && !read(c, 'collection'))
  const color = collections.find(c => read(c, 'collection') === 'color')
  if (review && old) {
    notes.push('This file has the library of the first release. The sync changes the variables and the sets in place, and their ids stay the same.')
    return show('Figma → repository build')
  }
  if (review && !color) throw Error('Run the sync in this file before a review. This file has no Signal library.')
  const fresh = !old && !color

  await loadFonts()
  if (old) await migrate(old)
  let theme
  for (const spec of kit.collections) {
    const result = await syncCollection(spec)
    if (spec.key === 'color') {
      theme = result
      colorDefault = result?.collection.defaultModeId ?? ''
    }
  }
  if (!review) await linkOldSizes()
  await syncStyles()
  if (!review) {
    const oldBoard = read(figma.root, 'board') ? null : await figma.getNodeByIdAsync(oldData(figma.root) || '0:0').catch(() => null)
    if (oldBoard?.type === 'FRAME') await migrateSets(oldBoard)
  }
  await syncBoard()
  for (const spec of kit.sets) await syncSet(spec)
  if (theme) await syncPreviews(theme)
  if (figma.command === 'export') return exportDocumentation()

  if (review) return show('Figma → repository build', 'The sync makes these changes. A line with an arrow shows the value in Figma and then the value in the repository.')
  if (fresh) {
    board.x = Math.round(figma.viewport.center.x - board.width / 2)
    board.y = Math.round(figma.viewport.center.y - board.height / 2)
    figma.currentPage.selection = [board]
    figma.viewport.scrollAndZoomIntoView([board])
  }
  if (!changes.length && !notes.length) return figma.closePlugin('No changes. This file matches the repository build.')
  show(fresh ? 'Created the Signal library' : changes.length ? `Made ${changes.length} changes` : 'This file matches the repository build')
}

run().catch(error => figma.closePlugin(String(error)))
