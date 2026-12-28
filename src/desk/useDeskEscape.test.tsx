import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Sheet } from '../components/ui/Sheet'
import { resetStores } from '../test/stores'
import { useDeskStore } from './deskStore'
import { useDeskEscape } from './useDeskEscape'

function EscapeHost({ sheetOpen = false }: { sheetOpen?: boolean }) {
  useDeskEscape()
  return (
    <Sheet open={sheetOpen} onClose={() => {}} title="Ajustes" closeLabel="Cerrar">
      <p>Algo</p>
    </Sheet>
  )
}

const escape = () => userEvent.keyboard('{Escape}')

describe('useDeskEscape', () => {
  beforeEach(() => {
    resetStores()
  })

  it('closes search first, then ends joining', async () => {
    useDeskStore.setState({ chosen: ['c1', 'c2'], searchOpen: true, query: 'pan' })
    render(<EscapeHost />)
    await escape()
    expect(useDeskStore.getState()).toMatchObject({ searchOpen: false, query: '', chosen: ['c1', 'c2'] })
    await escape()
    expect(useDeskStore.getState().chosen).toBeNull()
  })

  it('ends the highlight', async () => {
    useDeskStore.setState({ groupId: 'c1' })
    render(<EscapeHost />)
    await escape()
    expect(useDeskStore.getState().groupId).toBeNull()
  })

  it('leaves everything alone while a sheet is open', async () => {
    useDeskStore.setState({ chosen: ['c1'], searchOpen: true })
    render(<EscapeHost sheetOpen />)
    await escape()
    expect(useDeskStore.getState()).toMatchObject({ chosen: ['c1'], searchOpen: true })
  })
})
