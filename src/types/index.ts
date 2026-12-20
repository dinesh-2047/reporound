export type Files = Record<string, string>
export type Sample = { input: string; note: string; order: number; starter?: unknown }
export type Example = Sample & { name: string; expected: unknown }
export type Check = {
  example?: Sample
  name: string
  group: 'Core' | 'Edge' | 'Regression' | 'Quality' | 'Maintenance'
  requirement: number
  expected: unknown
  expression: string
  weight?: number
}
export type Result = {
  name: string
  status: 'passed' | 'failed' | 'skipped'
  actual?: unknown
  error?: string
  duration: number
}
export type Challenge = {
  examples?: Example[]
  slug: string
  title: string
  description: string
  difficulty: string
  stack: string[]
  category: string[]
  minutes: number
  requirements: string[]
  hints: string[]
  entry: string
  files: Files
  locked: string[]
  tests: Check[]
  version: number
  published: boolean
  start: string
  install: string
  test: string
  allowAI: boolean
  explanation: string
}
export type Card = Omit<Challenge, 'tests' | 'files' | 'hints' | 'explanation'> & {
  count: number
  paths: string[]
  rate: number | null
}
export type Identity = {
  id: string
  name: string
  role: 'ADMIN' | 'CONTRIBUTOR' | 'USER'
  guest: boolean
  bookmarks: string[]
  public: boolean
}
export type EventRow = {
  at: number
  kind: string
  file?: string
  detail?: string
  change?: [number, number, string]
  snapshot?: Files
}
export type Message = { role: 'user' | 'assistant'; content: string }
export type Session = {
  id: string
  owner: string
  slug: string
  version: number
  start: number
  expires: number
  record: boolean
  hints: number
  messages: number
  rev: number
  submitted: boolean
  delta: Record<string, string | null>
  results: Result[]
  chat: Message[]
  tabs: string[]
  current: string
  cursors: Record<string, { lineNumber: number; column: number }>
  active: number
}
export type Report = {
  id: string
  owner: string
  slug: string
  title: string
  stack: string[]
  difficulty: string
  at: number
  start: number
  seconds: number
  active: number
  results: Result[]
  score: number
  solved: boolean
  hints: number
  messages: number
  stats: { path: string; added: number; removed: number }[]
  expired: boolean
  version: number
}
export type Home = {
  user: Identity
  cards: Card[]
  reports: Report[]
  sessions: Pick<Session, 'id' | 'slug' | 'start' | 'expires'>[]
  providers: string[]
  github: string
  ranking: { name: string; points: number; solved: number }[]
}
export type Open = {
  session: Session
  challenge: Challenge
  now: number
  runner: string
  provider: string
}
