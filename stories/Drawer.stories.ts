import { openDialog } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Drawer' }

const render = recipe('Drawer', {
  inputs: 'dialog.sg-dialog.sg-drawer · openDialog(dialog, opener, fallback?)',
  keyboard: 'Open with Enter. Tab remains inside the drawer. Escape or Close returns focus to the opener.',
  failure: 'A failed history request is explained inside the drawer. Closing still returns to the original view.',
  react: `const drawer = useRef<HTMLDialogElement>(null)
return <>
  <button onClick={e => openDialog(drawer.current!, e.currentTarget)}>Show history</button>
  <dialog className="sg-dialog sg-drawer" ref={drawer} aria-labelledby="title">
    <h2 id="title" tabIndex={-1}>Site history</h2>
    <form method="dialog"><button>Close</button></form>
  </dialog>
</>`,
  script: `<button class="sg-button" id="show" aria-haspopup="dialog">Show history</button>
<script type="module">
  import { openDialog } from '@signal/ui'
  const opener = document.querySelector('#show')
  opener.onclick = () => openDialog(document.querySelector('.sg-drawer'), opener)
</script>`,
  setup(root, failed) {
    const drawer = root.querySelector('dialog')!
    const opener = document.createElement('button')
    opener.className = 'sg-button'
    opener.textContent = 'Show history'
    opener.setAttribute('aria-haspopup', 'dialog')
    root.prepend(opener)
    if (failed) drawer.querySelector('p')!.textContent = 'History unavailable. Check the connection.'
    opener.onclick = () => openDialog(drawer, opener)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
