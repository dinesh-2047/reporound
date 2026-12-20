import { loadEnvConfig } from '@next/env'
import mongoose from 'mongoose'
loadEnvConfig(process.cwd())
async function seed() {
  const { put, get } = await import('../src/lib/database')
  const { templates } = await import('../src/services/catalog')
  const { model, collections } = await import('../src/models')
  for (const c of templates) {
    const key = c.slug + '@1'
    if (await get('ChallengeVersion', key)) continue
    await put('Repository', key, c.files, c.slug)
    await put('TestCase', key, c.tests, c.slug)
    await put('ChallengeVersion', key, c, c.slug)
    if (!(await get('Challenge', c.slug))) await put('Challenge', c.slug, c)
    console.log('Seeded', key)
  }
  if (process.env.MONGODB_URI) await Promise.all(collections.map((k) => model(k).init()))
  const admin = process.argv[2]
  if (admin) {
    const user = await get<import('../src/types').Identity>('User', admin)
    if (!user || (user.guest && process.env.MONGODB_URI))
      throw Error('Use an existing account. Guest admins are local-only.')
    await put('User', admin, { ...user, role: 'ADMIN' }, admin)
  }
}
seed()
  .catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
  .finally(() => mongoose.disconnect())
