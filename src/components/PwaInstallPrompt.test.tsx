import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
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

function dispatchInstallEvent() {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: () => Promise<void>
    userChoice: Promise<{ outcome: 'accepted'; platform: string }>
  }
  event.prompt = vi.fn(async () => undefined)
  event.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' })
  act(() => { window.dispatchEvent(event) })
  return event
}

describe('PwaInstallPrompt', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: false })),
    })
  })

  afterEach(() => {
    cleanup()
    Reflect.deleteProperty(navigator, 'install')
    vi.useRealTimers()
  })

  it('waits for auth restoration and keeps the native install notice open until dismissed', () => {
    const view = renderPrompt(authValue(true, null))

    act(() => { vi.advanceTimersByTime(1000) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()

    view.rerender(<AuthContext.Provider value={authValue(false, signedInUser)}><PwaInstallPrompt /></AuthContext.Provider>)
    act(() => { vi.advanceTimersByTime(6000) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()

    view.rerender(<AuthContext.Provider value={authValue(false, null)}><PwaInstallPrompt /></AuthContext.Provider>)
    dispatchInstallEvent()
    expect(screen.getByRole('status', { name: 'Install ShareHub' })).toBeTruthy()

    act(() => { vi.advanceTimersByTime(30_000) })
    expect(screen.getByRole('status', { name: 'Install ShareHub' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss install prompt' }))
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })

  it('does not show a fake manual-install action when the browser offers no install API', () => {
    const view = renderPrompt(authValue(false, null))
    act(() => { vi.advanceTimersByTime(10_000) })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()

    dispatchInstallEvent()
    expect(screen.getByRole('button', { name: 'Install app' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'How to install' })).toBeNull()

    view.rerender(<AuthContext.Provider value={authValue(false, signedInUser)}><PwaInstallPrompt /></AuthContext.Provider>)
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })

  it('uses the browser install event directly when the user selects Install app', async () => {
    renderPrompt(authValue(false, null))
    const event = dispatchInstallEvent()
    fireEvent.click(screen.getByRole('button', { name: 'Install app' }))
    expect(event.prompt).toHaveBeenCalledOnce()
    await act(async () => { await event.userChoice })
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })

  it('uses navigator.install directly when the browser provides the install API', async () => {
    const install = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'install', { configurable: true, value: install })
    renderPrompt(authValue(false, null))
    act(() => { vi.advanceTimersByTime(900) })

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Install app' })) })
    expect(install).toHaveBeenCalledOnce()
    expect(screen.queryByRole('status', { name: 'Install ShareHub' })).toBeNull()
  })
})
