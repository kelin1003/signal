import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../apps/docs/markdown.mjs';

test('guide markup is escaped and code spans stay literal', () => {
  const html = renderMarkdown('# Title\n\n## Steps\n\n1. <script>\n2. `[link](file)`');
  assert.match(html, /<h2>Steps<\/h2>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<code>\[link\]\(file\)<\/code>/);
  assert.doesNotMatch(html, /<h1>|<a /);
});

test('guide links use checked local paths or HTTPS', () => {
  assert.match(renderMarkdown('[doc](./doc.html)'), /href="\.\/doc.html"/);
  assert.match(renderMarkdown('[doc](https://example.com/guide)'), /noopener noreferrer/);
  assert.doesNotMatch(renderMarkdown('[x](javascript:alert)'), /href=/);
  assert.throws(() => renderMarkdown('[x](//example.com)'), /Unsupported/);
  assert.throws(() => renderMarkdown('[x](safe)', {linkMap:{safe:'javascript:alert'}}), /Unsupported/);
});
