import type { NextAuthOptions } from 'next-auth'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
export const options: NextAuthOptions = {
  providers: [],
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        token.sub = account.provider + '-' + account.providerAccountId
        token.verified =
          account.provider === 'google' &&
          profile &&
          'email_verified' in profile &&
          profile.email_verified === true
      }
      return token
    },
  },
}
if (process.env.GITHUB_ID && process.env.GITHUB_SECRET)
  options.providers.push(
    GitHub({ clientId: process.env.GITHUB_ID, clientSecret: process.env.GITHUB_SECRET }),
  )
if (process.env.GOOGLE_ID && process.env.GOOGLE_SECRET)
  options.providers.push(
    Google({ clientId: process.env.GOOGLE_ID, clientSecret: process.env.GOOGLE_SECRET }),
  )
