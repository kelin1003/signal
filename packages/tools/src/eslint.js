import { loadContract } from './contract.js';
import { findProblems } from './check.js';

/**
 * @typedef {import('./check.js').Problem} Problem
 * @typedef {import('./check.js').Rule} RuleName
 */

/** One scan supplies all rules. @type {WeakMap<object, Problem[]>} */
const scans = new WeakMap();

/** @param {import('eslint').SourceCode} source */
function scan(source) {
  let problems = scans.get(source);
  if (!problems) {
    let text = source.text;
    for (const { range } of source.getAllComments()) {
      if (range) text = text.slice(0, range[0]) + text.slice(...range).replace(/[^\n]/g, ' ') + text.slice(range[1]);
    }
    problems = findProblems(text, loadContract());
    scans.set(source, problems);
  }
  return problems;
}

/**
 * @param {RuleName} name
 * @param {string} description
 * @returns {import('eslint').Rule.RuleModule}
 */
function rule(name, description) {
  return {
    meta: {
      type: name === 'no-deprecated' ? 'suggestion' : 'problem',
      docs: { description, recommended: true },
      fixable: name === 'no-deprecated' ? 'code' : undefined,
      hasSuggestions: true,
      schema: [],
      messages: { problem: '{{message}}', use: 'Use "{{name}}".' },
    },
    create(context) {
      const source = context.sourceCode;
      return {
        Program() {
          for (const { rule, start, end, message, fix, suggestions = [] } of scan(source)) {
            if (rule !== name) continue;
            const text = source.text.slice(start, end);
            // ESLint sees one file. Another file can define a variable that has no Signal prefix.
            const safe = fix && !(text.startsWith('--') && !text.startsWith('--sg-'));
            const replace = (/** @type {string} */ value) => (/** @type {import('eslint').Rule.RuleFixer} */ fixer) =>
              fixer.replaceTextRange([start, end], value);
            context.report({
              loc: { start: source.getLocFromIndex(start), end: source.getLocFromIndex(end) },
              messageId: 'problem',
              data: { message },
              fix: safe ? replace(fix) : null,
              suggest: (safe || !fix ? suggestions : [fix]).map(name => ({ messageId: 'use', data: { name }, fix: replace(name) })),
            });
          }
        },
      };
    },
  };
}

/** @type {import('./eslint.js').default} */
const plugin = {
  meta: { name: '@signal/tools' },
  rules: {
    'known-class': rule('known-class', 'Use only the "sg-" classes that Signal publishes.'),
    'known-value': rule('known-value', 'Use only the documented values of a Signal attribute.'),
    'known-token': rule('known-token', 'Use only the "--sg-" variables that Signal publishes.'),
    'no-deprecated': rule('no-deprecated', 'Replace the names that a later version of Signal removes.'),
    'icon-button-name': rule('icon-button-name', 'Give each icon button an accessible name.'),
  },
  configs: {
    recommended: {
      name: '@signal/tools/recommended',
      rules: {
        '@signal/known-class': 'error',
        '@signal/known-value': 'error',
        '@signal/known-token': 'error',
        '@signal/no-deprecated': 'warn',
        '@signal/icon-button-name': 'error',
      },
    },
  },
};
plugin.configs.recommended.plugins = { '@signal': plugin };

export default plugin;
