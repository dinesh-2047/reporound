'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap section stack">
      <h2>Something interrupted this page.</h2>
      <button className="btn" onClick={reset}>
        Try again
      </button>
      <a href="/dashboard">Back to dashboard</a>
    </div>
  )
}
