import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAccountStore } from '../account/accountStore'
import { loadNewsSeen } from '../lib/storage'
import { useAppStore } from '../store/appStore'
import { resetStores } from '../test/stores'
import type { NewsEntry } from './entries'
import { NewsSection } from './NewsSection'

const entry = (id: number, needsAccount?: true): NewsEntry => ({ id, text: { es: `Novedad ${id}`, en: `News ${id}` }, needsAccount })
const messages = () => screen.queryAllByRole('listitem').map((item) => item.textContent)

describe('NewsSection', () => {
  beforeEach(() => {
    resetStores()
  })

  it('shows the three newest of five, and marks nothing as seen', () => {
    render(<NewsSection entries={[1, 2, 3, 4, 5].map((id) => entry(id))} />)
    expect(screen.getByText('Lo nuevo en MTF')).toBeInTheDocument()
    expect(messages()).toEqual(['Novedad 5', 'Novedad 4', 'Novedad 3'])
    expect(loadNewsSeen()).toBeNull()
  })

  it('shows the Account News only while signed in', () => {
    render(<NewsSection entries={[entry(1), entry(2, true)]} />)
    expect(messages()).toEqual(['Novedad 1'])
    act(() => useAccountStore.setState({ email: 'ana@example.com' }))
    expect(messages()).toEqual(['Novedad 2', 'Novedad 1'])
  })

  it('is absent with nothing to tell', () => {
    const { container } = render(<NewsSection entries={[entry(1, true)]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is in English when the UI is', () => {
    useAppStore.setState({ language: 'en' })
    render(<NewsSection entries={[entry(1)]} />)
    expect(screen.getByText("What's new in MTF")).toBeInTheDocument()
    expect(messages()).toEqual(['News 1'])
  })
})
