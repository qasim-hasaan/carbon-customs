import { Fragment, type CSSProperties } from 'react'

/**
 * Splits a heading into masked words that rise in one after another (see .split-word in
 * index.css). Screen readers get the plain sentence. `start` continues the stagger from
 * an earlier SplitText in the same heading.
 */
export function SplitText({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(' ').map((word, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="split-word"><span style={{ '--w': start + i } as CSSProperties}>{word}</span></span>
          </Fragment>
        ))}
      </span>
    </>
  )
}
