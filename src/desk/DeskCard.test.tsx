import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from '../store/appStore'
import { makeCard, makeItem } from '../test/fixtures'
import { resetStores } from '../test/stores'
import { DeskCard } from './DeskCard'
import { useDeskStore } from './deskStore'

const items = Array.from({ length: 7 }, (_, i) => makeItem({ id: `i${i}`, text: `Elemento ${i + 1}`, done: i < 2 }))
const listCard = makeCard({ id: 'c1', title: 'Compras', items })

function renderStored(id: string) {
  const card = useAppStore.getState().data.cards.find((candidate) => candidate.id === id)!
  return render(<DeskCard card={card} color="sage" />)
}

describe('DeskCard', () => {
  beforeEach(() => {
    resetStores({ cards: [listCard] })
  })

  it('shows the first 5 Items, "+2 más" and the checked count', () => {
    renderStored('c1')
    const article = screen.getByRole('article', { name: 'Compras' })
    expect(within(article).getAllByRole('listitem')).toHaveLength(5)
    expect(within(article).getByText('+2 más')).toBeInTheDocument()
    expect(within(article).getByText('2/7')).toBeInTheDocument()
  })

  it('checking an Item toggles it in the store without opening the editor', async () => {
    renderStored('c1')
    await userEvent.click(screen.getByRole('button', { name: 'Elemento 3' }))

    expect(useAppStore.getState().data.cards[0].items[2].done).toBe(true)
    expect(useDeskStore.getState().editingId).toBeNull()
  })

  it('shows the pin mark for a pinned Card', () => {
    resetStores({ cards: [makeCard({ id: 'p', title: 'Wifi', pinned: true })] })
    renderStored('p')
    expect(screen.getByRole('img', { name: 'Fijada' })).toBeInTheDocument()
  })

  it('is named by its first text line when it has no title, and Enter opens it', async () => {
    resetStores({ cards: [makeCard({ id: 'n', body: 'Llamar al contador\nantes del 20' })] })
    renderStored('n')
    const article = screen.getByRole('article', { name: 'Llamar al contador' })
    article.focus()
    await userEvent.keyboard('{Enter}')
    expect(useDeskStore.getState().editingId).toBe('n')
  })

  it('a finished Card shows the "Llevala al frasco" chip instead of the count', () => {
    resetStores({ cards: [makeCard({ id: 'done', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan', done: true })] })] })
    renderStored('done')
    const article = screen.getByRole('article', { name: 'Compras' })
    expect(article).toHaveAttribute('data-finished')
    expect(within(article).getByText('Llevala al frasco')).toBeInTheDocument()
    expect(within(article).queryByText('1/1')).not.toBeInTheDocument()

    const icon = within(article).getByText('Llevala al frasco').querySelector('svg')!
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('a Card without Items is not finished and has no seal', () => {
    resetStores({ cards: [makeCard({ id: 'n', title: 'Solo texto' })] })
    renderStored('n')
    expect(screen.getByRole('article')).not.toHaveAttribute('data-finished')
    expect(screen.getByRole('article').querySelector('[data-seal]')).toBeNull()
  })

  it('a finished Card wears the seal, outside the near look so it also shows zoomed out', () => {
    resetStores({ cards: [makeCard({ id: 'done', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan', done: true })] })] })
    renderStored('done')
    const seal = screen.getByRole('article').querySelector('[data-seal]')!
    expect(seal).toHaveAttribute('aria-hidden', 'true')
    expect(seal.parentElement).toBe(screen.getByRole('article'))
  })

  it('a pinned finished Card moves its pin to the left of the seal', () => {
    const pan = makeItem({ id: 'i1', text: 'Pan', done: true })
    resetStores({ cards: [makeCard({ id: 'p', title: 'Wifi', pinned: true, items: [pan] }), makeCard({ id: 'q', title: 'Otra', pinned: true })] })
    renderStored('p')
    renderStored('q')
    const [besideSeal, alone] = screen.getAllByRole('img', { name: 'Fijada' })
    expect(besideSeal).toHaveClass('right-[38px]')
    expect(alone).toHaveClass('right-3')
  })

  it('checking the last Item plays the one-time celebration on the Card', async () => {
    resetStores({ cards: [makeCard({ id: 'c', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan' })] })] })
    renderStored('c')
    await userEvent.click(screen.getByRole('button', { name: 'Pan' }))
    expect(screen.getByRole('article')).toHaveAttribute('data-celebrate')
  })

  it('the chip goes away after unchecking an Item', async () => {
    resetStores({ cards: [makeCard({ id: 'done', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan', done: true }), makeItem({ id: 'i2', text: 'Leche', done: true })] })] })
    const { rerender } = renderStored('done')
    await userEvent.click(screen.getByRole('button', { name: 'Leche' }))
    rerender(<DeskCard card={useAppStore.getState().data.cards[0]} color="sage" />)

    expect(screen.queryByText('Llevala al frasco')).not.toBeInTheDocument()
    expect(screen.getByText('1/2')).toBeInTheDocument()
  })

  it('checking the last Item celebrates: toast and a bump of the counter', async () => {
    resetStores({ cards: [makeCard({ id: 'c', title: 'Compras', items: [makeItem({ id: 'i1', text: 'Pan', done: true }), makeItem({ id: 'i2', text: 'Leche' })] })] })
    renderStored('c')
    await userEvent.click(screen.getByRole('button', { name: 'Leche' }))

    expect(useDeskStore.getState().toast).toMatchObject({ title: '¡Tarjeta completa!', detail: 'Arrastrala al frasco cuando quieras' })
    expect(useDeskStore.getState().winsBump).toBe(1)
    expect(useAppStore.getState().data.events.map((event) => event.type)).toEqual(['item', 'card'])
  })

  describe('handwriting (#47)', () => {
    const ink = { height: 400, strokes: [[10, 10, 50, 200, 40, 50]] }

    it('shows the title, then the text, then the handwriting, then the Items', () => {
      resetStores({ cards: [makeCard({ id: 'h', title: 'Viaje', body: 'Salimos', ink, items: [makeItem({ id: 'i1', text: 'Pasajes' })] })] })
      renderStored('h')
      const near = screen.getByRole('article', { name: 'Viaje' }).querySelector('.group-data-far\\:hidden')!
      const order = [...near.children].map((child) => (child.matches('[data-ink-view]') ? 'ink' : child.tagName.toLowerCase()))
      expect(order).toEqual(['h3', 'p', 'ink', 'ul', 'footer'])
      expect(near.querySelector<HTMLElement>('[data-ink-view]')!.style.maxHeight).toBe('180px')
    })

    it('is named "Escritura a mano" with only handwriting, and shows it in the far look instead of an empty title', () => {
      resetStores({ cards: [makeCard({ id: 'h', ink })] })
      renderStored('h')
      const article = screen.getByRole('article', { name: 'Escritura a mano' })
      const far = article.querySelector('[data-far-ink]')!
      expect(far).toHaveClass('hidden', 'group-data-far:block')
      expect(far.querySelectorAll('path')).toHaveLength(1)
      expect(article.querySelector('p.font-display')).toBeNull()
    })

    it('in the far look, a Card with a title, text or Items shows that, not its handwriting', () => {
      for (const content of [{ title: 'Viaje' }, { body: 'Salimos' }, { items: [makeItem({ id: 'i1', text: 'Pasajes' })] }]) {
        resetStores({ cards: [makeCard({ id: 'h', ink, ...content })] })
        const { unmount, container } = renderStored('h')
        expect(container.querySelector('[data-far-ink]')).toBeNull()
        expect(container.querySelector('p.font-display')).not.toBeEmptyDOMElement()
        unmount()
      }
    })

    it('keeps each stroke’s color in the near look and the far look (#51)', () => {
      const styled = {
        height: 400,
        strokes: [[10, 10, 50, 200, 40, 50], [10, 100, 50, 200, 100, 50], [10, 200, 50]],
        styles: [{ color: '#d0443a', size: 12 }, { color: null, size: 4 }, { color: '#3a78c2', size: 7 }],
      }
      const fills = (root: Element) => [...root.querySelectorAll('path')].map((path) => path.getAttribute('fill'))
      for (const content of [{ title: 'Viaje' }, {}]) {
        resetStores({ cards: [makeCard({ id: 'h', ink: styled, ...content })] })
        const { unmount, container } = renderStored('h')
        const view = container.querySelector(content.title ? '[data-ink-view]' : '[data-far-ink]')!
        expect(fills(view)).toEqual(['#d0443a', null, '#3a78c2'])
        unmount()
      }
    })

    it('an empty handwriting box shows nothing and keeps the usual name', () => {
      resetStores({ cards: [makeCard({ id: 'h', ink: { height: 400, strokes: [] } })] })
      const { container } = renderStored('h')
      expect(screen.getByRole('article', { name: 'Tarjeta' })).toBeInTheDocument()
      expect(container.querySelector('svg')).toBeNull()
    })
  })

  describe('joining (#56)', () => {
    it('is a checkbox while joining: Enter and Space choose it and the editor stays closed', async () => {
      useDeskStore.getState().startJoining()
      renderStored('c1')
      const box = screen.getByRole('checkbox', { name: 'Compras' })
      expect(box).not.toBeChecked()
      box.focus()

      await userEvent.keyboard('{Enter}')
      expect(box).toBeChecked()
      expect(box).toHaveAttribute('data-chosen')
      expect(box.querySelector('[data-chosen-mark]')).not.toBeNull()
      await userEvent.keyboard(' ')
      expect(box).not.toBeChecked()
      expect(useDeskStore.getState()).toMatchObject({ chosen: [], editingId: null })
    })

    it('its Items and its clip cannot be reached while joining', () => {
      const { container } = renderStored('c1')
      const content = () => container.querySelector('ul')!.closest('[inert]')
      expect(content()).toBeNull()
      act(() => useDeskStore.getState().startJoining())
      expect(content()).not.toBeNull()
    })

    it('is an ordinary Card again afterwards', () => {
      useDeskStore.setState({ chosen: ['c1'] })
      renderStored('c1')
      act(() => useDeskStore.getState().stopJoining())
      const article = screen.getByRole('article', { name: 'Compras' })
      expect(article).not.toHaveAttribute('aria-checked')
      expect(article).not.toHaveAttribute('data-chosen')
      expect(article.querySelector('[data-chosen-mark]')).toBeNull()
    })

    it('search never dims a chosen Card', () => {
      useDeskStore.setState({ chosen: ['c1'], searchOpen: true, query: 'nada parecido' })
      renderStored('c1')
      expect(screen.getByRole('checkbox')).not.toHaveAttribute('data-search')
    })
  })

  describe('the clip (#56)', () => {
    const clip = () => screen.getByRole('button', { name: /ver las notas que van juntas/ })
    const joined = { purposeId: 'viaje', clipColor: 'plum', purposeName: 'Viaje a Chile' } as const

    it('a joined Card names its Purpose in the color of the group, near and far, without the accent', () => {
      const { container } = render(<DeskCard card={listCard} color="sage" {...joined} />)
      expect(clip()).toHaveAccessibleName('Viaje a Chile: ver las notas que van juntas')
      expect(clip()).toHaveAttribute('data-clip', 'plum')
      expect(clip().outerHTML).not.toMatch(/accent/)
      expect(container.querySelector('[data-far-clip="plum"]')!.textContent).toBe('')
      expect(screen.getByRole('article')).not.toHaveAttribute('data-purpose')
    })

    it('a Purpose shows how many go with it, near and far, as a stack of sheets in the color of the group', () => {
      const { container } = render(<DeskCard card={listCard} color="sage" purposeId="c1" clipColor="teal" joinedCount={3} />)
      expect(clip()).toHaveTextContent('3 notas')
      expect(container.querySelector('[data-far-clip="teal"]')).toHaveTextContent('3')
      expect(screen.getByRole('article')).toHaveAttribute('data-purpose')
      expect(screen.getByRole('article').style.getPropertyValue('--clip')).toBe('var(--color-teal)')
    })

    it('a finished joined Card keeps its chip, its seal and its clip', () => {
      const done = makeCard({ id: 'done', title: 'Hotel', items: [makeItem({ id: 'i', text: 'Reservar', done: true })] })
      const { container } = render(<DeskCard card={done} color="sage" {...joined} />)
      expect(screen.getByText('Llevala al frasco')).toBeInTheDocument()
      expect(container.querySelector('[data-seal]')).not.toBeNull()
      expect(clip()).toBeInTheDocument()
    })

    it('highlights the group without opening the editor, and ends it when tapped again', async () => {
      const { rerender } = render(<DeskCard card={listCard} color="sage" {...joined} />)
      await userEvent.click(clip())
      expect(useDeskStore.getState()).toMatchObject({ groupId: 'viaje', editingId: null })

      rerender(<DeskCard card={listCard} color="sage" {...joined} groupMark="in" />)
      expect(screen.getByRole('article')).toHaveAttribute('data-group', 'in')
      expect(clip()).toHaveAttribute('aria-pressed', 'true')
      await userEvent.click(clip())
      expect(useDeskStore.getState().groupId).toBeNull()
    })

    it('a loose Card has none', () => {
      const { container } = renderStored('c1')
      expect(container.querySelector('[data-clip], [data-far-clip]')).toBeNull()
    })
  })

  it('takes its Area color through --b', () => {
    renderStored('c1')
    expect(screen.getByRole('article').style.getPropertyValue('--b')).toBe('var(--b-preview, var(--color-sage))')
  })
})
