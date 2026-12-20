import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'
export default [
  ...next,
  ...ts,
  { ignores: ['public/vs/**', 'challenges/**', '.data/**', '.next/**', 'next-env.d.ts'] },
  {
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      '@next/next/no-html-link-for-pages': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },
]
