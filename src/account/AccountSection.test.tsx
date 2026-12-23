import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { FETCH_ON_ARRIVAL_KEY, saveSession } from '../lib/storage'
import { useAppStore } from '../store/appStore'
import { resetStores } from '../test/stores'
import { initialAccountState, openAccount, useAccountStore } from './accountStore'

const NOTE = 'Lo de tus otros dispositivos llega cuando tocás «Sincronizar ahora». Lo que escribís acá se sigue subiendo.'

async function openSettings() {
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: /Ajustes|Settings/ }))
}

const option = (name = 'Traer lo nuevo al entrar') => screen.queryByRole('group', { name })

describe('"Traer lo nuevo al entrar" in Settings (#57)', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    resetStores()
    saveSession({ refreshToken: 'rt-1', email: 'ana@example.com' })
    useAccountStore.setState(initialAccountState(), true)
    // Never answers: only whether a request was made matters.
    fetchMock.mockReset().mockReturnValue(new Promise(() => {}))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is Sí by default, with no line under it', async () => {
    await openSettings()
    expect(within(option()!).getByRole('button', { name: 'Sí' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument()
  })

  it('No is saved, says how changes arrive and makes no request; Sí takes the line away', async () => {
    await openSettings()

    await userEvent.click(within(option()!).getByRole('button', { name: 'No' }))
    expect(within(option()!).getByRole('button', { name: 'No' })).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem(FETCH_ON_ARRIVAL_KEY)).toBe('0')
    expect(screen.getByText(NOTE)).toBeInTheDocument()

    await userEvent.click(within(option()!).getByRole('button', { name: 'Sí' }))
    expect(localStorage.getItem(FETCH_ON_ARRIVAL_KEY)).toBe('1')
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('is not shown with no session', async () => {
    useAccountStore.setState({ email: null })
    await openSettings()
    expect(option()).not.toBeInTheDocument()
  })

  it('is not in the Account sheet', () => {
    render(<App />)
    act(() => openAccount())
    expect(screen.getByRole('button', { name: 'Sincronizar ahora' })).toBeInTheDocument()
    expect(option()).not.toBeInTheDocument()
  })

  it('reads in English', async () => {
    useAppStore.setState({ language: 'en', fetchOnArrival: false })
    await openSettings()
    expect(option("Get what's new on opening")).toBeInTheDocument()
    expect(
      screen.getByText('Changes from your other devices arrive when you tap "Sync now". What you write here still goes up.'),
    ).toBeInTheDocument()
  })
})
