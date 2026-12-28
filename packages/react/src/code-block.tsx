'use client';

import { copyText } from '@signal/ui';
import { useRef, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { join } from './join.js';

export type CodeBlockMessages = Readonly<{
  /** The text of the button. */
  copy: string;
  copied: string;
  /** The clipboard is not available. The text is selected, so the operator can copy it. */
  selected: string;
  unavailable: string;
}>;

const english: CodeBlockMessages = {
  copy: 'Copy',
  copied: 'Copied to the clipboard.',
  selected: 'The clipboard is not available. The text is selected.',
  unavailable: 'The clipboard is not available. Copy the text manually.',
};

export type CodeBlockProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The text to show and to copy. */
  code: string;
  /** The texts for a page that is not in English. */
  messages?: Partial<CodeBlockMessages>;
};

const never = () => () => {};

/** Show a command or an identifier that an operator can copy. */
export function CodeBlock({ code, messages, className, ...rest }: CodeBlockProps) {
  const source = useRef<HTMLElement>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof copyText>> | null>(null);
  // The server hides the button, because it does nothing before the script runs.
  const interactive = useSyncExternalStore(never, () => true, () => false);
  const text = { ...english, ...messages };

  async function copy() {
    setResult(null);
    setResult(await copyText(source.current!));
  }

  return (
    <div {...rest} className={join('sg-code-block', className)}>
      <pre><code ref={source}>{code}</code></pre>
      <button type="button" className="sg-button" hidden={!interactive} onClick={copy}>{text.copy}</button>
      <span role="status">{result && text[result]}</span>
    </div>
  );
}
