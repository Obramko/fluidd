import { mergeExtraContainers, sortCategories } from '../ratos-settings'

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

describe('sortCategories', () => {
  it('sorts by the saved order, those without one last', () => {
    expect(
      sortCategories([{ id: 'b', order: 1 }, { id: 'c' }, { id: 'a', order: 0 }] as {
        id: string
        order?: number
      }[])
    ).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }])
  })

  it('keeps the order of the list without a saved order', () => {
    const categories: { id: string; order?: number }[] = [{ id: 'b' }, { id: 'a' }]

    expect(sortCategories(categories)).toEqual(categories)
  })
})
