import Image from 'next/image'
import art from '@/art/detective.png'
import { IndexList } from './IndexList'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { ArrowRight, Play, ChevronDown } from 'lucide-react'
import { type Props, start } from '@/features/challenges/Catalog'
const Demo = dynamic(() => import('./Demo'), {
  loading: () => (
    <div className="card demoLoading pulse" role="status">
      Loading demo…
    </div>
  ),
})
export function Landing({ data }: { data?: Props }) {
  const [demo, reveal] = useState(false)
  const [busy, wait] = useState(false)
  function openDemo() {
    reveal(true)
    requestAnimationFrame(() => {
      const section = document.getElementById('demo')
      section?.focus({ preventScroll: true })
      section?.scrollIntoView({
        block: 'center',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    })
  }
  const ongoing = data?.home.sessions.find((x) => !x.expires)
  return (
    <>
      <section className="cover">
        <div className="copy">
          <h1>
            Hunt bugs in
            <br />
            <em>
              real code.
              <svg aria-hidden viewBox="0 0 360 21" preserveAspectRatio="none">
                <path d="M4 16C95 4 220 -3 355 11C283 6 132 8 36 17" />
              </svg>
            </em>
          </h1>
          <p>
            Practice debugging in real repositories. Read the issue, fix the code and run the tests in
            your browser.
          </p>
          <div className="actions">
            {ongoing ? (
              <a className="btn primary" href={'/workspace/' + ongoing.id}>
                Resume practice <ArrowRight />
              </a>
            ) : (
              <button
                className="btn primary"
                disabled={busy || !data}
                onClick={() => {
                  wait(true)
                  void start('shipping-rates', false, false, data?.home.user.guest).finally(() =>
                    wait(false),
                  )
                }}
              >
                {busy ? 'Opening…' : 'Start practicing'}
                <ArrowRight />
              </button>
            )}
            <button className="try" onClick={openDemo}>
              <Play fill="currentColor" /> Try demo
            </button>
          </div>
        </div>
        <button aria-label="Open interactive demo" className="spot" onClick={openDemo}>
          <Image
            src={art}
            alt=""
            sizes="(max-width:760px) 90vw, (min-width:1400px) 590px, 45vw"
            preload
          />
          <span className="scanner" aria-hidden />
        </button>
      </section>
      <IndexList data={data} />
      <section
        className="section split topborder"
        id="demo"
        tabIndex={-1}
        aria-label="Shopping cart demo"
      >
        <div className="stack">
          <small className="eyebrow">Try it here</small>
          <h2>Find the cart bug</h2>
          <p>
            A customer changes the quantity from 2 to 4. The cart shows 6. Inspect the code and run the
            tests, then open the workspace to fix the bug.
          </p>
          <button
            className="btn self-start"
            onClick={() => start('shopping-cart', false, false, data?.home.user.guest)}
          >
            Open workspace <ArrowRight />
          </button>
        </div>
        {demo ? (
          <Demo />
        ) : (
          <button className="card demoStart" onClick={openDemo}>
            <span className="sampleCode" aria-hidden>
              <b>cart.js</b>
              <code>update(cart, 'A', 4)</code>
              <code>Expected 4 · Received 6</code>
            </span>
            <span className="btn">
              <Play /> Load demo
            </span>
          </button>
        )}
      </section>
      <section className="section split topborder">
        <h2>Common questions</h2>
        <div>
          {[
            [
              'Which technologies can I practice?',
              'JavaScript, TypeScript, React, Node.js and Express. The editor also supports HTML and CSS.',
            ],
            [
              'Can I use it for free?',
              'Yes. Sign in for free and practice on desktop Chrome or Edge. WebContainers require a network connection.',
            ],
            [
              'Are my scores verified?',
              'Practice results run in your browser. They are designed for learning and can be modified locally.',
            ],
            [
              'Is every session recorded?',
              'No. Replay requires your consent before you begin. Workspace progress is saved so you can resume.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <ChevronDown className="ml-auto" />
              </summary>
              <p className="pb-5">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
