import { act, fireEvent, render, screen } from '@testing-library/react'
import type { User } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { PwaInstallPrompt } from './PwaInstallPrompt'

const signedInUser = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  created_at: '2026-01-01T00:00:00.000Z',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { display_name: 'ShareHub member' },
} as User

function authValue(loading: boolean, user: User | null): AuthContextValue {
  return {
    clearRecoveryMode: () => undefined,
    loading,
    recoveryMode: false,
    session: null,
    signOut: async () => undefined,
    user,
  }
}

function renderPrompt(value: AuthContextValue) {
  return render(<AuthContext.Provider value={value}><PwaInstallPrompt /></AuthContext.Provider>)
}

describe('PwaInstallPrompt', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    })
  })

  afterEach(() => vi.useRealTimers())

  it('waits for auth restoration and keeps the signed-out notice open until dismissed', () => {
    const view = renderPrompt(authValue(true, null))

    act(() => { vi.advanceTimersByTime(1000) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()

    view.rerender(<AuthContext.Provider value={authValue(false, signedInUser)}><PwaInstallPrompt /></AuthContext.Provider>)
    act(() => { vi.advanceTimersByTime(6000) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()

    view.rerender(<AuthContext.Provider value={authValue(false, null)}><PwaInstallPrompt /></AuthContext.Provider>)
    act(() => { vi.advanceTimersByTime(899) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
    act(() => { vi.advanceTimersByTime(1) })
    expect(screen.getByRole('status', { name: 'Install ShareHub' })).toBeTruthy()

    act(() => { vi.advanceTimersByTime(30_000) })
    expect(screen.getByRole('status', { name: 'Install ShareHub' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss install prompt' }))
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })

  it('hides the install notice as soon as a user signs in', () => {
    const view = renderPrompt(authValue(false, null))
    act(() => { vi.advanceTimersByTime(900) })
    expect(screen.getByRole('status', { name: 'Install ShareHub' })).toBeTruthy()

    view.rerender(<AuthContext.Provider value={authValue(false, signedInUser)}><PwaInstallPrompt /></AuthContext.Provider>)
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })
})
