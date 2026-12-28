import '@signal/ui/topology'
import type { NetworkState, TopologyModel } from '@signal/ui'
import { recipe } from './recipe'

/** Show which sites depend on a failed link or node. Use it for up to about 60 nodes in tiers, with an equivalent table outside the element. */
export default { title: 'Components/Topology', component: 'sg-topology' }

const node = (id: string, label: string, tier: number, state: NetworkState = 'normal', detail?: string) =>
  ({ id, label, tier, state, detail })
const link = (source: string, target: string, state: NetworkState = 'normal', label?: string) =>
  ({ source, target, state, label })

/** A synthetic network. Quay 21 has one link, so nobody knows its state while that link is down. */
const network: TopologyModel = {
  label: 'Regional network',
  nodes: [
    node('core-n', 'Core North', 0),
    node('core-s', 'Core South', 0),
    node('agg-w', 'Agg West', 1),
    node('agg-c', 'Agg Central', 1),
    node('agg-e', 'Agg East', 1),
    node('hill-02', 'Hill 02', 2),
    node('mill-05', 'Mill 05', 2),
    node('north-07', 'North 07', 2),
    node('park-11', 'Park 11', 2),
    node('station-12', 'Station 12', 2, 'maintenance', 'Planned work until 12:00 UTC'),
    node('tower-16', 'Tower 16', 2),
    node('harbour-18', 'Harbour 18', 2),
    node('quay-21', 'Quay 21', 2, 'stale', 'Last reading 09:58 UTC'),
    node('lighthouse-24', 'Lighthouse 24', 2),
  ],
  links: [
    link('core-n', 'core-s'),
    link('core-n', 'agg-w'), link('core-s', 'agg-w'),
    link('core-n', 'agg-c'), link('core-s', 'agg-c'),
    link('core-n', 'agg-e'), link('core-s', 'agg-e'),
    link('agg-w', 'hill-02'), link('agg-w', 'mill-05'), link('agg-w', 'north-07'),
    link('agg-c', 'north-07'), link('agg-c', 'park-11'), link('agg-c', 'station-12', 'maintenance'), link('agg-c', 'tower-16'),
    link('agg-e', 'tower-16'), link('agg-e', 'harbour-18'), link('agg-e', 'quay-21', 'critical', '1 Gbit/s'), link('agg-e', 'lighthouse-24'),
  ],
}

/** The feed is lost. The last known states are old, and nobody knows the state of the links. */
const lost: TopologyModel = {
  ...network,
  nodes: network.nodes.map(item => ({
    ...item, state: item.tier === 2 ? 'unknown' : 'stale', detail: item.tier === 2 ? 'No reading' : 'Last reading 10:05 UTC',
  })),
  links: network.links.map(item => ({ ...item, state: 'unknown' })),
}

const name = (state: string) => state[0].toUpperCase() + state.slice(1)

function setup(root: HTMLElement, failed: boolean) {
  const map = root.querySelector('sg-topology')!
  const model = failed ? lost : network
  const body = root.querySelector('tbody')!
  const label = (id: string) => model.nodes.find(item => item.id === id)!.label
  const buttons = new Map<string, HTMLButtonElement>()
  body.replaceChildren()
  for (const { id, state, detail } of model.nodes) {
    const row = body.insertRow()
    const header = document.createElement('th')
    header.scope = 'row'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'sg-button'
    button.dataset.size = 'small'
    button.textContent = label(id)
    header.append(button)
    row.append(header)
    const status = document.createElement('span')
    status.className = 'sg-status'
    status.dataset.state = state
    status.textContent = name(state)
    row.insertCell().append(status, detail ? ' ' + detail : '')
    row.insertCell().textContent = model.links.filter(item => [item.source, item.target].includes(id))
      .map(item => `${label(item.source === id ? item.target : item.source)}: ${name(item.state)}`).join(', ')
    buttons.set(id, button)
    button.onclick = () => select(id)
  }

  // The table is wider than a small page, so it scrolls in its own region.
  const table = root.querySelector('table')!
  const scroll = document.createElement('div')
  scroll.className = 'sg-table-scroll'
  scroll.setAttribute('role', 'region')
  scroll.setAttribute('aria-label', 'Nodes and links')
  scroll.tabIndex = 0
  table.replaceWith(scroll)
  scroll.append(table)

  const clear = document.createElement('button')
  clear.type = 'button'
  clear.className = 'sg-button'
  clear.textContent = 'Show all links'
  clear.onclick = () => select(null)
  root.querySelector('figure')!.after(clear)

  function select(id: string | null) {
    map.selected = id
    clear.setAttribute('aria-disabled', String(id === null))
    for (const [key, button] of buttons) {
      if (key === id) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
      button.dataset.variant = key === id ? 'primary' : ''
      // Forced colors remove the fill of the button.
      button.style.textDecoration = key === id ? 'underline' : ''
    }
  }
  map.addEventListener('sg-topology-select', event => select(event.detail.id))
  map.model = model
  root.querySelector('figcaption')!.textContent = failed
    ? 'Regional network. The feed stopped at 10:05 UTC. The present state is not known.'
    : 'Regional network at 10:05 UTC. The link from Agg East to Quay 21 is down.'
  select(null)

  if (!failed) return
  const invalid = document.createElement('figure')
  invalid.innerHTML = '<figcaption>A model with a link to a node that does not exist</figcaption><sg-topology></sg-topology>'
  root.append(invalid)
  const broken = invalid.querySelector('sg-topology')!
  const cause = document.createElement('pre')
  broken.addEventListener('sg-topology-error', event => { cause.textContent = event.detail.message })
  invalid.append(cause)
  broken.model = { ...network, links: [link('core-n', 'quay-99')] }
}

const example = recipe('Topology', {
  inputs: 'sg-topology.model → { label, nodes: [{ id, label, state, detail?, tier?, position? }], links: [{ source, target, state, label? }], messages? } · sg-topology.selected → id or null · sg-topology-select → { id } · sg-topology-error → Error',
  keyboard: 'Tab moves to the map, which has one tab stop. The arrow keys move to the nearest node in that direction. Home and End move to the first and last node. Enter or Space selects a node, and the text below the map gives its links. The table gives the same evidence without the map.',
  failure: 'The feed is lost. Each node becomes stale or unknown, and each link becomes a dotted line, so nothing looks healthy. An incorrect model shows a message, and the console gives the cause and the correction.',
  setup,
})

/** A failed link, a stale site and planned work. The map and the table share one selection. */
export const Overview = { render: () => example() }
/** The feed is lost, and a second model is incorrect. Nothing looks healthy. */
export const Failure = { render: () => example(true) }
