// Write Code Connect templates with the address of the published library. See docs/figma.md.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const source = 'figma/code-connect'
export const frameworks = {
  react: { label: 'React', language: 'jsx' },
  html: { label: 'HTML', language: 'html' },
}

/** Replace "// url=signal:<component set>" with the address of the node. */
export function resolve(template, { file, nodes }) {
  return template.replace(/^\/\/ url=signal:(.+)$/m, (_, name) => {
    if (!nodes[name]) throw Error(`Code Connect: library.json has no node for "${name}". Run "Show ids for Code Connect" in the plugin.`)
    return `// url=${file}?node-id=${nodes[name].replace(':', '-')}`
  })
}

export async function connect(output) {
  const library = JSON.parse(await readFile(join(source, 'library.json'), 'utf8'))
  if (library.file.includes('REPLACE_WITH_FILE_KEY')) return 'Code Connect waits for the address of a published library in figma/code-connect/library.json.'
  for (const [framework, config] of Object.entries(frameworks)) {
    await mkdir(join(output, framework), { recursive: true })
    await writeFile(join(output, framework, 'figma.config.json'), JSON.stringify({ codeConnect: { include: ['*.figma.ts'], ...config } }, null, 2) + '\n')
    for (const name of (await readdir(join(source, framework))).filter(file => file.endsWith('.figma.ts'))) {
      await writeFile(join(output, framework, name), resolve(await readFile(join(source, framework, name), 'utf8'), library))
    }
  }
  return `Code Connect templates are in ${output}.`
}
