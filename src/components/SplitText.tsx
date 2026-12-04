import { Fragment, type CSSProperties } from 'react'

/**
 * Splits a heading into masked words that rise in one after another (see .split-word in
 * index.css). The words stay real text separated by spaces, so search engines and screen
 * readers get the sentence once. `start` continues the stagger from an earlier SplitText.
 */
export function SplitText({ text, start = 0 }: { text: string; start?: number }) {
  return text.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="split-word"><span style={{ '--w': start + i } as CSSProperties}>{word}</span></span>
    </Fragment>
  ))
}
