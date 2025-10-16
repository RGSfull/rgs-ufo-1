'use client'
import { useEffect } from 'react'

export function setGhost(on: boolean) {
  document.documentElement.setAttribute('data-ic-ghost', on ? '1' : '0')
  try { localStorage.setItem('ic_ghost', on ? '1' : '0') } catch {}
}
export function getGhost(): boolean {
  try { return localStorage.getItem('ic_ghost') === '1' } catch { return false }
}

export default function ThemeController() {
  useEffect(() => {
    const on = getGhost()
    document.documentElement.setAttribute('data-ic-ghost', on ? '1' : '0')
  }, [])
  return null
}