import type { DetailedHTMLProps, HTMLAttributes } from 'react'
import type { TrendModel } from '@signal/ui'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'sg-trend': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { model: TrendModel }
    }
  }
}

