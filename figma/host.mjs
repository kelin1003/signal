// A simulated Figma host for the tests. It has a real tree, stable ids and the errors that the
// public API documentation describes. It does not lay out, render, or prove what Figma shows.
import assert from 'node:assert/strict'

const TYPES_WITH_CHILDREN = ['PAGE', 'FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE']

export function createHost({ modeLimit = 10, fonts } = {}) {
  let next = 1
  const byId = new Map()
  const loaded = new Set()
  const id = prefix => `${prefix}${next++}`
  const clone = value => JSON.parse(JSON.stringify(value))

  function data(target) {
    const shared = new Map()
    const secret = new Map()
    return Object.assign(target, {
      getPluginData: key => secret.get(key) ?? '',
      setPluginData: (key, value) => secret.set(key, value),
      getSharedPluginData: (space, key) => shared.get(space + ':' + key) ?? '',
      setSharedPluginData(space, key, value) {
        assert.match(space, /^[\w.]{3,}$/)
        assert.equal(typeof value, 'string')
        shared.set(space + ':' + key, value)
      },
    })
  }

  class Node {
    constructor(type) {
      data(this)
      Object.assign(this, { type, id: id('1:'), name: type, parent: null, removed: false, visible: true, opacity: 1, x: 0, y: 0,
        width: 100, height: 100, fills: [], strokes: [], bound: {}, layoutMode: 'NONE', refs: null })
      if (TYPES_WITH_CHILDREN.includes(type)) this.children = []
      if (['COMPONENT', 'COMPONENT_SET'].includes(type)) Object.assign(this, { description: '', documentationLinks: [] })
      byId.set(this.id, this)
    }
    appendChild(child) { this.insertChild(this.children.length + (child.parent === this ? -1 : 0), child) }
    insertChild(index, child) {
      assert(!child.removed && this.children, 'in insertChild: the node cannot have this child')
      assert(this.type !== 'INSTANCE', 'in insertChild: Cannot move node. New parent is an instance or is inside of an instance')
      if (this.type === 'COMPONENT_SET') assert.equal(child.type, 'COMPONENT')
      if (child.type === 'COMPONENT') assert(!within(this, 'COMPONENT'), 'in insertChild: Cannot move node. A component cannot be in a component')
      child.detach()
      this.children.splice(index, 0, child)
      child.parent = this
    }
    detach() {
      const { parent } = this
      if (!parent) return
      parent.children.splice(parent.children.indexOf(this), 1)
      this.parent = null
      // Figma removes a component set when its last component leaves.
      if (parent.type === 'COMPONENT_SET' && !parent.children.length) parent.remove()
    }
    remove() {
      this.detach()
      for (const child of [...this.children ?? []]) child.remove()
      this.removed = true
      byId.delete(this.id)
    }
    resize(w, h) { assert(w >= 0.01 && h >= 0.01); this.width = w; this.height = h }
    setBoundVariable(field, variable) {
      if (!variable) { delete this.bound[field]; return }
      assert.equal(variable.resolvedType, 'FLOAT', `${field} needs a number`)
      this.bound[field] = variable.id
    }
    setExplicitVariableModeForCollection(collection, mode) {
      assert(collection.modes.some(m => m.modeId === mode))
      this.explicitMode = mode
    }
    findAll(test) { return this.children.flatMap(child => [...(test(child) ? [child] : []), ...(child.children ? child.findAll(test) : [])]) }
    findAllWithCriteria({ types }) { return this.findAll(node => types.includes(node.type)) }

    get layoutSizingHorizontal() { return this.horizontal }
    set layoutSizingHorizontal(value) { this.horizontal = this.sizing(value, 'horizontal') }
    get layoutSizingVertical() { return this.vertical }
    set layoutSizingVertical(value) { this.vertical = this.sizing(value, 'vertical') }
    sizing(value, axis) {
      if (value === 'HUG') assert(this.layoutMode !== 'NONE' || this.type === 'TEXT', 'HUG can only be set on auto-layout frames or text')
      if (value === 'FILL') {
        assert(this.parent?.layoutMode && this.parent.layoutMode !== 'NONE', 'FILL can only be set on children of auto-layout frames')
        assert(this.parent[axis] !== 'HUG', `"${this.name}" fills "${this.parent.name}", which hugs its contents`)
      }
      return value
    }
    get layoutPositioning() { return this.positioning ?? 'AUTO' }
    set layoutPositioning(value) {
      if (value === 'ABSOLUTE') assert(this.parent?.layoutMode !== 'NONE', 'ABSOLUTE needs an auto-layout parent')
      this.positioning = value
    }
    async setEffectStyleIdAsync(style) { assert(style === '' || effects.some(s => s.id === style)); this.effectStyleId = style }

    // Text
    get characters() { return this.text ?? '' }
    set characters(value) {
      assert(loaded.has(JSON.stringify(this.fontName)), 'Cannot write to node with unloaded font')
      this.text = value
    }
    async setTextStyleIdAsync(style) {
      const found = texts.find(s => s.id === style)
      assert(found)
      this.textStyleId = style
      this.fontName = found.fontName
    }

    // Component properties
    get componentPropertyReferences() { return this.refs }
    set componentPropertyReferences(value) {
      const set = within(this, 'COMPONENT_SET')
      assert(set, 'Can only set component property references on a component sublayer')
      for (const [field, name] of Object.entries(value)) {
        assert.equal(set.definitions[name]?.type, field === 'visible' ? 'BOOLEAN' : 'TEXT', `no property ${name}`)
      }
      this.refs = { ...value }
    }
    get componentPropertyDefinitions() {
      assert.equal(this.type, 'COMPONENT_SET')
      const names = this.children.map(child => child.name.split(', ').map(part => part.split('=')[0]).join())
      assert.equal(new Set(names).size, 1, 'Component set has existing errors: ' + names.join(' | '))
      return this.definitions
    }
    addComponentProperty(name, type, defaultValue) {
      assert(this.componentPropertyDefinitions)
      const key = `${name}#${next++}:0`
      this.definitions[key] = { type, defaultValue }
      return key
    }
    editComponentProperty(key, change) { Object.assign(this.definitions[key], change); return key }
    createInstance() {
      const instance = new Node('INSTANCE')
      instance.main = this
      instance.properties = {}
      page.appendChild(instance)
      return instance
    }
    swapComponent(component) { this.main = component }
    setProperties(values) {
      for (const name of Object.keys(values)) assert(this.main.parent.definitions[name], `Could not find a component property with name: '${name}'`)
      Object.assign(this.properties, values)
    }
  }
  function within(node, type) {
    for (let current = node; current; current = current.parent) if (current.type === type) return current
  }

  const root = data({ type: 'DOCUMENT', id: '0:0' })
  const page = new Node('PAGE')
  const collections = []
  const variables = []
  const texts = []
  const effects = []
  const make = type => () => { const node = new Node(type); page.appendChild(node); return node }
  const style = (list, type) => () => {
    const made = data({ type, id: id('S:'), name: '', description: '', bound: {},
      setBoundVariable(field, variable) {
        assert.equal(variable.resolvedType, field === 'fontFamily' ? 'STRING' : 'FLOAT')
        this.bound[field] = variable.id
      } })
    list.push(made)
    return made
  }
  const installed = (fonts ?? ['Inter', 'Georgia', 'Roboto Mono']).flatMap(family =>
    ['Regular', family === 'Inter' ? 'Semi Bold' : 'Bold'].map(name => ({ fontName: { family, style: name } })))

  const figma = {
    root, currentPage: page, mixed: Symbol('mixed'), command: 'sync',
    viewport: { center: { x: 100, y: 100 }, scrollAndZoomIntoView() {} },
    listAvailableFontsAsync: async () => installed,
    async loadFontAsync(font) {
      assert(installed.some(f => JSON.stringify(f.fontName) === JSON.stringify(font)), 'The font could not be loaded')
      loaded.add(JSON.stringify(font))
    },
    getNodeByIdAsync: async key => key === root.id ? root : byId.get(key) ?? null,
    createFrame: make('FRAME'), createComponent: make('COMPONENT'), createText: make('TEXT'), createRectangle: make('RECTANGLE'),
    createNodeFromSvg(source) {
      const frame = make('FRAME')()
      const [, w, h] = source.match(/width="([\d.]+)" height="([\d.]+)"/)
      frame.resize(+w, +h)
      frame.source = source
      const vector = new Node('VECTOR')
      vector.fills = source.includes('fill="#000"') ? [{ type: 'SOLID' }] : []
      vector.strokes = source.includes('stroke="#000"') ? [{ type: 'SOLID' }] : []
      frame.appendChild(vector)
      return frame
    },
    combineAsVariants(nodes, parent) {
      assert(nodes.length)
      const set = new Node('COMPONENT_SET')
      set.definitions = {}
      parent.appendChild(set)
      for (const node of nodes) set.appendChild(node)
      return set
    },
    createTextStyle: style(texts, 'TEXT'), createEffectStyle: style(effects, 'EFFECT'),
    getLocalTextStylesAsync: async () => [...texts], getLocalEffectStylesAsync: async () => [...effects],
    variables: {
      getLocalVariableCollectionsAsync: async () => [...collections],
      getLocalVariablesAsync: async () => [...variables],
      createVariableCollection(name) {
        const first = id('mode:')
        const collection = data({ name, id: id('VariableCollectionId:'), defaultModeId: first, hiddenFromPublishing: false, modes: [{ modeId: first, name: 'Mode 1' }],
          renameMode(key, value) { this.modes.find(mode => mode.modeId === key).name = value },
          addMode(value) {
            if (this.modes.length >= host.modeLimit) throw Error(`in addMode: Limited to ${host.modeLimit} modes only`)
            const mode = { modeId: id('mode:'), name: value }
            this.modes.push(mode)
            for (const v of variables.filter(v => v.variableCollectionId === this.id)) v.valuesByMode[mode.modeId] = clone(v.valuesByMode[this.defaultModeId])
            return mode.modeId
          } })
        collections.push(collection)
        return collection
      },
      createVariable(name, collection, resolvedType) {
        assert(!variables.some(v => v.name === name && v.variableCollectionId === collection.id), 'in createVariable: duplicate variable name')
        const variable = data({ name, resolvedType, id: id('VariableID:'), variableCollectionId: collection.id, description: '', scopes: ['ALL_SCOPES'], codeSyntax: {}, valuesByMode: {},
          setVariableCodeSyntax(platform, value) { this.codeSyntax[platform] = value },
          setValueForMode(mode, value) {
            assert(collection.modes.some(m => m.modeId === mode))
            const alias = value?.type === 'VARIABLE_ALIAS' && variables.find(v => v.id === value.id)
            if (value?.type === 'VARIABLE_ALIAS') assert.equal(alias.resolvedType, resolvedType)
            else assert.equal(typeof value, { COLOR: 'object', FLOAT: 'number', STRING: 'string' }[resolvedType])
            this.valuesByMode[mode] = clone(value)
          } })
        variables.push(variable)
        return variable
      },
      createVariableAlias: variable => ({ type: 'VARIABLE_ALIAS', id: variable.id }),
      setBoundVariableForPaint(paint, field, variable) {
        assert.equal(variable.resolvedType, 'COLOR')
        return { ...paint, boundVariables: { [field]: { type: 'VARIABLE_ALIAS', id: variable.id } } }
      },
    },
  }

  const host = {
    figma, page, collections, variables, texts, effects, modeLimit,
    /** Run a command and return the text that the plugin shows. */
    run(evaluate, command = 'sync') {
      return new Promise(resolve => {
        figma.command = command
        figma.closePlugin = figma.showUI = message => resolve(message)
        evaluate(figma)
      })
    },
    nodes: () => page.findAll(() => true),
    sets: () => page.findAllWithCriteria({ types: ['COMPONENT_SET'] }),
    set: name => host.sets().find(set => set.name === 'Signal / ' + name),
    collection: name => collections.find(c => c.name === name),
    variable: (collection, name) => variables.find(v => v.name === name && v.variableCollectionId === host.collection(collection)?.id),
    mode: (collection, name) => host.collection(collection).modes.find(m => m.name === name)?.modeId,
    /** The name of the variable that gives a paint its color. */
    color: paint => variables.find(v => v.id === paint?.boundVariables?.color.id)?.name,
    /** Everything in the file, for a comparison before and after a run. */
    state: () => JSON.stringify([collections, variables, texts, effects, host.nodes().map(node => ({ ...node, parent: node.parent?.id, main: node.main?.id, children: node.children?.map(c => c.id) }))]),
  }
  return host
}
