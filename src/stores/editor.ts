import { create } from 'zustand'
import { persist } from 'zustand/middleware'
export const useEditor = create(
  persist(
    () => ({ fontSize: 14, minimap: false, wrap: true, sidebar: true, inspector: true, bottom: true }),
    { name: 'rr-editor', skipHydration: true },
  ),
)
