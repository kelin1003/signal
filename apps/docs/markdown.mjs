import { readFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';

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

md.renderer.rules.link_open = (tokens, i, options, { linkMap }, renderer) => {
  const token = tokens[i];
  const original = token.attrGet('href');
  const target = checkedLink(Object.hasOwn(linkMap, original) ? linkMap[original] : original);
  token.attrSet('href', target);
  if (external.test(target)) {
    token.attrSet('target', '_blank');
    token.attrSet('rel', 'noopener noreferrer');
  }
  return renderer.renderToken(tokens, i, options);
};

export function renderMarkdown(source, { linkMap = {}, rawHref } = {}) {
  // The article template already supplies the document title.
  const body = md.render(source.replace(/^# [^\n]+\n/, ''), { linkMap });
  return rawHref ? body + `<p class="raw-doc"><a href="${md.utils.escapeHtml(checkedLink(rawHref))}">View raw Markdown source</a></p>` : body;
}

export function renderMarkdownFile(filePath, options) {
  return renderMarkdown(readFileSync(filePath, 'utf8'), options);
}
