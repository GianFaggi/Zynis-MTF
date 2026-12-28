import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from '../store/appStore'
import { makeArea, makeCard, rowOfAreas } from '../test/fixtures'
import { resetStores } from '../test/stores'
import { jarRect } from '../wins/jarLayout'
import { useDeskStore } from './deskStore'
import { Dock } from './Dock'
import { areaView, deskBounds, fitRect, toScreen } from './geometry'

const fourth = makeArea({ id: 'a4', name: 'Facu', color: 'plum', rect: { x: 80, y: 1300, w: 980, h: 600 } })
const jsdomViewport = { w: 1024, h: 768 }

describe('Dock', () => {
  beforeEach(() => {
    resetStores({ areas: [...rowOfAreas(), fourth] })
  })

  it('starts with the clip button, then one per stored Area, the Jar, See all and Tidy up', () => {
    render(<Dock />)
    const dock = screen.getByRole('navigation', { name: 'Áreas' })
    expect(within(dock).getAllByRole('button').map((button) => button.textContent || button.getAttribute('aria-label'))).toEqual([
      'Unir notas',
      'Trabajo',
      'Vida',
      'Recordar',
      'Facu',
      'Frasco',
      'Ver todo',
      'Ordenar',
    ])
  })

  it('shows a renamed Area by its custom name in English, and an Area created by the user', () => {
    resetStores()
    const { createArea, renameArea, setLanguage } = useAppStore.getState()
    renameArea('a2', 'Casa')
    createArea('Proyecto X')
    setLanguage('en')
    render(<Dock />)
    const dock = screen.getByRole('navigation', { name: 'Areas' })
    expect(within(dock).getAllByRole('button').map((button) => button.textContent).slice(1, 5)).toEqual([
      'Work',
      'Casa',
      'Remember',
      'Proyecto X',
    ])
  })

  it('the clip button turns joining on and off, pressed in ink; Tidy up is away meanwhile (#56)', async () => {
    render(<Dock />)
    const clip = screen.getByRole('button', { name: 'Unir notas' })
    expect(clip).toHaveAttribute('aria-pressed', 'false')
    expect(clip.className).not.toMatch(/accent/)

    await userEvent.click(clip)
    expect(useDeskStore.getState().chosen).toEqual([])
    expect(clip).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Ordenar' })).not.toBeInTheDocument()

    await userEvent.click(clip)
    expect(useDeskStore.getState().chosen).toBeNull()
    expect(screen.getByRole('button', { name: 'Ordenar' })).toBeInTheDocument()
  })

  it('"Frasco" flies to the Jar, at no more than 100%, without the accent', async () => {
    render(<Dock />)
    const button = screen.getByRole('button', { name: 'Frasco' })
    expect(button.className).not.toMatch(/accent/)
    await userEvent.click(button)

    const { view, flying } = useDeskStore.getState()
    const jar = jarRect(useAppStore.getState().data.areas)!
    // The Jar's middle lands in the middle of the screen, horizontally.
    expect(toScreen(view, { x: jar.x + jar.w / 2, y: jar.y }).x).toBeCloseTo(jsdomViewport.w / 2)
    expect(view.s).toBeLessThanOrEqual(1)
    expect(flying).toBe(true)
  })

  it('an Area button flies the view to that Area', async () => {
    render(<Dock />)
    await userEvent.click(screen.getByRole('button', { name: 'Facu' }))
    expect(useDeskStore.getState()).toMatchObject({ view: areaView(fourth, jsdomViewport), flying: true })
  })

  it('See all fits every Area and every Card', async () => {
    const far = makeCard({ id: 'far', position: { x: 6000, y: 4000 } })
    resetStores({ areas: [...rowOfAreas(), fourth], cards: [far] })
    render(<Dock />)
    await userEvent.click(screen.getByRole('button', { name: 'Ver todo' }))
    const { areas, cards } = useAppStore.getState().data
    expect(useDeskStore.getState().view).toEqual(fitRect(deskBounds(areas, cards, new Map())!, jsdomViewport))
  })

  it('Tidy up moves the Cards into their Areas and animates', async () => {
    resetStores({ cards: [makeCard({ id: 'c1', areaId: 'a2', position: { x: -900, y: -900 } })] })
    render(<Dock />)
    await userEvent.click(screen.getByRole('button', { name: 'Ordenar' }))
    const [card] = useAppStore.getState().data.cards
    expect(card.areaId).toBe('a2')
    expect(card.position.x).toBeGreaterThan(1140)
    expect(useDeskStore.getState().tidying).toBe(true)
  })
})
