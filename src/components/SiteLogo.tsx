export function SiteLogo() {
  return (
    <a className="brand" aria-label="RepoRound home" href="/">
      <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden shapeRendering="crispEdges">
        <path
          fill="currentColor"
          d="M6 1h4v4H6zm20 0h4v4h-4zM10 5h4v4h-4zm12 0h4v4h-4zM1 9h4v4h4V9h18v4h4V9h4v7h-5v3h6v4h-6v3h5v7h-4v-4h-4v3h-5v3h-8v-3H9v-3H5v4H1v-7h5v-3H0v-4h6v-3H1Z"
        />
        <path fill="#ff721c" d="M9 17h7v14h-3v-3H9zm11 0h7v11h-4v3h-3Z" />
        <path fill="var(--bg)" d="M12 11h3v3h-3zm9 0h3v3h-3z" />
        <path fill="currentColor" d="M11 20h3v3h-3zm11 4h3v3h-3z" />
      </svg>
      RepoRound
    </a>
  )
}
