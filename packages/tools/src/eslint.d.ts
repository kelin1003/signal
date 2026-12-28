import type { Linter, Rule } from 'eslint';

/** Rules for products that use Signal. Add `configs.recommended` to eslint.config.js. */
declare const plugin: {
  meta: { name: string };
  rules: Record<'known-class' | 'known-value' | 'known-token' | 'no-deprecated' | 'icon-button-name', Rule.RuleModule>;
  configs: { recommended: Linter.Config };
};
export default plugin;
