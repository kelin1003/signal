import { bindCombobox, bindTimeRange } from '@signal/ui';

const form = document.querySelector('.report-form');
const summary = form.querySelector('.sg-notice');
const button = form.querySelector('[type="submit"]');
const status = form.querySelector(':scope > [role="status"]');

/** A question is one control with an id, or the fieldset around the controls of one answer. */
const questionOf = control => control.id ? control : control.closest('fieldset');

/** The browser finds a missing answer. The helpers find the other problems, and they show the error themselves. */
function problemOf(control) {
  if (control.checkValidity()) return null;
  const question = questionOf(control);
  return control.validity.customError
    ? { id: question.id, text: control.validationMessage, shown: true }
    : { id: question.id, text: question.dataset.error };
}

/** The help of each question that shows an error. */
const helpOf = new Map();

/** Show the error in place of the help. Without an error, show the help again. */
function showError(question, error) {
  const text = document.getElementById(question.id + '-help');
  if (error) {
    if (!helpOf.has(question)) helpOf.set(question, text.textContent);
    text.textContent = error;
    question.setAttribute('aria-invalid', 'true');
  } else if (helpOf.has(question)) {
    text.textContent = helpOf.get(question);
    question.removeAttribute('aria-invalid');
    helpOf.delete(question);
  }
}

/** After an error, check the question again at each change. A new error waits for the next attempt. */
function recheck(control) {
  const question = questionOf(control);
  if (!helpOf.has(question)) return;
  const problem = problemOf(control);
  showError(question, problem && !problem.shown ? problem.text : '');
}
form.addEventListener('input', event => recheck(event.target));

function linkTo({ id, text }) {
  const link = document.createElement('a');
  link.href = '#' + id;
  link.textContent = text;
  link.addEventListener('click', event => {
    event.preventDefault();
    const question = document.getElementById(id);
    (question.querySelector('input:invalid') ?? question.querySelector('input') ?? question).focus();
  });
  return link;
}

function showSummary(problems) {
  summary.hidden = problems.length === 0;
  summary.querySelector('ul').replaceChildren(...problems.map(problem => {
    const item = document.createElement('li');
    item.append(problem.id ? linkTo(problem) : problem.text);
    return item;
  }));
  if (problems.length) summary.focus();
}

bindCombobox(form.querySelector('.sg-combobox'), {
  options: [
    { value: 'north-07', label: 'North 07', detail: 'Oslo' },
    { value: 'north-12', label: 'North 12', detail: 'Oslo' },
    { value: 'west-12', label: 'West 12', detail: 'Málaga' },
  ],
  onChange: () => recheck(form.querySelector('#site')),
});
bindTimeRange(form.querySelector('.sg-time-range'), {
  nowMs: Date.UTC(2026, 0, 15, 10, 5), // The time of the newest reading.
  maxMs: 24 * 60 * 60 * 1000,
});

/** Your request goes here. The server must check all answers again, because a browser can skip each check. */
async function send(answers) {
  await new Promise(resolve => setTimeout(resolve, 600));
  const name = answers.get('report').trim().toLowerCase();
  if (name === 'no reply') throw new Error('No reply');
  return name === 'north 07' ? [{ id: 'report', text: 'A report with this name exists. Enter a different name.' }] : [];
}
const noReply = [{ id: '', text: 'The server did not reply. Your answers are still here. Send the report again.' }];

// The browser continues to check the answers, but it does not show its own messages.
form.noValidate = true;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.getAttribute('aria-busy') === 'true') return;
  status.textContent = '';
  const found = [...form.elements].map(problemOf).filter(Boolean);
  // Each radio button of a question gives the same problem.
  let problems = [...new Map(found.map(problem => [problem.id, problem])).values()];
  if (!problems.length) {
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    const submitted = new FormData(form);
    problems = await send(submitted).catch(() => noReply);
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
    // A response describes the submitted answers, never edits made while waiting.
    if (JSON.stringify([...submitted]) !== JSON.stringify([...new FormData(form)])) {
      const update = problems.length
        ? 'The report was not sent. Your latest edits are still here.'
        : 'The previous version was sent. Your latest edits are still here and have not been sent.';
      showSummary([]);
      status.textContent = update;
      return;
    }
  }
  for (const question of form.querySelectorAll('[data-error]')) {
    showError(question, problems.find(problem => problem.id === question.id && !problem.shown)?.text);
  }
  showSummary(problems);
  if (problems.length) return;
  form.reset();
  status.textContent = 'The report was sent.';
});
