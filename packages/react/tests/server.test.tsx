import { readdirSync } from 'node:fs';
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import type { ComponentType } from 'react';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import * as root from '@signal/react';

const names = readdirSync(new URL('../examples', import.meta.url)).map(file => file.replace('.tsx', ''));

afterEach(() => { vi.restoreAllMocks(); });

it.each(names)('renders the %s example on a server without a warning', async name => {
  const error = vi.spyOn(console, 'error');
  const warn = vi.spyOn(console, 'warn');
  const { default: Example } = await import(`../examples/${name}.tsx`) as { default: ComponentType };
  const html = renderToString(<StrictMode><Example /></StrictMode>);
  expect(html).not.toBe('');
  expect(html).not.toMatch(/\[object Object\]|undefined|NaN/);
  // An id must not occur two times, and each reference must have a target.
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [, list] of html.matchAll(/ (?:for|aria-labelledby|aria-describedby|aria-controls|popoverTarget|popovertarget)="([^"]+)"/g)) {
    for (const id of list.split(' ')) expect(ids).toContain(id);
  }
  expect(error).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
});

it('has an example for each component', () => {
  const components = Object.keys(root).filter(name => /^[A-Z]/.test(name) && name !== 'MenuItem');
  expect(names).toEqual(expect.arrayContaining([...components, 'Trend', 'Topology']));
});

it('has a component for each name in the catalogue', () => {
  const entries: { react?: string }[] = catalogue;
  const listed = entries.flatMap(entry => entry.react ?? []);
  expect([...Object.keys(root), 'Trend', 'Topology']).toEqual(expect.arrayContaining(listed));
});

it('keeps the charts out of the root entry', async () => {
  // The chart modules define elements, so their import would show in the registry of a browser.
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../dist/index.js', import.meta.url), 'utf8');
  expect(source).not.toMatch(/trend|topology/);
});

it("starts each built file that uses a hook or an event with 'use client'", async () => {
  const { readFile } = await import('node:fs/promises');
  const files = readdirSync(new URL('../dist', import.meta.url)).filter(file => file.endsWith('.js'));
  const read = (file: string) => readFile(new URL(`../dist/${file}`, import.meta.url), 'utf8');
  const interactive: string[] = [];
  for (const file of files) {
    const source = await read(file);
    if (!/\buse[A-Z]\w*\(|\bon[A-Z]\w*: |\baddEventListener\(/.test(source)) continue;
    interactive.push(file);
    expect(source, file).toMatch(/^'use client';/);
  }
  expect(interactive).toEqual(expect.arrayContaining(['button.js', 'combobox.js', 'dialog.js', 'navigation.js', 'refs.js', 'toast.js', 'trend.js']));
});
