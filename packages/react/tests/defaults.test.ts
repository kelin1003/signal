import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

const source = new URL('../src/', import.meta.url);

/** The values that the code uses, and the values that the editor and the property tables show. */
function defaultsOf(file: string) {
  const used: string[] = [];
  const described: string[] = [];
  (function visit(node: ts.Node) {
    if (ts.isBindingElement(node) && node.initializer && (ts.isStringLiteral(node.initializer) || ts.isNumericLiteral(node.initializer))) {
      used.push(`${node.name.getText()}: ${node.initializer.getText()}`);
    }
    if (ts.isPropertySignature(node)) {
      for (const tag of ts.getJSDocTags(node)) {
        const value = ts.getTextOfJSDocComment(tag.comment) ?? '';
        if (tag.tagName.text === 'default' && /^('.*'|\d+)$/.test(value)) described.push(`${node.name.getText()}: ${value}`);
      }
    }
    ts.forEachChild(node, visit);
  })(ts.createSourceFile(file, readFileSync(new URL(file, source), 'utf8'), ts.ScriptTarget.Latest, true));
  return { used: [...new Set(used)].sort(), described: [...new Set(described)].sort() };
}

it.each(readdirSync(source).filter(file => file.endsWith('.tsx')))('%s describes each default value', file => {
  const { used, described } = defaultsOf(file);
  expect(described).toEqual(used);
});
