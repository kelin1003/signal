import { openDialog } from '@signal/ui'
import { snapshot } from '@signal/incident-model'
import { example } from './guide'

/** Supply a unique heading ID, accessible name and close button. Use openDialog with the opener and an optional focusable fallback if the opener disappears. */
export default { title: 'Components/Dialog' }

const guide = {
  name: 'Dialog' as const,
  inputs: '.sg-dialog on dialog · openDialog(dialog, opener, fallback?)',
  guidance: 'Use a modal for a short inspection that interrupts the current task. Keep evidence inline for printable reports and side-by-side comparisons.',
  keyboard: 'Name the dialog with its heading. Initial focus moves to a heading with tabindex="-1". Tab stays inside, Escape closes and focus returns to the opener.',
  failure: 'Simulate a row disappearing during inspection. Close the dialog to move focus to the results heading, then restore the sample.',
  html: `<button type="button" id="inspect" class="sg-button">Inspect</button>
<dialog class="sg-dialog" aria-labelledby="title">
  <h2 id="title" tabindex="-1">North 07</h2>
  <form method="dialog"><button class="sg-button">Close</button></form>
</dialog>
<script type="module">
  import { openDialog } from '@signal/ui'
  const opener = document.querySelector('#inspect')
  opener.onclick = () => openDialog(document.querySelector('dialog'), opener)
</script>`,
  react: `const dialog = useRef<HTMLDialogElement>(null)

<button className="sg-button" type="button"
  onClick={e => openDialog(dialog.current!, e.currentTarget)}>Inspect</button>
<dialog className="sg-dialog" ref={dialog} aria-labelledby="title">
  <h2 id="title" tabIndex={-1}>North 07</h2>
  <form method="dialog"><button className="sg-button">Close</button></form>
</dialog>`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="row">
      <h2 tabindex="-1" style="margin:0">Site results</h2>
      <button class="sg-button" type="button" aria-haspopup="dialog">Inspect North 07</button>
    </div>
    <dialog class="sg-dialog" aria-labelledby="site-title">
      <div class="stack">
        <h2 id="site-title" tabindex="-1">North 07</h2>
        <p>${failed ? 'North 07 left the filtered results.' : snapshot().north.summary}</p>
        <form method="dialog"><button class="sg-button">Close</button></form>
      </div>
    </dialog>`
    const dialog = root.querySelector('dialog')!
    const opener = root.querySelector('button')!
    const target = root.querySelector('h2')!
    opener.onclick = () => {
      openDialog(dialog, opener, target)
      if (failed) {
        opener.remove()
        const reset = document.createElement('button')
        reset.className = 'sg-button'
        reset.textContent = 'Restore site'
        reset.onclick = () => { reset.replaceWith(opener); opener.focus() }
        target.after(reset)
      }
    }
  },
}

/** <dialog class="sg-dialog" aria-labelledby="title"><h2 id="title" tabindex="-1">Details</h2><form method="dialog"><button class="sg-button">Close</button></form></dialog> */
export const Overview = { render: () => example(guide) }
/** Simulate a row disappearing during inspection. Close the dialog to move focus to the results heading, then restore the sample. */
export const Failure = { render: () => example(guide, true) }
