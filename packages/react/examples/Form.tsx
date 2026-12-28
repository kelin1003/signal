import { Button, Checkbox, Combobox, Notice, RadioGroup, TextArea, TextField, TimeRangeField } from '@signal/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const sites = [
  { value: 'north-07', label: 'North 07', detail: 'Oslo' },
  { value: 'north-12', label: 'North 12', detail: 'Oslo' },
  { value: 'west-12', label: 'West 12', detail: 'Málaga' },
];
const hour = 3_600_000;
const newestReading = Date.UTC(2026, 0, 15, 10, 5);

type Answer = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** The error for each question that the browser checks. The key is the id of the question. */
const corrections: Record<string, string> = {
  report: 'Enter a report name.',
  site: 'Select a site from the list.',
  receiver: 'Select who receives the report.',
  feed: 'Confirm that you checked the monitoring feed.',
};

type Problem = Readonly<{
  /** The id of the question, or an empty text when the problem is not in an answer. */
  id: string;
  text: string;
  /** Combobox and TimeRangeField show the problems that they find. */
  shown?: boolean;
}>;

/** A question is one control with an id, or the fieldset around the controls of one answer. */
const questionOf = (control: Answer) => control.id || control.closest('fieldset')!.id;

/** The browser finds a missing answer. The components find the other problems. */
function problemOf(control: Answer): Problem | null {
  if (control.checkValidity()) return null;
  const id = questionOf(control);
  return control.validity.customError ? { id, text: control.validationMessage, shown: true } : { id, text: corrections[id] };
}

function focusAnswer(id: string) {
  const question = document.getElementById(id)!;
  (question.querySelector<HTMLElement>('input:invalid') ?? question.querySelector('input') ?? question).focus();
}

/** Your request goes here. The server must check all answers again, because a browser can skip each check. */
async function send(answers: FormData): Promise<Problem[]> {
  await new Promise(resolve => setTimeout(resolve, 600));
  const name = String(answers.get('report')).trim().toLowerCase();
  if (name === 'no reply') throw new Error('No reply');
  return name === 'north 07' ? [{ id: 'report', text: 'A report with this name exists. Enter a different name.' }] : [];
}
const noReply: Problem[] = [{ id: '', text: 'The server did not reply. Your answers are still here. Send the report again.' }];

export default function Example() {
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const [summary, setSummary] = useState<readonly Problem[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const notice = useRef<HTMLDivElement>(null);
  const site = useRef<HTMLInputElement>(null);

  // The notice must be in the page before it can take the focus.
  useEffect(() => {
    if (summary.length) notice.current!.focus();
  }, [summary]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setMessage('');
    const answers = [...form.querySelectorAll<Answer>('input, select, textarea')];
    const found = answers.map(problemOf).filter(problem => problem !== null);
    // Each radio button of a question gives the same problem.
    let problems = [...new Map(found.map(problem => [problem.id, problem])).values()];
    if (!problems.length) {
      setBusy(true);
      const submitted = new FormData(form);
      problems = await send(submitted).catch(() => noReply);
      setBusy(false);
      // A response describes the submitted answers, never edits made while waiting.
      if (JSON.stringify([...submitted]) !== JSON.stringify([...new FormData(form)])) {
        const update = problems.length
          ? 'The report was not sent. Your latest edits are still here.'
          : 'The previous version was sent. Your latest edits are still here and have not been sent.';
        setSummary([]);
        setErrors({});
        setMessage(update);
        return;
      }
    }
    setErrors(Object.fromEntries(problems.filter(problem => !problem.shown).map(({ id, text }) => [id, text])));
    setSummary(problems);
    if (problems.length) return;
    form.reset();
    setMessage('The report was sent.');
  }

  /** After an error, check the question again at each change. A new error waits for the next attempt. */
  function recheck(control: Answer) {
    const id = questionOf(control);
    if (!errors[id]) return;
    const problem = problemOf(control);
    setErrors({ ...errors, [id]: problem && !problem.shown ? problem.text : '' });
  }

  return (
    <form
      className="report-form"
      noValidate
      onSubmit={submit}
      onChange={(event: FormEvent) => recheck(event.target as Answer)}
    >
      {summary.length > 0 && (
        <Notice tone="danger" ref={notice} role="group" aria-labelledby="summary" tabIndex={-1}>
          <strong id="summary">The report was not sent.</strong>
          <ul>
            {summary.map(({ id, text }) => (
              <li key={id}>
                {id ? <a href={`#${id}`} onClick={event => { event.preventDefault(); focusAnswer(id); }}>{text}</a> : text}
              </li>
            ))}
          </ul>
        </Notice>
      )}
      <TextField id="report" label="Report name" name="report" required maxLength={40} autoComplete="off"
        help="Use up to 40 characters." error={errors.report} />
      <Combobox id="site" label="Site" name="site" required options={sites} ref={site} onValueChange={() => recheck(site.current!)}
        help="Type a part of the name, for example North." error={errors.site} />
      <TimeRangeField id="period" label="Period of the evidence (UTC)" startName="start" endName="end" required nowMs={newestReading}
        maxMs={24 * hour} defaultValue={{ startMs: newestReading - hour, endMs: newestReading }}
        presets={[{ minutes: 60, label: '1 hour' }, { minutes: 480, label: '8 hours' }]} />
      <RadioGroup id="receiver" label="Receiver" name="receiver" required
        options={[{ value: 'shift', label: 'Next shift' }, { value: 'field', label: 'Field team' }]}
        help="Only the receiver can read the report." error={errors.receiver} />
      <TextArea label="Handover note (optional)" name="note" rows={3} maxLength={500} />
      <Checkbox id="feed" label="I checked the monitoring feed" name="feed" value="checked" required
        help="A silent feed looks like a quiet network." error={errors.feed} />
      <div><Button type="submit" variant="primary" busy={busy}>Send report</Button></div>
      <p role="status">{message}</p>
    </form>
  );
}
