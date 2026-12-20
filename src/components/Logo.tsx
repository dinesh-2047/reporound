export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" aria-label="RepoRound home" href="/">
      <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden>
        <path fill="#ff9968" d="M4 0h24v2h2v2h2v24h-2v2h-2v2H4v-2H2v-2H0V4h2V2h2z" />
        <path fill="#181124" d="M6 8h4v3h3v3h3v4h-3v3h-3v3H6v-4h3v-3h3v-2H9v-3H6zm11 12h9v4h-9z" />
      </svg>
      {!compact && <span>RepoRound</span>}
    </a>
  )
}
