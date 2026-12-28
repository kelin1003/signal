import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../apps/docs/markdown.mjs';

test('guide markup is escaped and code spans stay literal', () => {
  const html = renderMarkdown('# Title\n\n## Steps\n\n1. <script>\n2. `[link](file)`');
  assert.match(html, /<h2 id="steps">Steps<\/h2>/);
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

test('guide tables have the name of their section, and code blocks can be copied', () => {
  const html = renderMarkdown('## Plans & modes\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```sh\npnpm build <x>\n```');
  assert.match(html, /role="region" aria-label="Plans &amp; modes" tabindex="0"><table class="sg-table">/);
  assert.match(html, /<div class="sg-code-block"><pre><code>pnpm build &lt;x&gt;<\/code><\/pre>\s*<button [^>]*data-copy hidden>/);
  assert.match(renderMarkdown('| A |\n| - |\n| 1 |'), /aria-label="Table"/);
});
