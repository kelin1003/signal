const printButton = document.querySelector('#print')
printButton.hidden = false
printButton.addEventListener('click', () => window.print())

const checklist = document.querySelector('form')
const progress = checklist.querySelector('[role="status"]')

function updateProgress() {
  const total = checklist.querySelectorAll('input').length
  const completed = checklist.querySelectorAll('input:checked').length
  progress.textContent = `${completed} of ${total} complete`
}

checklist.addEventListener('change', updateProgress)
// Reset fires before the browser restores the original checkbox values.
checklist.addEventListener('reset', () => requestAnimationFrame(updateProgress))
window.addEventListener('pageshow', updateProgress)
