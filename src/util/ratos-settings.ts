import { omit, sortBy } from 'lodash-es'

/**
 * The RatOS fork of Fluidd 1.31 had up to six columns. Moves the cards of the
 * columns this version doesn't show to the last one it does.
 */
export const mergeExtraContainers = <T>(layout: Record<string, T[]>) => {
  const extraContainerKeys = Object.keys(layout).filter(key => /^container[5-9]$/.test(key))

  for (const key of extraContainerKeys) {
    layout.container4 = [...(layout.container4 ?? []), ...layout[key]]
    delete layout[key]
  }
}

/**
 * The RatOS fork of Fluidd 1.31 kept the position of a macro category in
 * `order`. This version uses the order of the list.
 */
export const sortCategories = <T extends { id: string }>(
  categories: (T & { order?: number })[]
): Omit<T, 'order'>[] =>
  sortBy(categories, ({ order }) => order ?? Infinity).map(category => omit(category, 'order'))
