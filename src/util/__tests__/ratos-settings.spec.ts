import { mergeExtraContainers, migrateCategories } from '../ratos-settings'

describe('mergeExtraContainers', () => {
  it('moves the cards of the fifth and sixth column to the fourth', () => {
    const layout = {
      container1: ['a'],
      container4: ['b'],
      container5: ['c'],
      container6: ['d', 'e']
    }

    mergeExtraContainers(layout)

    expect(layout).toEqual({ container1: ['a'], container4: ['b', 'c', 'd', 'e'] })
  })

  it('adds the fourth column when there is none', () => {
    const layout: Record<string, string[]> = { container1: ['a'], container6: ['b'] }

    mergeExtraContainers(layout)

    expect(layout).toEqual({ container1: ['a'], container4: ['b'] })
  })

  it('leaves four columns as they are', () => {
    const layout = { container1: ['a'], container2: [], container3: ['b'], container4: [] }

    mergeExtraContainers(layout)

    expect(layout).toEqual({ container1: ['a'], container2: [], container3: ['b'], container4: [] })
  })
})

describe('migrateCategories', () => {
  it('sorts by the saved order, those without one last', () => {
    expect(
      migrateCategories([
        { id: 'b', name: 'B', order: 1 },
        { id: 'c', name: 'C' },
        { id: 'a', name: 'A', order: 0 }
      ])
    ).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C' }
    ])
  })

  it('keeps the order of the list without a saved order', () => {
    const categories = [
      { id: 'b', name: 'B' },
      { id: 'a', name: 'A', color: '#ff0000', hideWhilePrinting: true }
    ]

    expect(migrateCategories(categories)).toEqual(categories)
  })

  it('hides a category that was not visible in every state', () => {
    const [hidden, shown] = migrateCategories([
      { id: 'a', name: 'A', visible: false },
      { id: 'b', name: 'B', visible: true }
    ])

    expect(hidden).toEqual({
      id: 'a',
      name: 'A',
      hideWhilePrinting: true,
      hideWhilePaused: true,
      hideWhileStandby: true
    })
    expect(shown).toEqual({ id: 'b', name: 'B' })
  })
})
