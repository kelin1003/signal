import { RuleTester } from 'eslint';
import ts from 'typescript-eslint';
import { describe, expect, it } from 'vitest';
import plugin from '../src/eslint.js';

RuleTester.describe = describe;
RuleTester.it = it;

const jsx = { parserOptions: { ecmaFeatures: { jsx: true } } };
const tester = new RuleTester({ languageOptions: jsx });
const tsx = { parser: ts.parser, ...jsx };

tester.run('known-class', plugin.rules['known-class'], {
  valid: [
    '<button className="sg-button" />',
    '// <button class="sg-buton">',
    { code: 'const cells = new Map<string, number>()', languageOptions: tsx },
  ],
  invalid: [
    {
      code: '<button className="sg-buton" />',
      errors: [{
        message: '"sg-buton" is not a Signal class. Use "sg-button".', line: 1, column: 20, endColumn: 28,
        suggestions: [{ messageId: 'use', output: '<button className="sg-button" />' }],
      }],
    },
    {
      code: 'const view = (wrong: boolean) => <p className={wrong ? "sg-buton" : undefined}>Text</p>',
      languageOptions: tsx,
      errors: [{ messageId: 'problem', suggestions: 1 }],
    },
    { code: 'root.innerHTML = `\n<p class="sg-buton">${text}</p>`', errors: [{ messageId: 'problem', line: 2, column: 11, suggestions: 1 }] },
  ],
});

tester.run('known-value', plugin.rules['known-value'], {
  valid: ['<button className="sg-button" data-variant="primary" />'],
  invalid: [{
    code: '<button className="sg-button" data-variant="primry" />',
    errors: [{
      message: /data-variant="primry" is not valid on sg-button\. Use primary/,
      suggestions: [{ messageId: 'use', output: '<button className="sg-button" data-variant="primary" />' }],
    }],
  }],
});

tester.run('known-token', plugin.rules['known-token'], {
  valid: ['<p style={{ color: "var(--sg-text)" }} />'],
  invalid: [{
    code: '<p style={{ color: "var(--sg-txt)" }} />',
    errors: [{ messageId: 'problem', suggestions: [{ messageId: 'use', output: '<p style={{ color: "var(--sg-text)" }} />' }] }],
  }],
});

tester.run('no-deprecated', plugin.rules['no-deprecated'], {
  valid: ['<i className="sg-mark" />'],
  invalid: [
    { code: '<i className="folio-mark" />', output: '<i className="sg-mark" />', errors: 1 },
    {
      // The product can define --label in a style sheet that ESLint does not see.
      code: 'const font = "var(--label)"',
      output: null,
      errors: [{ messageId: 'problem', suggestions: [{ messageId: 'use', output: 'const font = "var(--sg-mono)"' }] }],
    },
  ],
});

tester.run('icon-button-name', plugin.rules['icon-button-name'], {
  valid: ['<button className="sg-button sg-icon-button" aria-label="Refresh readings" />'],
  invalid: [{ code: '<button className="sg-button sg-icon-button"><svg /></button>', errors: 1 }],
});

it('enables each rule in the recommended configuration', () => {
  expect(Object.keys(plugin.configs.recommended.rules ?? {}).sort())
    .toEqual(Object.keys(plugin.rules).map(name => `@signal/${name}`).sort());
});
