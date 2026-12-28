// Drawings of the components, as plain data. figma/plugin.ts applies them to the canvas.
// A color, a space, a radius or a height is the name of a variable. Sizes follow packages/ui/src/styles.

// Constructors. The first argument names the layer, and it must be unique in its parent.
const box = (dir, name, options, ...children) => ({ type: 'frame', name, dir, ...options, children: children.flat().filter(Boolean) })
const row = (name, options, ...children) => box('row', name, { align: 'center', ...options }, ...children)
const column = (name, options, ...children) => box('column', name, options, ...children)
const canvas = (name, w, h, ...children) => box('none', name, { w, h }, ...children)
const text = (name, value, style = 'body', color = 'text', options = {}) => ({ type: 'text', name, value, style, color, ...options })
const rect = (name, w, h, fill, options = {}) => ({ type: 'rect', name, w, h, fill, ...options })
/** One SVG has one ink, because the plugin binds its strokes or fills to one variable. */
const svg = (name, w, h, content, ink, options = {}) => ({ type: 'svg', name, ink,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`, ...options })
const line = (d, width = 2, extra = '') => `<path d="${d}" fill="none" stroke="#000" stroke-width="${width}"${extra}/>`
const solid = d => `<path d="${d}" fill="#000"/>`

const at = (spec, x, y) => ({ ...spec, x, y })
/** Connect a layer to a component property. */
const bind = (spec, refs) => ({ ...spec, refs })
const label = (value, style, color, options) => bind(text('label', value, style, color, options), { characters: 'label' })
const TEXT = value => ({ type: 'TEXT', value })
const BOOLEAN = value => ({ type: 'BOOLEAN', value })

const instance = (name, of, variant = 'base', props = {}, options = {}) => ({ type: 'instance', name, of, variant, props, ...options })
const button = (value, variant = 'base') => instance(value, 'Action', variant, { label: value })

const panel = { fill: 'surface', stroke: { color: 'control-border' }, radius: 'radius' }
const raised = { ...panel, effect: 'elevation' }
const values = (axes, name) => axes[name]?.values ?? []
const spinner = (ink, size = 14) => svg('spinner', size, size,
  `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}" fill="none" stroke="#000" stroke-width="2" stroke-opacity=".3"/>${line(`M1 ${size / 2}A${size / 2 - 1} ${size / 2 - 1} 0 0 1 ${size / 2} 1`)}`, ink)

// Actions

const buttonInk = { primary: 'on-accent', danger: 'on-danger', quiet: 'accent' }
function buttonFrame({ variant, size, interaction }, options, ...children) {
  const solidFill = { primary: 'accent', danger: 'danger' }[variant]
  const hover = interaction === 'hover'
  return row('root', {
    justify: 'center', gap: 'space-2', pad: ['space-1', size === 'small' ? 'space-2' : 'space-3'],
    minH: size === 'small' ? 'control-height-small' : 'control-height',
    // CSS mixes 16% of the surface color into a solid fill on hover.
    fill: solidFill ? (hover ? [[solidFill, 1], ['surface', 0.16]] : solidFill) : hover ? 'subtle' : variant === 'quiet' ? undefined : 'surface',
    stroke: variant === 'quiet' ? undefined : { color: solidFill ?? 'control-border' },
    radius: 'radius', opacity: interaction === 'disabled' || interaction === 'busy' ? 0.55 : 1,
    ring: interaction === 'focus', ...options,
  }, ...children)
}
const refresh = ink => svg('icon', 16, 16, line('M13.5 7.5a5.5 5.5 0 1 0-1.4 4.6M13.5 3v4.5H9', 1.5), ink)
const buttonVariants = (axes, interactions) => [
  ...['default', ...values(axes, 'variant').slice(1)].flatMap(variant => [
    ...['default', ...values(axes, 'size').slice(1)].map(size => ({ variant, size })),
    ...interactions.map(interaction => ({ variant, interaction })),
  ]),
]

function action({ axes }) {
  return {
    covers: ['aria-busy', 'aria-disabled'],
    properties: { label: TEXT('Reset'), icon: BOOLEAN(false) },
    variants: buttonVariants(axes, ['hover', 'focus', 'disabled', ...(axes.busy ? ['busy'] : [])]),
    draw(props) {
      const ink = buttonInk[props.variant] ?? 'text'
      return buttonFrame(props, {},
        props.interaction === 'busy' && spinner(ink),
        bind(refresh(ink), { visible: 'icon' }),
        label('Reset', 'label', ink, props.size === 'small' ? { size: 'type/small/size' } : {}))
    },
  }
}
const iconButton = ({ axes }) => ({
  covers: ['aria-busy', 'aria-disabled'],
  variants: buttonVariants(axes, ['hover', 'focus', 'disabled', ...(axes.busy ? ['busy'] : [])]),
  draw: props => buttonFrame(props, { pad: ['space-1', 'space-1'], minW: props.size === 'small' ? 'control-height-small' : 'control-height' },
    props.interaction === 'busy' ? spinner(buttonInk[props.variant] ?? 'text') : refresh(buttonInk[props.variant] ?? 'text')),
})
const buttonGroup = ({ axes }) => ({
  variants: values(axes, 'layout').length ? values(axes, 'layout').map(layout => ({ layout })) : [{}],
  draw({ layout }) {
    if (layout !== 'segmented') return row('root', { gap: 'space-2', wrap: true }, button('Threshold', 'variant=primary'), button('Events'))
    const option = (name, on) => row(name, { justify: 'center', pad: ['space-1', 'space-3'], minH: 'control-height', radius: 'radius',
      ...(on ? { fill: 'surface', stroke: { color: 'control-border' } } : {}) }, text('label', name, 'label', on ? 'accent' : 'muted', { size: 'type/small/size' }))
    return row('root', { gap: 2, pad: [3, 3], fill: 'subtle', stroke: { color: 'border' }, radius: 'radius' }, option('Threshold', true), option('Events', false))
  },
})

// Forms

const fieldWidth = 240
const control = (name, { invalid, interaction }, ...children) => row(name, {
  fillW: true, gap: 'space-2', justify: 'between', pad: ['space-1', 'space-3'], minH: 'control-height',
  fill: interaction === 'disabled' ? 'subtle' : 'surface', radius: 'radius',
  stroke: invalid === 'true' ? { color: 'danger', width: 2 } : { color: 'control-border' }, ring: interaction === 'focus',
}, ...children)
const chevron = svg('chevron', 12, 12, line('M2 4l4 4 4-4', 1.5), 'muted')
const helpText = invalid => invalid === 'true'
  ? bind(text('error', 'Enter a value.', 'small', 'danger', { fillW: true }), { characters: 'error' })
  : bind(text('help', 'Shown in the handover.', 'small', 'muted', { fillW: true }), { characters: 'help', visible: 'show help' })

const field = (name, value, options = {}) => ({ axes }) => ({
  properties: { label: TEXT(name), value: TEXT(value), help: TEXT('Shown in the handover.'), 'show help': BOOLEAN(true),
    ...(axes.invalid ? { error: TEXT('Enter a value.') } : {}) },
  variants: [{}, { interaction: 'focus' }, { interaction: 'disabled' }, ...(axes.invalid ? [{ invalid: 'true' }] : [])],
  draw: props => column('root', { w: fieldWidth, gap: 'space-1' },
    label(name, 'label', 'text', { fillW: true }),
    control('control', props, bind(text('value', value, 'body', props.interaction === 'disabled' ? 'muted' : 'text',
      { fillW: true, ...(options.lines ? {} : { truncate: true }) }), { characters: 'value' }), options.select && chevron),
    helpText(props.invalid)),
})
const textarea = context => {
  const drawing = field('Handover note', 'Check North 07 at 10:15 UTC.', { lines: true })(context)
  return { ...drawing, draw(props) {
    const root = drawing.draw(props)
    // CSS makes this control 2.5 times the control height.
    Object.assign(root.children[1], { align: 'start', minH: undefined, h: 100, pad: ['space-2', 'space-3'] })
    return root
  } }
}

const choice = (kind, name) => () => ({
  properties: { label: TEXT(name) },
  variants: ['false', 'true'].flatMap(checked => ['rest', 'focus', 'disabled'].map(interaction => ({ checked, interaction }))),
  draw({ checked, interaction }) {
    const on = checked === 'true'
    const disabled = interaction === 'disabled'
    const common = { fill: on ? 'accent' : 'surface', stroke: { color: on ? 'accent' : 'control-border' }, ring: interaction === 'focus', opacity: disabled ? 0.55 : 1 }
    const mark = {
      checkbox: () => canvas('control', 18, 18, on && at(svg('check', 10, 10, line('M1.5 5l2.5 2.5 4.5-5'), 'on-accent'), 4, 4)),
      radio: () => canvas('control', 18, 18, on && at(svg('dot', 8, 8, solid('M4 0a4 4 0 1 1 0 8a4 4 0 0 1 0-8'), 'on-accent'), 5, 5)),
      switch: () => canvas('control', 38, 22, at(rect('thumb', 16, 16, on ? 'on-accent' : 'muted', { corner: 8 }), on ? 19 : 3, 3)),
    }[kind]()
    return row('root', { gap: 'space-2', minH: 'control-height' }, { ...mark, ...common, corner: { checkbox: 2, radio: 9, switch: 11 }[kind] },
      label(name, 'body', disabled ? 'muted' : 'text'))
  },
})
const search = () => ({
  properties: { label: TEXT('Site name'), value: TEXT('North 07') },
  variants: [{}, { interaction: 'focus' }],
  draw: props => row('root', { gap: 'space-2', align: 'end', wrap: true },
    column('field', { w: 192, gap: 'space-1' }, label('Site name', 'label', 'text', { fillW: true }),
      control('control', props, bind(text('value', 'North 07', 'body', 'text', { fillW: true, truncate: true }), { characters: 'value' }))),
    button('Search', 'variant=primary')),
})
const filter = () => ({
  properties: { label: TEXT('Search sites'), value: TEXT('North'), result: TEXT('2 sites') },
  variants: [{ example: 'default' }, { example: 'no-matches' }],
  draw: ({ example }) => column('root', { w: fieldWidth, gap: 'space-1' }, label('Search sites', 'label', 'text', { fillW: true }),
    control('control', {}, example === 'no-matches' ? text('query', 'North 99', 'body', 'text', { fillW: true, truncate: true })
      : bind(text('value', 'North', 'body', 'text', { fillW: true, truncate: true }), { characters: 'value' })),
    example === 'no-matches' ? text('empty', 'No matching sites. Clear the filters.', 'small', 'muted', { fillW: true })
      : bind(text('result', '2 sites', 'small', 'muted', { fillW: true }), { characters: 'result' })),
})

const options = [['North 07', 'Access site'], ['North 02', 'Access site'], ['Core 01', 'Core']]
const combobox = () => ({
  properties: { label: TEXT('Site'), value: TEXT('North 07') },
  variants: [{}, { open: 'true' }, { open: 'true', example: 'no-matches' }, { open: 'true', status: 'loading' }, { open: 'true', status: 'error' }],
  draw({ open, status, example }) {
    const none = example === 'no-matches'
    const message = none ? 'No matches.' : { loading: 'Loading…', error: 'The search failed. Try again.' }[status]
    return column('root', { w: 280, gap: 'space-1' }, label('Site', 'label', 'text', { fillW: true }),
      control('control', { interaction: open === 'true' ? 'focus' : 'rest' },
        none ? text('query', 'North 99', 'body', 'text', { fillW: true, truncate: true })
          : bind(text('value', 'North 07', 'body', 'text', { fillW: true, truncate: true }), { characters: 'value' }), chevron),
      open === 'true' && column('list', { fillW: true, pad: ['space-1', 'space-1'], ...raised },
        message ? row('message', { fillW: true, gap: 'space-2', pad: ['space-2', 'space-2'] }, status === 'loading' && spinner('muted'),
          text('text', message, 'body', status === 'error' ? 'danger' : 'muted'))
          : options.map(([name, detail], i) => row(name, { fillW: true, gap: 'space-2', pad: ['space-2', 'space-2'],
            ...(i ? {} : { fill: 'selected' }) }, text('name', name, 'body', 'text', { fillW: true }), text('detail', detail, 'small', 'muted'),
          !i && svg('check', 12, 12, line('M2 6l3 3 5-6', 1.5), 'accent')))))
  },
})
const problems = {
  incomplete: ['Enter a start and an end.', '2026-01-15 09:05', undefined],
  reversed: ['The end is before the start.', '2026-01-15 10:05', '2026-01-15 09:05'],
  future: ['The end is after the newest evidence.', '2026-01-15 09:05', '2026-01-15 11:30'],
  'too-long': ['The range is too long for this source.', '2025-12-01 00:00', '2026-01-15 10:05'],
}
const timeRange = () => ({
  properties: { label: TEXT('Time range (UTC)'), start: TEXT('2026-01-15 09:05'), end: TEXT('2026-01-15 10:05') },
  // The names of the problems are the type TimeRangeProblem.
  variants: [{ example: 'default' }, ...Object.keys(problems).map(example => ({ example }))],
  draw({ example }) {
    const [message, start, end] = problems[example] ?? []
    const invalid = message ? 'true' : 'false'
    const time = (name, value, wrong) => column(name, { w: 184, gap: 'space-1' }, text('name', name[0].toUpperCase() + name.slice(1), 'label'),
      control('control', { invalid }, message ? text('wrong', wrong ?? 'yyyy-mm-dd hh:mm', 'body', wrong ? 'text' : 'muted', { fillW: true, truncate: true })
        : bind(text('value', value, 'body', 'text', { fillW: true, truncate: true }), { characters: name })))
    return column('root', { gap: 'space-3' }, label('Time range (UTC)', 'label'),
      row('presets', { gap: 'space-2' }, ['Last 15 minutes', 'Last hour', 'Last 24 hours'].map((name, i) => button(name, i === 1 && invalid === 'false' ? 'variant=primary' : 'base'))),
      row('fields', { gap: 'space-3', align: 'end' }, time('start', '2026-01-15 09:05', start), time('end', '2026-01-15 10:05', end), button('Apply')),
      message && text('message', message, 'small', 'danger'))
  },
})

// Feedback. The colors and signs follow styles/status.css, severity.css and notice.css.

const tones = {
  neutral: ['muted', 'subtle'], warning: ['warning', 'warning-bg'], success: ['success', 'success-bg'],
  danger: ['danger', 'danger-bg'], info: ['info', 'info-bg'],
}
const stateTones = { normal: 'success', cleared: 'success', warning: 'warning', critical: 'danger', maintenance: 'info', acknowledged: 'info' }
/** A state without an entry is neutral. So stale, unknown and a new state are never green. */
const stateTone = state => stateTones[state] ?? 'neutral'

const circle = (r, extra) => `<circle cx="5" cy="5" r="${r}" ${extra}/>`
const outline = 'fill="none" stroke="#000" stroke-width="1.5"'
const signs = {
  square: `<rect x="1.75" y="1.75" width="6.5" height="6.5" ${outline}/>`,
  triangle: solid('M5 .5l4.75 9H.25z'),
  diamond: `<path d="M5 .5L9.5 5 5 9.5.5 5z" ${outline}/>`,
  disc: circle(3.75, 'fill="#000"'),
  ring: circle(3.5, outline),
  dotted: circle(4, outline + ' stroke-dasharray="1.5 1.65"'),
  target: circle(4, outline) + circle(1.5, 'fill="#000"'),
  check: line('M1 5l2.5 2.5L9 2'),
  dash: line('M.5 5h9'),
}
const toneSigns = { neutral: 'square', warning: 'triangle', success: 'disc', danger: 'diamond', info: 'ring' }
const stateSigns = { stale: 'dotted', maintenance: 'target', acknowledged: 'check', suppressed: 'dash' }
const signOf = (state, tone) => stateSigns[state] ?? toneSigns[state ? stateTone(state) : tone]
const sign = (state, tone, ink) => svg('sign', 10, 10, signs[signOf(state, tone)], ink, { shape: signOf(state, tone) })
const sentence = value => value[0].toUpperCase() + value.slice(1)

const stateAndTone = axes => [
  ...values(axes, 'state').slice(1).map(state => ({ state })),
  ...values(axes, 'tone').map(tone => ({ tone })),
]
const named = value => value && value !== 'default' ? value : undefined
const status = ({ axes }) => ({
  variants: stateAndTone(axes),
  draw({ state, tone = 'neutral' }) {
    const [ink, fill] = tones[named(state) ? stateTone(state) : tone] ?? tones.neutral
    return row('root', { gap: 6, pad: [3, 'space-2'], fill, radius: 'radius' }, sign(named(state), tone, ink),
      // The text is not a property: one default value for all variants would name the wrong state.
      text('label', sentence(named(state) ?? tone), 'caption', ink))
  },
})
const severityStyle = {
  critical: ['on-danger', 'danger', 4], major: ['major', 'major-bg', 3], minor: ['warning', 'warning-bg', 2],
  warning: ['info', 'info-bg', 1], cleared: ['success', 'success-bg', 0],
}
const severity = ({ axes }) => ({
  variants: values(axes, 'severity').length ? values(axes, 'severity').filter(s => s !== 'default').map(name => ({ severity: name })) : [{}],
  draw({ severity: name = 'indeterminate' }) {
    const [ink, fill, rank] = severityStyle[name] ?? ['muted', 'subtle', 0]
    return row('root', { gap: 6, pad: [3, 'space-2'], fill, radius: 'radius' },
      name === 'cleared' ? svg('disc', 9, 9, solid('M4.5 0a4.5 4.5 0 1 1 0 9a4.5 4.5 0 0 1 0-9'), ink)
        : canvas('rank', 15, 11, [1, 2, 3, 4].map(bar => {
          const height = 11 * (0.2 + bar * 0.2)
          return at(rect('bar ' + bar, 3, height, ink, { opacity: bar <= rank ? 1 : 0.3 }), (bar - 1) * 4, 11 - height)
        })),
      text('label', sentence(name === 'default' ? 'indeterminate' : name), 'caption', ink))
  },
})
const attention = ['stale', 'unknown']
const notice = ({ axes }) => ({
  properties: { label: TEXT('North 07'), message: TEXT('Updated at 10:05 UTC.') },
  variants: stateAndTone(axes),
  draw({ state, tone = 'neutral' }) {
    const [ink, fill] = tones[attention.includes(state) ? 'warning' : named(state) ? stateTone(state) : tone] ?? tones.neutral
    return column('root', { w: 340, gap: 'space-1', pad: ['space-3', 'space-4'], fill, stroke: { color: ink, width: [0, 0, 0, 3] }, radius: 'radius' },
      label('North 07', 'label', ink, { fillW: true }),
      bind(text('message', 'Updated at 10:05 UTC.', 'body', ink, { fillW: true }), { characters: 'message' }))
  },
})
const toast = () => ({
  properties: { label: TEXT('Report saved.') },
  variants: [{}],
  draw: () => row('root', { gap: 'space-4', pad: ['space-4', 'space-4'], ...raised, stroke: { color: 'accent', width: [0, 0, 0, 4] } },
    label('Report saved.'), button('Dismiss')),
})
const badge = () => ({
  properties: { label: TEXT('3') },
  variants: [{}],
  draw: () => row('root', { justify: 'center', minW: 24, pad: [2, 'space-2'], fill: 'subtle', corner: 14 }, label('3', 'label', 'text', { size: 'type/small/size' })),
})
const progress = () => ({
  properties: { label: TEXT('Preparing report') },
  variants: [{ example: 'default' }, { example: 'complete' }, { example: 'unknown-duration' }],
  draw({ example }) {
    const part = { default: 96, complete: 240, 'unknown-duration': 72 }[example]
    return column('root', { gap: 'space-2' }, row('text', { gap: 'space-2' }, label('Preparing report'),
      text('value', { default: '40%', complete: '100%', 'unknown-duration': 'No estimate' }[example], 'body', 'muted')),
    canvas('track', 240, 16, at(rect('rest', 240, 8, 'border', { corner: 4 }), 0, 4), at(rect('value', part, 8, 'accent', { corner: 4 }), example === 'unknown-duration' ? 84 : 0, 4)))
  },
})
const skeleton = () => ({
  variants: [{}],
  draw: () => column('root', { gap: 9 }, rect('line 1', 240, 14, 'subtle', { radius: 'radius' }), rect('line 2', 156, 14, 'subtle', { radius: 'radius' })),
})
const spinnerSet = () => ({
  properties: { label: TEXT('Loading sites…') },
  variants: [{}],
  draw: () => row('root', { gap: 'space-2' }, spinner('text'), label('Loading sites…')),
})

// Navigation

const tabs = () => ({
  properties: { panel: TEXT('Latency is above 80 ms.') },
  variants: [{ example: 'default' }, { example: 'last-selected' }],
  draw: ({ example }) => column('root', { w: 320 },
    row('tablist', { fillW: true, stroke: { color: 'border', width: [0, 0, 1, 0] } }, ['Summary', 'Events', 'Reports'].map((name, i) => {
      const on = i === (example === 'default' ? 0 : 2)
      return row(name, { justify: 'center', pad: ['space-2', 'space-3'], minH: 'control-height', ...(on ? { stroke: { color: 'accent', width: [0, 0, 3, 0] } } : {}) },
        text('label', name, 'label', on ? 'accent' : 'muted'))
    })),
    column('tabpanel', { fillW: true, pad: ['space-4', 0] }, bind(text('text', 'Latency is above 80 ms.', 'body', 'text', { fillW: true }), { characters: 'panel' }))),
})
const slash = name => svg(name, 6, 14, line('M5 1L1 13', 1), 'control-border')
const breadcrumbs = () => ({
  properties: { label: TEXT('North 07') },
  variants: [{}],
  draw: () => row('root', { gap: 'space-2' }, text('Sites', 'Sites', 'body', 'accent', { underline: true }), slash('separator 1'),
    text('North', 'North', 'body', 'accent', { underline: true }), slash('separator 2'), label('North 07')),
})
const pagination = () => ({
  variants: [{ example: 'default' }, { example: 'last-page' }],
  draw({ example }) {
    const last = example === 'last-page'
    return row('root', { gap: 'space-2', wrap: true }, ['Previous', '1', '2', '3', 'Next'].map(name => {
      const current = name === (last ? '3' : '1')
      const disabled = name === (last ? 'Next' : 'Previous')
      return row(name, { justify: 'center', minW: 'control-height', minH: 'control-height', pad: ['space-1', 'space-2'], radius: 'radius',
        ...(current ? { fill: 'subtle', stroke: { color: 'accent' } } : {}) }, text('label', name, current ? 'label' : 'body', disabled ? 'muted' : 'accent'))
    }))
  },
})
const sideNavigation = ({ axes }) => ({
  variants: values(axes, 'density').length ? values(axes, 'density').map(density => ({ density })) : [{}],
  draw: ({ density }) => column('root', { w: 208 }, ['Sites', 'Alarms', 'Reports'].map((name, i) => row(name, { fillW: true,
    pad: [density === 'compact' ? 5 : 'space-2', 'space-3'], ...(i ? {} : { fill: 'subtle', stroke: { color: 'accent', width: [0, 0, 0, 3] } }) },
  text('label', name, i ? 'body' : 'label', i ? 'text' : 'accent', { fillW: true, truncate: true })))),
})

// Overlays

const surface = (options, heading, title, body, action) => () => ({
  properties: { label: TEXT(title), message: TEXT(body) },
  variants: [{ example: 'default' }, { example: 'request-failed' }],
  draw: ({ example }) => column('root', { gap: 'space-3', ...options }, label(title, heading, 'text', { fillW: true }),
    example === 'default' ? bind(text('message', body, 'body', 'text', { fillW: true }), { characters: 'message' })
      : text('failure', 'The request failed. Check the connection.', 'body', 'danger', { fillW: true }),
    row('actions', { gap: 'space-2' }, example === 'default' ? null : button('Retry', 'variant=primary'), button(action))),
})
const edge = { stroke: { color: 'border' }, effect: 'elevation', fill: 'surface' }
const tooltip = () => ({
  properties: { label: TEXT('Includes all visible sites.') },
  variants: [{}],
  draw: () => row('root', { pad: ['space-2', 'space-3'], fill: 'text', radius: 'radius' }, label('Includes all visible sites.', 'small', 'surface')),
})
const menuItems = ['Acknowledge', 'Assign to me', 'Copy alarm ID', 'Close incident']
const menuItem = () => ({
  properties: { label: TEXT('Acknowledge') },
  variants: ['rest', 'hover', 'focus', 'disabled'].map(interaction => ({ interaction })),
  draw: ({ interaction }) => row('root', { w: 208, pad: ['space-1', 'space-3'], minH: 'control-height-small', radius: 'radius',
    fill: interaction === 'hover' || interaction === 'focus' ? 'subtle' : undefined, ring: interaction === 'focus', opacity: interaction === 'disabled' ? 0.55 : 1 },
  label('Acknowledge', 'body', 'text', { fillW: true, truncate: true })),
})
const menu = () => ({
  variants: [{}, { open: 'true' }],
  draw: ({ open }) => column('root', { gap: 'space-1' }, button('Actions'),
    open === 'true' && column('menu', { pad: ['space-1', 'space-1'], ...raised },
      menuItems.map((name, i) => instance(name, 'Menu Item', i ? 'base' : 'interaction=focus', { label: name })))),
})

// Data display

const cell = (name, w, value, style, color) => row(name, { w, pad: ['cell-padding', 'space-4'] }, text('text', value, style, color, { fillW: true, truncate: true }))
const table = ({ axes }) => ({
  variants: [
    ...(values(axes, 'sort').length ? values(axes, 'sort').map(sort => ({ sort, example: 'default' })) : [{ example: 'default' }]),
    { example: 'selection' },
  ],
  draw({ sort, example }) {
    const rows = [['North 07', '88'], ['South 02', 'Missing'], ['North 02', '24']]
    // A missing value stays last in each order. It is not zero.
    if (sort === 'ascending') rows.splice(0, 3, rows[2], rows[0], rows[1])
    if (sort === 'descending') rows.splice(0, 3, rows[0], rows[2], rows[1])
    const line = { stroke: { color: 'border', width: [0, 0, 1, 0] } }
    const arrow = { ascending: ' ↑', descending: ' ↓' }[sort] ?? ''
    const heading = (name, w, value) => row(name, { w, pad: ['space-2', 'space-4'] }, text('text', value, 'label', 'muted', { size: 'type/small/size', fillW: true, truncate: true }))
    const selectable = example === 'selection'
    const select = checked => selectable && row('selection', { w: 44, justify: 'center' },
      checked === 'mixed'
        ? { ...canvas('mixed', 18, 18, at(rect('dash', 10, 2, 'on-accent'), 4, 8)), fill: 'accent', corner: 2 }
        : instance('checkbox', 'Checkbox', checked ? 'checked=true' : 'base', { label: '' }))
    return column('root', {},
      row('head', { fill: 'subtle', ...line }, select('mixed'), heading('site', 160, 'Site'), heading('latency', 140, 'p95 (ms)' + arrow)),
      rows.map(([site, reading]) => {
        const selected = selectable && site === 'North 07'
        return row(site, selected ? { ...line, fill: 'selected' } : line, select(selected),
          cell('site', 160, site, 'label', 'text'), cell('latency', 140, reading, 'body', reading === 'Missing' ? 'muted' : 'text'))
      }))
  },
})
const metric = ({ states }) => ({
  variants: [{}, { state: 'stale' }, { state: 'unknown' }],
  draw({ state }) {
    const reading = states[state === 'stale' ? 1 : 0]
    const known = state === 'default'
    return column('root', { gap: 'space-1' }, text('label', state === 'stale' ? 'Last known p95 latency' : 'p95 latency', 'label', 'muted'),
      text('value', state === 'unknown' ? 'Missing' : reading.latency + ' ms', 'metric', known ? 'text' : 'muted', { underline: state === 'stale' }),
      text('time', state === 'unknown' ? 'No reading at 10:02 UTC' : (known ? '' : 'Last reading ') + reading.lastTime + ' UTC', known ? 'small' : 'label', known ? 'muted' : 'text'))
  },
})

const plot = { width: 320, height: 120, top: 100 }
/** One path for each run of values. A null ends the run, so the gap stays visible. */
export function trace(samples, x, y) {
  let open = false
  return samples.map((value, i) => {
    if (value === null) { open = false; return '' }
    const command = (open ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(value).toFixed(1)
    open = true
    return command
  }).join('')
}
const neighbor = [28, 30, 31, null, null, 33, 35, 34, 32, 31, 30]
const trendExamples = ['default', 'stale', 'recovering', 'recovered']
const trend = ({ states }) => ({
  variants: [...trendExamples.map(example => ({ example })), { example: 'two-series' }],
  draw({ example }) {
    const two = example === 'two-series'
    const state = states[two ? 3 : trendExamples.indexOf(example)]
    // The space at both ends keeps the first and the last point complete.
    const x = i => 4 + (plot.width - 8) * i / (state.samples.length - 1)
    const y = value => plot.height * (1 - value / plot.top)
    const series = [[state.samples, 'chart', 'North 07', ''], ...(two ? [[neighbor, 'chart-2', 'North 02', ' stroke-dasharray="2 3"']] : [])]
    const key = (name, ink, value, extra = '') => row(name, { gap: 'space-2' }, svg('line', 20, 3, line('M0 1.5h20', 3, extra), ink), text('name', value, 'caption'))
    return column('root', { w: plot.width + 32, gap: 'space-2' },
      row('legend', { gap: 'space-4' }, series.map(([, ink, name, extra]) => key(name, ink, name, extra)), key('threshold', 'warning', `Threshold ${state.threshold} ms`, ' stroke-dasharray="6 4"')),
      canvas('plot', plot.width, plot.height,
        at(svg('grid', plot.width, plot.height, [0, 50, 100].map(value => line(`M0 ${y(value)}h${plot.width}`, 1)).join(''), 'border'), 0, 0),
        at(svg('threshold', plot.width, plot.height, line(`M0 ${y(state.threshold)}h${plot.width}`, 1.75, ' stroke-dasharray="6 4"'), 'warning'), 0, 0),
        series.map(([samples, ink, , extra], n) => at(svg('series ' + (n + 1), plot.width, plot.height,
          line(trace(samples, x, y), 2.5, ' stroke-linejoin="round"' + extra)
            + samples.map((value, i) => value === null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(value).toFixed(1)}" r="3" fill="#000"/>`).join(''), ink), 0, 0))),
      row('axis', { fillW: true, justify: 'between' }, text('start', '10:00', 'axis', 'muted'), text('end', state.time + ' UTC', 'axis', 'muted')),
      text('summary', state.summary, 'small', 'muted', { fillW: true }))
  },
})
const emptyState = () => ({
  properties: { label: TEXT('No matching sites'), message: TEXT('Try another region or clear the filters.'), 'show action': BOOLEAN(true) },
  variants: [{}],
  draw: () => column('root', { w: 320, align: 'center', gap: 'space-2', pad: ['space-6', 'space-6'], fill: 'subtle' },
    label('No matching sites', 'title', 'text', { fillW: true, center: true }),
    bind(text('message', 'Try another region or clear the filters.', 'body', 'muted', { fillW: true, center: true }), { characters: 'message' }),
    bind(button('Clear filters'), { visible: 'show action' })),
})

const stateNames = catalogue => (catalogue.get('Status')?.attributes ?? []).find(a => a.name === 'data-state')?.values ?? []
const nodeFrame = (name, state, selected, value) => {
  const [ink] = tones[stateTone(state)]
  return row(name, { gap: 'space-2', pad: ['space-1', 'space-3'], minH: 'control-height-small', fill: selected ? 'selected' : 'surface',
    stroke: { color: ink, width: selected ? 3 : 1.5 }, radius: 'radius' }, sign(state, 'neutral', ink), value)
}
const topologyNode = ({ catalogue }) => ({
  properties: { label: TEXT('North 07') },
  variants: [...stateNames(catalogue).map(state => ({ state })), { state: 'warning', selected: 'true' }, { state: 'warning', interaction: 'focus' }],
  draw: ({ state, selected, interaction }) => ({ ...nodeFrame('root', state, selected === 'true', label('North 07', 'label')), ring: interaction === 'focus' }),
})
const topology = ({ catalogue }) => ({
  variants: [{ example: 'default' }, { example: 'stale' }],
  draw({ example }) {
    const state = example === 'stale' ? 'stale' : 'warning'
    const known = stateNames(catalogue)
    const node = (name, value) => instance(name, 'Topology Node', known.includes(value) ? 'state=' + value : 'base', { label: name })
    const link = (d, ink, dash = '') => svg('link ' + ink, 360, 180, line(d, 2, dash), ink)
    return canvas('root', 360, 180,
      at(link('M180 32L70 146', 'control-border'), 0, 0),
      at(link('M180 32L290 146', state === 'stale' ? 'muted' : 'warning', ' stroke-dasharray="5 4"'), 0, 0),
      at(node('Core 01', 'normal'), 130, 16), at(node('North 02', 'normal'), 16, 130), at(node('North 07', state), 236, 130))
  },
})
const logRow = ({ catalogue }) => ({
  properties: { time: TEXT('10:04:12'), source: TEXT('North 07'), message: TEXT('Latency is above 80 ms.') },
  variants: [undefined, ...severities(catalogue)].map(name => name ? { severity: name } : {}),
  draw: ({ severity: name }) => row('root', { w: 560, align: 'start', gap: 'space-3', pad: ['space-2', 'space-3'], stroke: { color: 'border', width: [0, 0, 1, 0] } },
    bind(text('time', '10:04:12', 'code', 'muted'), { characters: 'time' }),
    named(name) && instance('severity', 'Severity', severityVariant(catalogue, name)),
    bind(text('source', 'North 07', 'label'), { characters: 'source' }),
    bind(text('message', 'Latency is above 80 ms.', 'code', 'text', { fillW: true }), { characters: 'message' })),
})
const severityAttribute = catalogue => (catalogue.get('Severity')?.attributes ?? []).find(a => a.name === 'data-severity')
const severities = catalogue => severityAttribute(catalogue)?.values ?? []
/** The default value has no attribute in code, so its variant is the base of the set. */
const severityVariant = (catalogue, name) => name === severityAttribute(catalogue)?.default ? 'base' : 'severity=' + name
const eventLog = ({ catalogue }) => ({
  variants: [{ example: 'default' }, { example: 'unread' }, { example: 'empty' }],
  draw({ example }) {
    const known = severities(catalogue)
    const entry = (time, level, source, message) => instance(time, 'Event Log Row', known.includes(level) ? 'severity=' + level : 'base', { time, source, message })
    return column('root', { ...panel, stroke: { color: 'border' } },
      example === 'empty' ? row('empty', { w: 560, pad: ['space-4', 'space-4'] }, text('text', 'No events in this period.', 'body', 'muted', { fillW: true })) : [
        entry('10:03:40', 'minor', 'North 07', 'Latency is above 80 ms.'), entry('10:04:12', 'major', 'North 07', 'Three readings above 80 ms.'),
        entry('10:06:00', 'indeterminate', 'North 07', 'No reading. The last value is from 10:05.')],
      example === 'unread' && row('unread', { w: 560, justify: 'center', pad: ['space-2', 'space-2'] }, button('3 new entries', 'size=small')))
  },
})

// Content

const card = ({ axes }) => ({
  properties: { label: TEXT('North 07'), message: TEXT('Three readings above 80 ms since 10:03.') },
  variants: [{}, ...values(axes, 'inset').slice(1).map(inset => ({ inset }))],
  draw: ({ inset }) => column('root', { w: 280, gap: 'space-2', pad: inset === 'none' ? 0 : ['space-5', 'space-5'], ...panel, stroke: { color: 'border' } },
    label('North 07', 'title', 'text', { fillW: true }),
    bind(text('message', 'Three readings above 80 ms since 10:03.', 'body', 'text', { fillW: true }), { characters: 'message' })),
})
const disclosure = () => ({
  properties: { label: TEXT('Show the readings'), message: TEXT('88 ms at 10:05 UTC.') },
  variants: [{}, { open: 'true' }, { interaction: 'focus' }],
  draw: ({ open, interaction }) => column('root', { w: 280 },
    row('summary', { fillW: true, gap: 'space-2', pad: ['space-2', 0], ring: interaction === 'focus' },
      svg('marker', 10, 10, solid(open === 'true' ? 'M1 2.5h8L5 8.5z' : 'M2.5 1v8L8.5 5z'), 'text'), label('Show the readings', 'label', 'text', { fillW: true })),
    open === 'true' && bind(text('message', '88 ms at 10:05 UTC.', 'body', 'text', { fillW: true }), { characters: 'message' })),
})
const codeBlock = () => ({
  properties: { code: TEXT('pnpm add @signal/ui') },
  variants: [{}],
  draw: () => row('root', { w: 360, align: 'start', gap: 'space-4', pad: ['space-5', 'space-5'], fill: 'subtle', stroke: { color: 'border' }, radius: 'radius' },
    bind(text('code', 'pnpm add @signal/ui', 'code', 'text', { fillW: true }), { characters: 'code' }), button('Copy')),
})

/** The drawing of an entry that has no function here: its name, and one variant for each attribute value. */
export const generic = ({ entry, axes }) => ({
  properties: { label: TEXT(entry.name) },
  variants: [{}, ...Object.entries(axes).flatMap(([property, { values: list }]) => list.slice(1).map(value => ({ [property]: value })))],
  draw(props) {
    const [property, value] = Object.entries(props).find(([name, value]) => axes[name] && value !== axes[name].values[0]) ?? []
    return column('root', { w: fieldWidth, gap: 'space-1', pad: ['space-4', 'space-4'], ...panel, stroke: { color: 'border' } },
      label(entry.name, 'title', 'text', { fillW: true }), text('note', 'No drawing yet. See the documentation link.', 'small', 'muted', { fillW: true }),
      property && text('value', `${property}=${value}`, 'code', 'muted', { fillW: true }))
  },
})

export const drawings = {
  Action: action, 'Icon Button': iconButton, 'Button Group': buttonGroup,
  'Text Input': field('Report name', 'Handover'), Select: field('Region', 'North', { select: true }), 'Text Area': textarea,
  'Application Shell': context => ({
    ...generic(context),
    properties: { label: TEXT('Signal Operations') },
    draw: props => column('root', { w: 420, ...panel },
      box(props.layout === 'inline' ? 'row' : 'column', 'header', { fillW: true, gap: 16, pad: 16, fill: 'bg' },
        label('Signal Operations', 'label', 'text'),
        row('navigation', { gap: 16 },
          text('overview', 'Overview', 'label', props.current === 'page' ? 'accent' : 'text', { underline: props.current === 'page' }),
          text('alarms', 'Alarms', 'body', 'muted'))),
      column('content', { pad: 16, gap: 8 }, text('site', 'North 07', 'heading'), text('time', 'Last sample at 10:05 UTC', 'small', 'muted'))),
  }),
  'Visually Hidden': () => ({
    properties: { label: TEXT('Refresh readings') }, variants: [{}],
    draw: () => row('root', { gap: 16 }, instance('control', 'Icon Button'),
      column('annotation', { gap: 4 }, text('note', 'Screen reader only', 'caption', 'muted'), label('Refresh readings', 'label', 'text'))),
  }),
  Checkbox: choice('checkbox', 'Include incident history'), Radio: choice('radio', 'Last hour'), Switch: choice('switch', 'Compact readings'),
  Search: search, Filter: filter, Combobox: combobox, 'Time Range': timeRange,
  Status: status, Severity: severity, Notice: notice, Toast: toast, Badge: badge, Progress: progress, Skeleton: skeleton, Spinner: spinnerSet,
  Tabs: tabs, Breadcrumbs: breadcrumbs, Pagination: pagination, 'Side Navigation': sideNavigation,
  Dialog: surface({ w: 420, pad: ['space-6', 'space-6'], radius: 'radius-dialog', ...edge }, 'heading', 'North 07', 'Three readings above 80 ms since 10:03.', 'Close'),
  Drawer: surface({ w: 416, h: 480, pad: ['space-6', 'space-6'], ...edge }, 'heading', 'Site history', 'Warning opened at 10:04 UTC.', 'Close'),
  Popover: surface({ w: 300, pad: ['space-4', 'space-4'], ...raised }, 'label', 'Sampling', 'One reading each minute. Times are in UTC.', 'Close'),
  Tooltip: tooltip, Menu: menu, Table: table, Metric: metric, Trend: trend, 'Empty State': emptyState, Topology: topology, 'Event Log': eventLog,
  Card: card, Disclosure: disclosure, 'Code Block': codeBlock,
}
/** Smaller sets that a designer needs to build lists. They share the page of their entry. */
export const parts = {
  Menu: { 'Menu Item': menuItem },
  Topology: { 'Topology Node': topologyNode },
  'Event Log': { 'Event Log Row': logRow },
}

/** The North 07 incident in each main mode: a current warning in light, and stale evidence in dark. */
export function previews({ states }, modes) {
  return modes.map(({ key, name, mode }) => {
    const stale = mode === 'dark'
    const example = stale ? 'example=stale' : 'base'
    return { mode: key, spec: column(name, { gap: 'space-5', pad: ['space-6', 'space-6'], fill: 'surface', stroke: { color: 'border' }, radius: 'radius' },
      text('time', `${name} · ${states[stale ? 1 : 0].time} UTC · Synthetic data`, 'caption', 'muted'),
      row('site', { gap: 'space-4' }, text('name', 'North 07', 'heading'), instance('status', 'Status', stale ? 'state=stale' : 'state=warning')),
      instance('metric', 'Metric', stale ? 'state=stale' : 'base'), instance('trend', 'Trend', example),
      instance('notice', 'Notice', stale ? 'state=stale' : 'tone=info',
        { label: stale ? 'Check the monitoring feed' : 'Compare neighboring sites', message: states[stale ? 1 : 0].summary }),
      button('Inspect site', 'variant=primary')) }
  })
}

export const header = mark => row('Header', { gap: 'space-3' },
  svg('mark', 32, 32, `<path d="${mark}" fill="none" stroke="#000" stroke-width="3.8" stroke-linecap="round"/>`, 'art'),
  text('title', 'Signal', 'heading'), text('note', 'Component library for network operations. Synthetic data.', 'small', 'muted'))
