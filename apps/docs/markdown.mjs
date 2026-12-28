import { readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import MarkdownIt from 'markdown-it';
import { code } from './html.mjs';
import { repository } from './library.mjs';

const md = new MarkdownIt({ html: false }).disable('image');
const external = /^https:\/\//i;
function checkedLink(href) {
  if (/^\.\/[\w-]+\.(md|html)$/.test(href)) return href;
  if (external.test(href)) {
    const url = new URL(href);
    if (!url.username && !url.password) return url.href;
  }
  throw new Error('Unsupported documentation URL: ' + href);
}

md.renderer.rules.link_open = (tokens, i, options, { linkMap, directory }, renderer) => {
  const token = tokens[i];
  const original = token.attrGet('href');
  // A link to a file that has no page here opens the file in the repository.
  const file = directory !== undefined && /^[\w.-]+(\/[\w.-]+)*$/.test(original);
  const target = checkedLink(Object.hasOwn(linkMap, original) ? linkMap[original]
    : file ? repository + posix.join(directory, original) : original);
  token.attrSet('href', target);
  if (external.test(target)) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  }
  return renderer.renderToken(tokens, i, options);
};

md.renderer.rules.heading_open = (tokens, i, options, env, renderer) => {
  tokens[i].attrSet('id', tokens[i + 1].content.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, ''));
  return renderer.renderToken(tokens, i, options);
};

md.renderer.rules.fence = (tokens, i) => code(tokens[i].content.trimEnd());

md.renderer.rules.table_open = (tokens, i) => {
  const heading = tokens.slice(0, i).findLastIndex(token => token.type === 'heading_open');
  const name = md.utils.escapeHtml(tokens[heading + 1].content || 'Table');
  return `<div class="sg-table-scroll table-scroll" role="region" aria-label="${name}" tabindex="0"><table class="sg-table">`;
};
md.renderer.rules.table_close = () => '</table></div>';

export function renderMarkdown(source, { linkMap = {}, rawHref, directory } = {}) {
  // The article template already supplies the document title.
  const body = md.render(source.replace(/^# [^\n]+\n/, ''), { linkMap, directory });
  return rawHref ? body + `<p class="raw-doc"><a href="${md.utils.escapeHtml(checkedLink(rawHref))}">View raw Markdown source</a></p>` : body;
}

export function renderMarkdownFile(filePath, options) {
  return renderMarkdown(readFileSync(filePath, 'utf8'), { directory: dirname(filePath), ...options });
}
