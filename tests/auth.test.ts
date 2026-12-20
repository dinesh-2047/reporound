import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const store = new Map<string, unknown>()
const mockGet = vi.fn(async (k: string, key: string) => store.get(`${k}:${key}`))
const mockPut = vi.fn(async (k: string, key: string, value: unknown) => {
  store.set(`${k}:${key}`, value)
  return true
})
const mockList = vi.fn(async () => [])
const mockLimit = vi.fn(async () => true)
const mockPatchSession = vi.fn(async () => true)

vi.mock('@/lib/database', () => ({
  get: mockGet,
  put: mockPut,
  list: mockList,
  limit: mockLimit,
  patchSession: mockPatchSession,
}))

const cookieStore = new Map<string, string>()
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (cookieStore.has(name) ? { value: cookieStore.get(name)! } : undefined),
    set: (name: string, value: string) => {
      cookieStore.set(name, value)
    },
  }),
}))

const mockToken = vi.fn<() => Promise<{ sub: string; name?: string } | null>>(async () => null)
vi.mock('next-auth/jwt', () => ({
  getToken: () => mockToken(),
}))

function roundRequest(body: Record<string, unknown>) {
  return new NextRequest('http://127.0.0.1:3000/api/round', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: '127.0.0.1:3000' },
    body: JSON.stringify(body),
  })
}

describe('guest restrictions', () => {
  beforeEach(() => {
    store.clear()
    cookieStore.clear()
    vi.clearAllMocks()
    mockToken.mockResolvedValue(null)
  })

  it('does not persist a User record for guests', async () => {
    const { account } = await import('@/services/account')
    const user = await account(roundRequest({ op: 'home' }))
    expect(user.guest).toBe(true)
    expect(user.name).toBe('Guest')
    expect(mockPut).not.toHaveBeenCalled()
  })

  it('blocks guest profile updates and challenge solving while allowing viewing and bookmarks', async () => {
    const { POST } = await import('@/app/api/round/route')

    for (const payload of [
      { op: 'profile', name: 'Visitor', public: false },
      { op: 'start', slug: 'shopping-cart' },
      { op: 'open', id: '00000000-0000-4000-8000-000000000000' },
      { op: 'submit', id: '00000000-0000-4000-8000-000000000000' },
      { op: 'report', id: '00000000-0000-4000-8000-000000000000' },
    ]) {
      const res = await POST(roundRequest(payload))
      expect(res.status, payload.op).toBe(401)
    }

    const homeRes = await POST(roundRequest({ op: 'home', ranking: false }))
    expect(homeRes.status).toBe(200)
    const home = await homeRes.json()
    expect(home.user.guest).toBe(true)
    expect(home.cards.length).toBeGreaterThan(0)

    const bookmarkRes = await POST(roundRequest({ op: 'bookmark', slug: 'shopping-cart' }))
    expect(bookmarkRes.status).toBe(200)
    expect(mockPut).toHaveBeenCalledWith(
      'Bookmark',
      expect.stringMatching(/^guest-/),
      ['shopping-cart'],
      expect.stringMatching(/^guest-/),
    )
    expect(mockPut).not.toHaveBeenCalledWith(
      'User',
      expect.anything(),
      expect.anything(),
      expect.anything(),
    )
  })
})

