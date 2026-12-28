import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { useAppStore } from '../store/appStore'
import { makeCard } from '../test/fixtures'
import { restorePointerCapture, stubPointerCapture } from '../test/pointerCapture'
import { resetStores } from '../test/stores'
import { useDeskStore } from './deskStore'
import { toScreen } from './geometry'

const cards = [
  makeCard({ id: 'viaje', areaId: 'a3', title: 'Viaje a Chile', clipColor: 'plum' }),
  makeCard({ id: 'pasajes', title: 'Pasajes', purposeId: 'viaje' }),
  makeCard({ id: 'hotel', areaId: 'a2', title: 'Hotel', purposeId: 'viaje', position: { x: 1500, y: 600 } }),
  makeCard({ id: 'valija', title: 'Valija', purposeId: 'viaje', jarredAt: 5 }),
  makeCard({ id: 'auto', title: 'Auto' }),
]

const mark = (id: string) => document.querySelector(`[data-card-id="${id}"]`)!.getAttribute('data-group')
const bar = () => screen.getByRole('group', { name: 'Viaje a Chile' })
const queryBar = () => screen.queryByRole('group', { name: 'Viaje a Chile' })
const clipOf = (id: string) => document.querySelector<HTMLElement>(`[data-card-id="${id}"] [data-clip]`)!

/** The whole app with the group highlighted from the clip on Hotel. */
async function renderHighlighted() {
  render(<App />)
  await userEvent.click(clipOf('hotel'))
}

describe('a highlighted group', () => {
  beforeEach(() => {
    resetStores({ cards })
    stubPointerCapture()
  })

  afterEach(restorePointerCapture)

  it('every clip of the group has its color; the Purpose counts the Card in the Jar', () => {
    render(<App />)
    expect(['viaje', 'pasajes', 'hotel'].map((id) => clipOf(id).dataset.clip)).toEqual(['plum', 'plum', 'plum'])
    expect(clipOf('viaje')).toHaveTextContent('3 notas')
    expect(clipOf('hotel')).toHaveTextContent('Viaje a Chile')
    expect(clipOf('auto')).toBeNull()
  })

  it('a Purpose with no text reads as elsewhere', () => {
    act(() => useAppStore.getState().updateCard('viaje', { title: '' }))
    render(<App />)
    expect(clipOf('hotel')).toHaveTextContent('Tarjeta')
  })

  it('marks its Cards, dims the rest and names them, with the ones in the Jar as a count', async () => {
    await renderHighlighted()
    expect(['viaje', 'pasajes', 'hotel', 'auto'].map(mark)).toEqual(['in', 'in', 'in', 'dim'])
    const names = within(bar()).getAllByRole('button').map((button) => button.textContent)
    expect(names.slice(0, 3)).toEqual(['Viaje a Chile', 'Pasajes', 'Hotel'])
    expect(bar()).toHaveTextContent('1 en el frasco')
    expect(bar().outerHTML).not.toMatch(/accent/)
  })

  it('a name flies to its Card and the group stays', async () => {
    await renderHighlighted()
    await userEvent.click(within(bar()).getByRole('button', { name: 'Hotel' }))
    const { view, flying, groupId } = useDeskStore.getState()
    expect({ flying, groupId }).toEqual({ flying: true, groupId: 'viaje' })
    expect(toScreen(view, { x: 1500 + 118, y: 600 }).x).toBeCloseTo(512, -1)
  })

  it.each([
    ['its close button', () => userEvent.click(screen.getByRole('button', { name: 'Dejar de ver las notas juntas' }))],
    ['the clip of one of its Cards', () => userEvent.click(clipOf('pasajes'))],
    ['Esc', () => userEvent.keyboard('{Escape}')],
    ['opening search', () => userEvent.click(screen.getByRole('button', { name: 'Buscar' }))],
    ['turning joining on', () => userEvent.click(screen.getByRole('button', { name: 'Unir notas' }))],
    ['deleting the Purpose', async () => act(() => useAppStore.getState().deleteCard('viaje'))],
  ])('ends with %s', async (_, end) => {
    await renderHighlighted()
    await end()
    expect(queryBar()).not.toBeInTheDocument()
    expect(['pasajes', 'hotel', 'auto'].map(mark)).toEqual([null, null, null])
  })

  it('joining takes away what writes on the Desk, and gives it back', async () => {
    render(<App />)
    const writers = () => ['Nueva tarjeta', 'Ordenar', 'Editar área Vida'].map((name) => screen.queryByRole('button', { name }) !== null)
    const before = writers()
    expect(before).toEqual([true, true, true])
    await userEvent.click(screen.getByRole('button', { name: 'Unir notas' }))
    expect(writers()).toEqual([false, false, false])
    expect(document.querySelector('[data-area-resize]')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(writers()).toEqual(before)
  })
})
