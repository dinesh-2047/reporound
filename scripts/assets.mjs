import { cpSync, mkdirSync } from 'node:fs'
mkdirSync('public', { recursive: true })
cpSync('node_modules/monaco-editor/min/vs', 'public/vs', { recursive: true })
