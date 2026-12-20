'use client'
import '../portal.css'
import { useEffect, useRef, useState, Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'

import { Sun, Moon, Menu, X, ArrowRight } from 'lucide-react'
import dynamic from 'next/dynamic'
import type { Home } from '@/types'
import { request } from '@/services/client'
import { SiteLogo as Logo } from '@/components/SiteLogo'
import { Landing } from '@/components/Landing'
import { Catalog, Detail, start } from '@/features/challenges/Catalog'
const Dashboard = dynamic(() => import('@/features/dashboard/Dashboard').then((m) => m.Dashboard))
const Profile = dynamic(() => import('@/features/dashboard/Dashboard').then((m) => m.Profile))
const Attempts = dynamic(() => import('@/features/dashboard/Dashboard').then((m) => m.Attempts))
const Leaderboard = dynamic(() => import('@/features/dashboard/Dashboard').then((m) => m.Leaderboard))
const Admin = dynamic(() => import('@/features/admin/Admin').then((m) => m.Admin))
const Report = dynamic(() => import('@/features/replay/ReportView').then((m) => m.ReportView))
function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}
function Site() {
  const path = usePathname(),
    search = useSearchParams(),
    [, p, id] = path.split('/'),
    [menu, expand] = useState(false)
  const rawNext = search.get('next') || '',
    next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard'
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!menu) return
    function outside(event: Event) {
      if (!header.current?.contains(event.target as Node)) expand(false)
    }
    const wide = window.matchMedia('(min-width: 1031px)')
    const close = () => expand(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    wide.addEventListener('change', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      wide.removeEventListener('change', close)
    }
  }, [menu])
  const {
    data: h,
    error,
    refetch,
  } = useQuery({
    queryKey: ['home'],
    queryFn: () => request<Home>('home', { ranking: p === 'leaderboard' }),
    retry: 1,
    refetchOnWindowFocus: false,
  })
  if (error)
    return (
      <div className="portal">
        <main className="wrap section">
          <h2>Connection unavailable</h2>
          <p>{error.message}</p>
          <button className="btn" onClick={() => refetch()}>
            Retry
          </button>
        </main>
      </div>
    )
  if (!h && p)
    return (
      <div className="portal">
        <div className="wrap section stack">
          <Logo />
          <div className="card h-80 pulse" />
        </div>
      </div>
    )
  const props = {
      home: h!,
      refresh: async () => {
        await refetch()
      },
    },
    c = h?.cards.find((c) => c.slug === id),
    githubUrl = h?.github || 'https://github.com/dinesh-2047'
  const nav = (
    <>
      <a aria-current={p === 'challenges' ? 'page' : undefined} href="/challenges">
        Challenges
      </a>
      <button disabled={!h} onClick={() => start('shopping-cart', false, false, h?.user.guest)}>
        Playground
      </button>
      <a aria-current={p === 'leaderboard' ? 'page' : undefined} href="/leaderboard">
        Leaderboard
      </a>
      <a aria-current={p === 'docs' ? 'page' : undefined} href="/docs">
        Docs
      </a>
      <a className="btn githubStar" href={githubUrl} target="_blank" rel="noreferrer">
        <GitHubIcon /> Star on GitHub
      </a>
    </>
  )
  return (
    <div className={p ? 'portal' : 'portal front'}>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <header
        className="siteHeader"
        ref={header}
        onKeyDown={(e) => {
          if (menu && e.key === 'Escape') {
            expand(false)
            e.currentTarget.querySelector<HTMLButtonElement>('.hamb')?.focus()
          }
        }}
      >
        <div className="row navbar">
          <Logo />
          <nav aria-label="Main">{nav}</nav>
          <button
            className="themeSwitch"
            title="Switch color theme"
            onClick={() =>
              (document.documentElement.dataset.theme = localStorage.theme =
                document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')
            }
          >
            <Moon />
            <Sun />
          </button>
          <a className="desktop truncate max-w-28" href={!h || h.user.guest ? '/login' : '/profile'}>
            {!h || h.user.guest ? 'Sign in' : h.user.name}
          </a>
          <a
            className="btn primary"
            href={h && (h.sessions.length || !h.user.guest) ? '/dashboard' : '/challenges'}
          >
            {h && (h.sessions.length || !h.user.guest) ? (
              'Dashboard'
            ) : (
              <>
                Get started <ArrowRight />
              </>
            )}
          </a>
          <button
            className="hamb"
            title="Menu"
            aria-controls={menu ? 'mobile-navigation' : undefined}
            aria-expanded={menu}
            onClick={() => expand(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && (
          <nav
            id="mobile-navigation"
            aria-label="Main"
            className="stack compactNav"
            onClick={() => expand(false)}
          >
            {nav}
            <a href={!h || h.user.guest ? '/login' : '/profile'}>
              {!h || h.user.guest ? 'Sign in' : 'Profile'}
            </a>
          </nav>
        )}
      </header>
      <main className="wrap main" id="content">
        {p && h && (
          <div className="row sub flex-wrap">
            {[
              'dashboard',
              'challenges',
              'submissions',
              ...(!h.user.guest ? ['profile'] : []),
              ...(h.user.role === 'ADMIN' ? ['admin'] : []),
            ].map((k) => (
              <a className={k === p ? 'accent' : ''} href={'/' + k} key={k}>
                {k}
              </a>
            ))}
          </div>
        )}
        {!p ? (
          <Landing data={h ? props : undefined} />
        ) : !h ? null : p === 'challenges' && !id ? (
          <Catalog {...props} />
        ) : p === 'challenges' && c ? (
          <Detail c={c} home={h} />
        ) : p === 'dashboard' ? (
          <Dashboard {...props} />
        ) : p === 'profile' ? (
          <Profile {...props} />
        ) : p === 'leaderboard' ? (
          <Leaderboard home={h} />
        ) : p === 'submissions' ? (
          <section className="section stack">
            <h1>Submissions</h1>
            <Attempts reports={h.reports} />
          </section>
        ) : p === 'results' ? (
          <Report id={id} />
        ) : p === 'admin' && h.user.role === 'ADMIN' ? (
          <Admin />
        ) : p === 'login' ? (
          <section className="section stack max-w-xl">
            <h1>Sign in</h1>
            <p>Sign in to solve challenges, save progress, and manage your profile.</p>
            {h.providers.map((v) => (
              <button
                className="btn primary"
                onClick={async () => (await import('next-auth/react')).signIn(v, { callbackUrl: next })}
                key={v}
              >
                {v === 'github' && <GitHubIcon />}
                Continue with {v === 'github' ? 'GitHub' : v === 'google' ? 'Google' : v}
              </button>
            ))}
            {!h.providers.length && (
              <p>Sign-in is unavailable until GitHub or Google OAuth credentials are configured.</p>
            )}
            <div className="row flex-wrap">
              {!h.user.guest && (
                <a className="btn primary" href={next}>
                  Continue as {h.user.name}
                </a>
              )}
              <a className="btn" href="/challenges">
                Browse challenges
              </a>
            </div>
          </section>
        ) : p === 'docs' ? (
          <section className="section stack max-w-3xl">
            <h1>Workspace guide</h1>
            {[
              [
                '01 · Start',
                'Choose a repository and read the brief. Practice has no timer. Interview mode uses a fixed deadline and three reviewed hints.',
              ],
              [
                '02 · Edit',
                'Open a file from Explorer. Use F1 inside Monaco for editor commands, Ctrl+F to find, and Ctrl+S to format. Progress saves automatically. Export a ZIP or patch from Changes.',
              ],
              [
                '03 · Run',
                'Use desktop Chrome or Edge on localhost or HTTPS. Enable third-party storage for WebContainers. Use Run for a preview and Output to inspect startup. Run tests before submission. Dependency-free checks can run separately if the shell is unavailable.',
              ],
              [
                '04 · Ask',
                'Ask anything in the practice AI chat. Attach a selection if needed. Context can include file contents, errors and public test names. Keep credentials out. AI guidance can make mistakes.',
              ],
              [
                '05 · Review',
                'Submit reruns your checks. At the interview deadline the last saved results count. Editing invalidates previous results. Your personal dashboard shows submissions and incomplete sessions.',
              ],
            ].map(([title, text]) => (
              <div key={title} className="card stack">
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </section>
        ) : (
          <p className="section">
            Page unavailable. <a href="/dashboard">Back to dashboard</a>
          </p>
        )}
      </main>
      <footer className="wrap row flex-wrap">
        <Logo />
        <a href="/dashboard">Dashboard</a>
        <a aria-current={p === 'docs' ? 'page' : undefined} href="/docs">
          Docs
        </a>
        <a href={!h || h.user.guest ? '/login' : '/profile'}>
          {!h || h.user.guest ? 'Sign in' : 'Profile'}
        </a>
        <a className="btn githubStar" href={githubUrl} target="_blank" rel="noreferrer">
          <GitHubIcon /> Star on GitHub
        </a>
        <small className="ml-auto">Practice environment · Browser-based evaluation</small>
      </footer>
    </div>
  )
}
export default function App() {
  const [client] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={client}>
      <Suspense>
        <Site />
      </Suspense>
    </QueryClientProvider>
  )
}
