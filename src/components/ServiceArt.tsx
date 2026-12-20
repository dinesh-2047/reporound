// Shared by the library and the workspace problem header.
const art = {
  'movie-alerts': (
    <g transform="rotate(-7 32 32)">
      <rect x="9" y="22" width="46" height="35" rx="4" fill="#ff8027" />
      <path d="M9 22h46v9H9zM9 21l-1-9 45-6 1 9z" fill="#fff8ea" />
      <path d="M15 12l7 7m6-9 7 7m6-9 7 7M17 23l-6 7m20-7-6 7m20-7-6 7" strokeWidth="4" />
      <path d="M27 37l12 7-12 7z" fill="#fff8ea" />
    </g>
  ),
  'issue-comments': (
    <g transform="rotate(-5 32 32)">
      <path d="M54 23H22v23q0 4 5 4h14l9 8v-8h4q5 0 5-5V28q0-5-5-5z" fill="#ff8027" />
      <path d="M11 9h30q6 0 6 6v19q0 6-6 6H26l-11 9v-9h-4q-6 0-6-6V15q0-6 6-6z" fill="#fff8ea" />
      <path d="M14 19h24M14 25h24M14 31h14" />
    </g>
  ),
  'wallet-schedule': (
    <g transform="rotate(-8 32 32)">
      <path d="M7 20q0-5 6-6l35-4v16H7z" fill="#ff8027" />
      <path d="M12 22L39 5l9 17z" fill="#fff8ea" />
      <rect x="7" y="21" width="48" height="34" rx="5" fill="#ff8027" />
      <path d="M57 31H42a7 7 0 0 0 0 14h15z" fill="#fff8ea" />
      <circle cx="43" cy="38" r="1.6" fill="#201a16" />
      <path d="M12 26h37M12 50h37" strokeDasharray="2 4" strokeWidth="1" />
    </g>
  ),
}
export function hasServiceArt(name: string): name is keyof typeof art {
  return Object.hasOwn(art, name)
}
export function ServiceArt({ name, className }: { name: keyof typeof art; className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      viewBox="0 0 64 64"
      stroke="#201a16"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {art[name]}
    </svg>
  )
}
