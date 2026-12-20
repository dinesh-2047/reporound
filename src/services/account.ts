import { cookies } from 'next/headers'
import { getToken } from 'next-auth/jwt'
import { createHash, randomUUID } from 'node:crypto'
import type { NextRequest } from 'next/server'
import type { Identity } from '@/types'
import { get, put } from '@/lib/database'
import { options } from '@/config/auth'
export async function account(req: NextRequest) {
  const jar = await cookies()
  if (options.providers.length && !options.secret)
    throw Error('Set NEXTAUTH_SECRET before enabling OAuth')
  const token = options.providers.length ? await getToken({ req, secret: options.secret }) : null
  let guest = jar.get('rr-guest')?.value
  if (!guest || !/^[a-f0-9-]{36}$/.test(guest)) {
    guest = randomUUID()
    jar.set('rr-guest', guest, {
      httpOnly: true,
      secure: req.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      maxAge: 86400 * 90,
      path: '/',
    })
  }
  const id = token?.sub || 'guest-' + createHash('sha256').update(guest).digest('hex')
  if (!token) {
    const bookmarks = (await get<string[]>('Bookmark', id)) || []
    return {
      id,
      name: 'Guest',
      role: 'USER',
      guest: true,
      bookmarks,
      public: false,
    } satisfies Identity
  }
  const existing = await get<Identity>('User', id)
  const user: Identity = existing || {
    id,
    name: token.name?.slice(0, 40) || 'User',
    role: 'USER',
    guest: false,
    bookmarks: [],
    public: false,
  }
  if ((process.env.ADMIN_IDS || '').split(',').includes(id)) user.role = 'ADMIN'
  if (!existing) await put('User', id, user, id)
  return user
}
