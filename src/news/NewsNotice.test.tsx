import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useDeskStore } from '../desk/deskStore'
import { loadNewsSeen } from '../lib/storage'
import { useAppStore } from '../store/appStore'
import { resetStores } from '../test/stores'
import { NEWS } from './entries'
import { NewsNotice } from './NewsNotice'
import { useNewsStore } from './newsStore'

const newest = [...NEWS].reverse()
const notice = () => screen.queryByRole('region', { name: 'Lo nuevo en MTF' })
const messages = () => screen.getAllByRole('listitem').map((item) => item.textContent)

describe('NewsNotice', () => {
  beforeEach(() => {
    resetStores()
  })

  it('shows nothing with no News', () => {
    const { container } = render(<NewsNotice />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the News in order, without taking the focus', () => {
    useNewsStore.setState({ notice: newest })
    render(<NewsNotice />)
    expect(notice()).toBeInTheDocument()
    expect(messages()).toEqual(newest.map((entry) => entry.text.es))
    expect(document.body).toHaveFocus()
  })

  it('"Entendido" closes it and marks every News as seen', async () => {
    useNewsStore.setState({ notice: newest })
    render(<NewsNotice />)
    await userEvent.click(within(notice()!).getByRole('button', { name: 'Entendido' }))
    expect(notice()).not.toBeInTheDocument()
    expect(loadNewsSeen()).toBe(newest[0].id)
  })

  it('follows a change of language while it shows', () => {
    useNewsStore.setState({ notice: newest })
    render(<NewsNotice />)
    act(() => useAppStore.setState({ language: 'en' }))
    expect(screen.getByRole('region', { name: "What's new in MTF" })).toBeInTheDocument()
    expect(messages()).toEqual(newest.map((entry) => entry.text.en))
    expect(screen.getByRole('button', { name: 'Got it' })).toBeInTheDocument()
  })

  it('steps aside while search is open, and comes back', () => {
    useNewsStore.setState({ notice: newest })
    render(<NewsNotice />)
    act(() => useDeskStore.getState().toggleSearch())
    expect(notice()).not.toBeInTheDocument()
    act(() => useDeskStore.getState().toggleSearch())
    expect(notice()).toBeInTheDocument()
    expect(loadNewsSeen()).toBeNull()
  })
})
