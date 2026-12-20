import './globals.css'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Toaster } from 'sonner'
export const metadata = {
  title: 'RepoRound • Engineering practice',
  description: 'Debug real repositories in your browser.',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable + ' ' + GeistMono.variable} suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.theme||(location.pathname.startsWith('/workspace/')?'dark':'light')}catch{}",
          }}
        />
        {children}
        <Toaster theme="dark" position="bottom-center" duration={2400} />
      </body>
    </html>
  )
}
