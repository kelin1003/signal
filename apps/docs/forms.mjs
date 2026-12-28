import { code, table } from './html.mjs';
import { reactExample } from './library.mjs';
import { example } from './start.mjs';

// The page shows the same files that it runs, so an example cannot differ from its code.
const markup = example('form.html');
const source = (title, text) => `<details class="sg-disclosure"><summary>${title}</summary>${code(text)}</details>`;

export const forms = {
  slug: 'forms',
  title: 'Forms and validation',
  summary: 'When to check an answer, how to write an error, and what each control gives to a form.',
  body: `<h2 id="try">Try a complete form</h2>
    <p>Send the empty form first. Then use the name “North 07”, which the example does not accept. With the name “No reply”, the example shows a server that does not answer. Your answers do not leave this page.</p>
    <div class="specimen">${markup}</div>
    <script type="module" src="./docs/form.js"></script>
    ${source('HTML of the form', markup)}
    ${source('JavaScript of the form', example('form.js'))}
    ${source('The same form in React', reactExample('Form'))}
    <p>The layout of a form belongs to your product. The example has one rule for it:</p>
    ${code('.report-form { display: grid; gap: var(--sg-space-5); max-inline-size: 40rem; }')}

    <h2 id="time">Check at the correct time</h2>
    <ul>
      <li><strong>At the first attempt.</strong> Check the answers when the operator sends the form. Do not show an error while the operator writes an answer for the first time.</li>
      <li><strong>After an error.</strong> Check the question again at each change, and remove the error when the answer is correct. Keep the summary until the next attempt, because the page must not move while the operator writes.</li>
      <li><strong>Earlier, in two controls.</strong> A Combobox shows its error when the operator leaves the field. A Time Range shows its error when the operator applies the range.</li>
    </ul>
    <p>Keep the submit button available. A disabled button does not say which answer is missing.</p>

    <h2 id="show">Show each error in two places</h2>
    <ol>
      <li><strong>At the question.</strong> Replace the help with the error. Set <code>aria-invalid="true"</code> on the control, and keep the id of the text in <code>aria-describedby</code>.</li>
      <li><strong>In a summary at the start of the form.</strong> Write the same text as a link to the question, and move the focus to the summary.</li>
    </ol>
    <p>For a set of options, the control is the fieldset. For a Time Range, use the two fields, because a group is not valid or invalid. Write the error in words, because the red color and the thick border do not give the reason.</p>

    <h2 id="write">Write the correction</h2>
    <p>Say what the operator must do. Do not write a code, and do not blame the operator.</p>
    ${table('Error texts', ['Do not write', 'Write'], [
      ['Invalid input', 'Enter a report name.'],
      ['Required', 'Select who receives the report.'],
      ['Error 409', 'A report with this name exists. Enter a different name.'],
      ['Wrong date', 'The end is after the newest evidence. Enter 2026-01-15 10:05 UTC or earlier.'],
    ])}
    <p>Write each text yourself. The message of the browser has the language of the browser, and not the language of your page.</p>
    <p>Write “(optional)” in the label of a question that can stay empty. A star or a color alone is not clear. Ask only for the data that the task needs.</p>

    <h2 id="server">Expect problems from the server</h2>
    <ul>
      <li>The server must check all answers again. A browser can skip each check.</li>
      <li>Show an error of the server in the same two places, and keep all answers. A Combobox and a Time Range keep this error when their own error ends.</li>
      <li>While the form waits, set <code>aria-busy="true"</code> and <code>aria-disabled="true"</code> on the submit button, and ignore a second attempt. The attribute <code>disabled</code> would remove the focus.</li>
      <li>When the server does not reply, say that the form was not sent. Keep the answers, and let the operator try again.</li>
      <li>Before an action that stops a service for other people, show the answers again and ask for a confirmation in a <a href="./component-dialog.html">Dialog</a>.</li>
    </ul>

    <h2 id="controls">What each control gives to the form</h2>
    ${table('Controls in a form', ['Control', 'Form data', 'Problems that the control finds'], [
      ['<a href="./component-text-input.html">Text Input</a>, <a href="./component-text-area.html">Text Area</a>, <a href="./component-select.html">Select</a>',
        'The text, or the value of the option.', 'None. The browser finds an empty field with <code>required</code>.'],
      ['<a href="./component-combobox.html">Combobox</a>', 'The value of the option, from the hidden input. It is empty without a selection.',
        'Text that is not an option.'],
      ['<a href="./component-time-range.html">Time Range</a>', 'The two times that the fields show, in UTC, such as <code>2026-01-15T09:05</code>. Each field needs its own name.',
        'A missing time, an end before the start, an end after the newest evidence, and a range that is too long.'],
      ['<a href="./component-radio.html">Radio</a>', 'The value of the selected option. Nothing without an answer.', 'None. Set <code>required</code> on each option.'],
      ['<a href="./component-checkbox.html">Checkbox</a>', 'Its value when it is selected, and nothing when it is clear.',
        'None. With <code>required</code>, the operator must select it. The browser cannot check that one checkbox of a set is selected. Check this yourself, and show the error at the first checkbox.'],
      ['<a href="./component-switch.html">Switch</a>', 'Do not use it for an answer. A switch applies immediately.', 'None. When a change is not saved, show an error.'],
    ])}
    <p>A form reset returns each control to its first value. This is also true for a Combobox, a Time Range and the selection of a table, and they report the change to your code.</p>
    <p>When your application holds a value, only your application changes it. In React, a form reset does not change your state. Set the state again in <code>onReset</code> of the form. In HTML, set <code>keepOnReset: true</code> in <code>bindCombobox</code>, <code>bindTimeRange</code> or <code>bindTableSelection</code>, and set the new value in your own listener for the reset.</p>

    <h2 id="script">Without a script, or with a form library</h2>
    <p>The attribute <code>required</code> also works without a script. The browser then shows its own messages. The script of the example sets <code>noValidate</code>, so that only one of the two shows an error. A Combobox needs a script. Use a Select in a form that must work without one.</p>
    <p>Signal has no function for a complete form. In React, <code>TextField</code>, <code>TextArea</code>, <code>SelectField</code> and <code>Checkbox</code> pass <code>ref</code>, <code>name</code>, <code>onChange</code> and <code>onBlur</code> to the native control. <code>Combobox</code>, <code>RadioGroup</code> and <code>TimeRangeField</code> report a value with <code>onValueChange</code>.</p>`,
};
