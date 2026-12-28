import catalogue from '@signal/ui/catalogue.json'
import { codeExample, page } from './guide'

export default { title: 'Introduction' }

export const StartHere = {
  render() {
    const main = page('Design system', 'Start with Signal', 'Build operational interfaces with native controls, shared styles and an interactive trend for plain HTML and React.')
    main.insertAdjacentHTML('beforeend', `
      <h2>Component catalogue</h2>
      <nav aria-label="Components" class="cards">
        ${catalogue.map(({ name, description, story }) => `
          <a href="./?path=/story/${story}" target="_top">
            ${name}<span>${description}</span>
          </a>`).join('')}
      </nav>
      <h2>Try a different environment</h2>
      <p>Select a look, theme, contrast, density or direction in the toolbar. A playground story also has controls for the attributes. Explore the
        <a href="./?path=/story/foundations--tokens" target="_top">design tokens</a> that power each example.</p>
      <h2>Use a local build</h2>
      <p>Signal has no registry release. Build the archives and install them in your application. Use a bundler that imports CSS, such as Vite.</p>`)
    main.append(
      codeExample('Terminal', `# In the Signal repository
pnpm pack:all

# In your application, with the path of the repository
pnpm add ../signal/artifacts/signal-ui-*.tgz ../signal/artifacts/signal-react-*.tgz`, true),
      codeExample('Application entry', `import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
document.documentElement.dataset.look = 'folio'

// Include this only on pages using the chart.
import '@signal/ui/trend'`, true),
    )
    return main
  },
}
