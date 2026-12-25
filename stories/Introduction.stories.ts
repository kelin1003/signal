import { codeExample, components, page } from './guide'

export default { title: 'Introduction' }

export const StartHere = {
  render() {
    const main = page('Design system', 'Start with Signal', 'Build operational interfaces with native controls, shared styles and an interactive trend for plain HTML and React.')
    main.insertAdjacentHTML('beforeend', `
      <h2>Component catalogue</h2>
      <nav aria-label="Components" class="cards">
        ${Object.entries(components).map(([name, description]) => `
          <a href="./?path=/story/components-${name.toLowerCase().replaceAll(' ', '-')}--overview" target="_top">
            ${name}<span>${description}</span>
          </a>`).join('')}
      </nav>
      <h2>Try a different environment</h2>
      <p>Switch theme, density or reading direction in the toolbar. Explore the
        <a href="./?path=/story/foundations--tokens" target="_top">design tokens</a> that power each example.</p>
      <h2>Use a local build</h2>
      <p>Build Signal in the repository and install the packed archive in a separate application. Use a bundler such as Vite to resolve the package and stylesheet imports.</p>`)
    main.append(
      codeExample('Terminal', `# From the Signal repository
pnpm run build:libs
cd packages/ui
pnpm pack

# In your application
pnpm add /path/to/signal/packages/ui/signal-ui-0.1.0.tgz`, true),
      codeExample('Application entry', `import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
document.documentElement.dataset.look = 'folio'

// Include this only on pages using the chart.
import '@signal/ui/trend'`, true),
    )
    return main
  },
}
