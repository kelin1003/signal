import { Component, StrictMode, type ComponentType, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@signal/ui/styles.css';
import '@signal/ui/folio.css';
import { Behavior } from './behavior';
import { Checks } from './checks';
import './gallery.css';

const files = import.meta.glob<ComponentType>('../../packages/react/examples/*.tsx', { eager: true, import: 'default' });
const examples = Object.entries(files).map(([path, Example]) => ({ name: path.slice(path.lastIndexOf('/') + 1, -4), Example }));

// ?example=Button shows one example, and more than one is possible. ?checks and ?behavior show the pages for the browser tests.
// ?theme=dark, ?look=folio, ?density=compact, ?dir=rtl and ?server change the page.
const params = new URLSearchParams(location.search);
const page = document.documentElement;
for (const name of ['theme', 'look', 'density', 'contrast']) {
  const value = params.get(name);
  if (value) page.setAttribute(`data-${name}`, value);
}
page.dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr';

/** A failure in one example must not remove the others. */
class Boundary extends Component<{ children: ReactNode }, { message?: string }> {
  state: { message?: string } = {};
  static getDerivedStateFromError(error: Error) { return { message: error.message }; }
  render() {
    return this.state.message ? <p className="sg-notice" data-tone="danger">{this.state.message}</p> : this.props.children;
  }
}

function Gallery({ only }: { only: string[] }) {
  const shown = examples.filter(({ name }) => !only.length || only.includes(name));
  return (
    <>
      <h1>React components</h1>
      {only.length > 0 && <p><a href="./">All examples</a></p>}
      {!shown.length && <p>No example has the name {only.join(', ')}.</p>}
      {shown.map(({ name, Example }) => (
        <section className="example" key={name} data-example={name}>
          <h2><a href={`?example=${name}`}>{name}</a></h2>
          <Boundary><Example /></Boundary>
        </section>
      ))}
    </>
  );
}

const root = document.getElementById('root')!;
const view = params.has('checks') ? <Checks /> : params.has('behavior') ? <Behavior /> : <Gallery only={params.getAll('example')} />;
const app = <StrictMode>{view}</StrictMode>;
if (params.has('server')) {
  // Show the markup of the server first, so that a difference with the client becomes an error.
  const { renderToString } = await import('react-dom/server');
  root.innerHTML = renderToString(app);
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
