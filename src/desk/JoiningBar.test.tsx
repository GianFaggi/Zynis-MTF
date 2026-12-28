import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from '../store/appStore'
import { makeCard } from '../test/fixtures'
import { resetStores } from '../test/stores'
import { useDeskStore } from './deskStore'
import { JoiningBar } from './JoiningBar'

const cards = [
  makeCard({ id: 'viaje', title: 'Viaje a Chile', clipColor: 'plum' }),
  makeCard({ id: 'pasajes', title: 'Pasajes', purposeId: 'viaje' }),
  makeCard({ id: 'navidad', title: 'Navidad', clipColor: 'teal' }),
  makeCard({ id: 'regalos', title: 'Regalos', purposeId: 'navidad' }),
  makeCard({ id: 'hotel', title: 'Hotel' }),
  makeCard({ id: 'auto', title: 'Auto' }),
]

function renderJoining(...chosen: string[]) {
  useDeskStore.setState({ chosen })
  render(<JoiningBar />)
}

const bar = () => screen.getByRole('group', { name: 'Unir notas' })
const unite = () => within(bar()).getByRole('button', { name: 'Unir' })
const question = (name = '¿Para qué van juntas?') => screen.getByRole('dialog', { name })
const confirm = (name?: string) => within(question(name)).getByRole('button', { name: 'Unir' })
const purposeOf = (id: string) => useAppStore.getState().data.cards.find((card) => card.id === id)!.purposeId
const chosen = () => useDeskStore.getState().chosen

describe('JoiningBar', () => {
  beforeEach(() => {
    resetStores({ cards })
  })

  it('shows only while joining, asking for the notes until one is chosen', () => {
    render(<JoiningBar />)
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    act(() => useDeskStore.getState().startJoining())
    expect(bar()).toHaveTextContent('Tocá las notas')
    expect(unite()).toBeDisabled()
    expect(bar().outerHTML).not.toMatch(/accent/)
  })

  it('needs two Cards still on the Desk', () => {
    renderJoining('hotel', 'auto')
    expect(bar()).toHaveTextContent('2 elegidas')
    expect(unite()).toBeEnabled()
    act(() => useAppStore.getState().deleteCard('auto'))
    expect(bar()).toHaveTextContent('1 elegida')
    expect(unite()).toBeDisabled()
  })

  it('Cancelar leaves joining and writes nothing', async () => {
    renderJoining('hotel', 'auto')
    const before = useAppStore.getState().data
    await userEvent.click(within(bar()).getByRole('button', { name: 'Cancelar' }))
    expect(chosen()).toBeNull()
    expect(useAppStore.getState().data).toBe(before)
  })

  it('loose Cards: a name writes the Purpose, joins them, highlights the group and says so', async () => {
    renderJoining('hotel', 'auto')
    await userEvent.click(unite())
    await userEvent.type(screen.getByRole('textbox', { name: '¿Para qué van juntas?' }), '  Vacaciones {Enter}')

    const purpose = useAppStore.getState().data.cards.at(-1)!
    expect(purpose.title).toBe('Vacaciones')
    expect([purposeOf('hotel'), purposeOf('auto')]).toEqual([purpose.id, purpose.id])
    expect(useDeskStore.getState()).toMatchObject({ chosen: null, groupId: purpose.id, toast: { title: 'Van juntas', detail: 'Vacaciones' } })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('a blank name cannot be confirmed', async () => {
    renderJoining('hotel', 'auto')
    await userEvent.click(unite())
    expect(confirm()).toBeDisabled()
    await userEvent.type(screen.getByRole('textbox'), '   {Enter}')
    expect(confirm()).toBeDisabled()
    expect(useAppStore.getState().data.cards).toHaveLength(cards.length)
  })

  it('picking one of the Cards creates none; a name and a pick replace each other', async () => {
    renderJoining('hotel', 'auto')
    await userEvent.click(unite())
    const name = screen.getByRole('textbox')
    const hotel = within(question()).getByRole('button', { name: 'Hotel' })
    await userEvent.type(name, 'Vacaciones')
    await userEvent.click(hotel)
    expect(name).toHaveValue('')
    await userEvent.type(name, 'V')
    expect(hotel).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(hotel)
    await userEvent.click(confirm())

    expect(useAppStore.getState().data.cards).toHaveLength(cards.length)
    expect([purposeOf('auto'), purposeOf('hotel')]).toEqual(['hotel', undefined])
  })

  it('closing the question writes nothing and keeps the chosen Cards', async () => {
    renderJoining('hotel', 'auto')
    const before = useAppStore.getState().data
    await userEvent.click(unite())
    await userEvent.click(within(question()).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(chosen()).toEqual(['hotel', 'auto'])
    expect(useAppStore.getState().data).toBe(before)
  })

  it('one Purpose involved: joins without asking', async () => {
    renderJoining('pasajes', 'hotel')
    await userEvent.click(unite())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(purposeOf('hotel')).toBe('viaje')
    expect(useDeskStore.getState().groupId).toBe('viaje')
  })

  it('two Purposes involved: asks which one to keep, with how many each has', async () => {
    renderJoining('pasajes', 'navidad')
    await userEvent.click(unite())
    const which = '¿Con cuál se quedan?'
    expect(within(question(which)).queryByRole('textbox')).not.toBeInTheDocument()
    expect(confirm(which)).toBeDisabled()
    await userEvent.click(within(question(which)).getByRole('button', { name: /Viaje a Chile.*1 nota/ }))
    await userEvent.click(confirm(which))
    expect([purposeOf('navidad'), purposeOf('regalos'), purposeOf('pasajes')]).toEqual(['viaje', 'viaje', 'viaje'])
  })

  it('already together: only says so', async () => {
    renderJoining('pasajes', 'viaje')
    const before = useAppStore.getState().data
    await userEvent.click(unite())
    expect(useDeskStore.getState().toast?.title).toBe('Ya van juntas')
    expect(chosen()).toEqual(['pasajes', 'viaje'])
    expect(useAppStore.getState().data).toBe(before)
  })
})
